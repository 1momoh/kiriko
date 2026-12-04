/**
 * Kiriko local payment backend.
 *
 * Keeps all operator keys on the server (reads .env locally or env vars on Render).
 * Guest players need no wallet, no key, and no account.
 */
import http from "node:http";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CONFIG,
  executeDoorCharge,
  fireFixerAgent,
  getOperatorStatus,
  getSpendGateAgentState,
  isLiveConfigured,
  quoteDoorFee,
  readFixerEns,
  readSessionsLog,
  redactSecrets,
  registerGameFixerAgent,
} from "./chain.mjs";
import { validateChargeInput } from "./validate.mjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const PORT = Number(process.env.PORT || process.env.KIRIKO_API_PORT || 8787);

// Active in-memory guest sessions (maps sessionId -> { agentAddress, capUsdc, createdAt, proofs[] })
const sessions = new Map();

function sendJson(res, status, data) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "access-control-allow-origin": "*",
    "access-control-allow-methods": "GET,POST,OPTIONS",
    "access-control-allow-headers": "content-type",
  });
  res.end(JSON.stringify(data));
}

async function readBody(req) {
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(chunk);
  }
  const raw = Buffer.concat(chunks).toString("utf8").trim();
  if (!raw) return {};
  return JSON.parse(raw);
}

function readJsonIfExists(relPath) {
  const full = join(ROOT, relPath);
  if (!existsSync(full)) return null;
  try {
    return JSON.parse(readFileSync(full, "utf8"));
  } catch {
    return null;
  }
}

const server = http.createServer(async (req, res) => {
  if (req.method === "OPTIONS") {
    res.writeHead(204, {
      "access-control-allow-origin": "*",
      "access-control-allow-methods": "GET,POST,OPTIONS",
      "access-control-allow-headers": "content-type",
    });
    res.end();
    return;
  }

  const url = new URL(req.url || "/", `http://localhost:${PORT}`);
  const path = url.pathname;

  try {
    // Health & live status
    if (req.method === "GET" && (path === "/api/health" || path === "/api/status")) {
      const status = await getOperatorStatus();
      sendJson(res, 200, status);
      return;
    }

    // Live ENS record + live Uniswap quote
    if (req.method === "GET" && path === "/api/fixer/quote") {
      const amountUsdc = Number(url.searchParams.get("amountUsdc") || "1.50");
      const sessionId = url.searchParams.get("sessionId");
      const [ens, quote] = await Promise.all([
        readFixerEns(CONFIG.fixerEnsName),
        quoteDoorFee(amountUsdc),
      ]);

      let agentState = null;
      if (sessionId && sessions.has(sessionId)) {
        const s = sessions.get(sessionId);
        agentState = await getSpendGateAgentState(s.agentAddress);
      }

      sendJson(res, 200, {
        live: true,
        ens,
        quote,
        agentState,
      });
      return;
    }

    // Start a guest session (registers a fresh dedicated fixer agent on Hedera spend-gate)
    if (req.method === "POST" && path === "/api/session/start") {
      const body = await readBody(req);
      const capUsdc = Number(body.capUsdc || CONFIG.defaultCapUsdc);

      if (!isLiveConfigured()) {
        sendJson(res, 503, {
          live: false,
          error: "Live testnet credentials are not configured on this server. Use Practice mode.",
        });
        return;
      }

      const sessionId = `kiriko-${randomUUID().slice(0, 8)}`;
      const [ens, registered, initialQuote] = await Promise.all([
        readFixerEns(CONFIG.fixerEnsName),
        registerGameFixerAgent(sessionId, capUsdc),
        quoteDoorFee(1.5),
      ]);

      const session = {
        sessionId,
        agentAddress: registered.agentAddress,
        capUsdc,
        createdAt: new Date().toISOString(),
        ens,
        registerTx: registered.registerTx,
        proofs: [
          {
            label: "Fixer limit registered on Hedera",
            network: "Hedera Testnet",
            tx: registered.registerTx.tx,
            href: registered.registerTx.href,
          },
        ],
      };
      sessions.set(sessionId, session);

      sendJson(res, 200, {
        live: true,
        sessionId,
        agentAddress: registered.agentAddress,
        registerTx: registered.registerTx,
        agentState: registered.agentState,
        ens,
        quote: initialQuote,
      });
      return;
    }

    // Request a fixer charge (shortcut door, smoke bomb, or mid-chase escape)
    if (req.method === "POST" && (path === "/api/door/charge" || path === "/api/fixer/charge")) {
      const body = await readBody(req);
      const { sessionId, reason = "" } = body;
      const checked = validateChargeInput(body);
      if (!checked.ok) {
        sendJson(res, 400, { live: true, error: checked.error });
        return;
      }
      const { room, amountUsdc, purpose } = checked;

      if (!isLiveConfigured()) {
        sendJson(res, 503, {
          live: false,
          error: "Live testnet credentials are not configured on this server.",
        });
        return;
      }

      let session = sessionId ? sessions.get(sessionId) : null;
      if (!session) {
        // Auto-create a fresh session if the client called charge directly
        const newId = sessionId || `kiriko-${randomUUID().slice(0, 8)}`;
        const registered = await registerGameFixerAgent(newId, CONFIG.defaultCapUsdc);
        session = {
          sessionId: newId,
          agentAddress: registered.agentAddress,
          capUsdc: CONFIG.defaultCapUsdc,
          createdAt: new Date().toISOString(),
          registerTx: registered.registerTx,
          proofs: [
            {
              label: "Fixer limit registered on Hedera",
              network: "Hedera Testnet",
              tx: registered.registerTx.tx,
              href: registered.registerTx.href,
            },
          ],
        };
        sessions.set(newId, session);
      }

      const result = await executeDoorCharge({
        sessionId: session.sessionId,
        agentAddress: session.agentAddress,
        room,
        amountUsdc,
        reason,
        purpose,
      });

      const purposeLabel =
        purpose === "smoke_bomb"
          ? "Smoke bomb"
          : purpose === "chase_escape"
            ? "Chase escape"
            : `Room ${room} shortcut`;

      if (result.allowed) {
        session.proofs.push(
          {
            label: `${purposeLabel} approved ($${Number(amountUsdc).toFixed(2)})`,
            network: "Hedera Testnet",
            tx: result.spendGateTx.tx,
            href: result.spendGateTx.href,
          },
          ...(result.uniswapTx
            ? [
                {
                  label: `Uniswap USDC -> ETH swap ($${Number(amountUsdc).toFixed(2)})`,
                  network: "Sepolia",
                  tx: result.uniswapTx.tx,
                  href: result.uniswapTx.href,
                },
              ]
            : []),
          {
            label: `Paid ${result.ens.ensName} (${result.payoutTx.token})`,
            network: "Sepolia",
            tx: result.payoutTx.tx,
            href: result.payoutTx.href,
          },
          {
            label: `${purposeLabel} receipt stamped on HCS (#${result.hcsProof.sequence})`,
            network: "Hedera HCS",
            tx: `seq-${result.hcsProof.sequence}`,
            href: result.hcsProof.href,
          },
        );
      } else {
        session.proofs.push(
          {
            label: `${purposeLabel} blocked ($${Number(amountUsdc).toFixed(2)})`,
            network: "Hedera Testnet",
            tx: result.spendGateTx.tx,
            href: result.spendGateTx.href,
          },
          {
            label: `Refusal stamped on HCS (#${result.hcsProof.sequence})`,
            network: "Hedera HCS",
            tx: `seq-${result.hcsProof.sequence}`,
            href: result.hcsProof.href,
          },
        );
      }

      sendJson(res, 200, {
        live: true,
        sessionId: session.sessionId,
        ...result,
      });
      return;
    }

    // FIRE the fixer (on-chain revoke on Hedera spend-gate + HCS stamp)
    if (req.method === "POST" && path === "/api/fixer/fire") {
      const body = await readBody(req);
      const { sessionId, reason = "Player hit FIRE" } = body;

      if (!isLiveConfigured()) {
        sendJson(res, 503, {
          live: false,
          error: "Live testnet credentials are not configured on this server.",
        });
        return;
      }

      const session = sessionId ? sessions.get(sessionId) : null;
      if (!session) {
        sendJson(res, 404, {
          live: false,
          error: "No active session found to revoke.",
        });
        return;
      }

      const result = await fireFixerAgent({
        sessionId: session.sessionId,
        agentAddress: session.agentAddress,
        reason,
      });

      session.proofs.push(
        {
          label: "Helper FIRED (revoked on-chain)",
          network: "Hedera Testnet",
          tx: result.revokeTx.tx,
          href: result.revokeTx.href,
        },
        {
          label: `Revocation stamped on HCS (#${result.hcsProof.sequence})`,
          network: "Hedera HCS",
          tx: `seq-${result.hcsProof.sequence}`,
          href: result.hcsProof.href,
        },
      );

      sendJson(res, 200, {
        live: true,
        sessionId: session.sessionId,
        ...result,
      });
      return;
    }

    // Fetch all proofs (current session + persisted live receipts)
    if (req.method === "GET" && path === "/api/proofs") {
      const sessionId = url.searchParams.get("sessionId");
      const currentSession = sessionId ? sessions.get(sessionId) ?? null : null;
      sendJson(res, 200, {
        currentSession: currentSession
          ? {
              sessionId: currentSession.sessionId,
              agentAddress: currentSession.agentAddress,
              proofs: currentSession.proofs,
            }
          : null,
        gameSessions: readSessionsLog(),
        ensRecords: readJsonIfExists("docs/live/ens-records.json"),
        job120: readJsonIfExists("docs/live/job-120.json"),
      });
      return;
    }

    sendJson(res, 404, { error: "Not found" });
  } catch (err) {
    console.error("[kiriko-server]", redactSecrets(err?.stack || err?.message || String(err)));
    sendJson(res, 500, {
      error: redactSecrets(err?.message || "Internal server error"),
    });
  }
});

server.listen(PORT, () => {
  console.log(
    `[kiriko-server] listening on http://localhost:${PORT} (mode: ${isLiveConfigured() ? "LIVE testnet" : "practice-only"})`,
  );
});
