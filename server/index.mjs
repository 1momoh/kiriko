/**
 * Kiriko local payment backend.
 *
 * Keeps all operator keys on the server (reads .env locally or env vars on Render).
 * Guest players need no wallet, no key, and no account.
 */
import http from "node:http";
import { randomUUID } from "node:crypto";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, extname, join } from "node:path";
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

// New-run timestamps per IP (simple rate limit for /api/session/start)
const sessionStarts = new Map();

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

function readPublicAgentIdentity() {
  const raw = readJsonIfExists("docs/live/agent-identity.json");
  if (!raw || !raw.uaid) return null;
  return {
    standard: raw.standard || "HCS-14",
    uaid: String(raw.uaid),
    hashscanHref: raw.hashscanHref || raw.profile?.topicHref || raw.ledgerTopicHref || null,
    profileTopicId: raw.profile?.topicId || null,
    profileTopicHref: raw.profile?.topicHref || null,
    ledgerTopicId: raw.ledgerTopicId || CONFIG.hcsTopicId,
    ledgerTopicHref: raw.ledgerTopicHref || `https://hashscan.io/testnet/topic/${CONFIG.hcsTopicId}`,
    ensTextRecordKey: raw.ensTextRecord?.key || null,
    ensTextRecordHref: raw.ensTextRecord?.href || null,
  };
}

const DIST = join(ROOT, "dist");
const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".json": "application/json; charset=utf-8",
  ".woff2": "font/woff2",
  ".ico": "image/x-icon",
  ".mp3": "audio/mpeg",
  ".webp": "image/webp",
};

/** Serves the built game (dist/) so one service hosts both the game and its payment API. */
function serveStatic(urlPath, res) {
  if (!existsSync(DIST)) return false;
  let rel = decodeURIComponent(urlPath);
  if (rel.includes("..")) return false;
  let file = join(DIST, rel);
  if (!file.startsWith(DIST) || !existsSync(file) || !statSync(file).isFile()) {
    file = join(DIST, "index.html"); // single-page app fallback
  }
  const ext = extname(file).toLowerCase();
  const headers = { "content-type": MIME[ext] || "application/octet-stream" };
  if (file.includes(`${join("dist", "assets")}`)) headers["cache-control"] = "public, max-age=31536000, immutable";
  res.writeHead(200, headers);
  res.end(readFileSync(file));
  return true;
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
    // Cheap liveness check for the host and the keepalive ping (no chain calls)
    if (req.method === "GET" && path === "/healthz") {
      sendJson(res, 200, { ok: true });
      return;
    }

    // Health & live status
    if (req.method === "GET" && (path === "/api/health" || path === "/api/status")) {
      const status = await getOperatorStatus();
      sendJson(res, 200, {
        ...status,
        agentIdentity: readPublicAgentIdentity(),
      });
      return;
    }

    // Public HCS-14 agent identity (from docs/live/agent-identity.json)
    if (req.method === "GET" && path === "/api/agent-identity") {
      const identity = readPublicAgentIdentity();
      if (!identity) {
        sendJson(res, 404, { error: "Agent identity not configured" });
        return;
      }
      sendJson(res, 200, identity);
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
      await readBody(req);
      // The limit is set here, never by the browser.
      const capUsdc = CONFIG.defaultCapUsdc;
      // Behind Render's proxy every request comes from the proxy, so use the visitor address it forwards.
      const ip = String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket.remoteAddress || "unknown";
      const now = Date.now();
      const recent = (sessionStarts.get(ip) || []).filter((t) => now - t < 10 * 60_000);
      if (recent.length >= 6) {
        sendJson(res, 429, { live: true, error: "Too many new runs. Wait a few minutes or use Practice mode." });
        return;
      }
      recent.push(now);
      sessionStarts.set(ip, recent);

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
        agentState: registered.agentState,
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

    if (req.method === "GET" && path === "/api/session/budget") {
      const session = sessions.get(url.searchParams.get("sessionId"));
      sendJson(res, session ? 200 : 404, { agentState: session?.agentState });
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
      const requested = checked;

      if (!isLiveConfigured()) {
        sendJson(res, 503, {
          live: false,
          error: "Live testnet credentials are not configured on this server.",
        });
        return;
      }

      const session = sessionId ? sessions.get(sessionId) : null;
      if (!session) {
        // No silent new helper (and no fresh $5 limit) for an unknown run.
        sendJson(res, 404, { live: true, error: "No active run. Start a new game first." });
        return;
      }

      // If an earlier approved charge did not finish settling, finish that one first
      // (no second spend is booked). Otherwise this is a fresh charge.
      const resume = session.pending || null;
      const { room, amountUsdc, purpose } = resume
        ? { room: resume.room, amountUsdc: resume.amountUsdc, purpose: resume.purpose }
        : requested;

      let result;
      try {
        result = await executeDoorCharge({
          sessionId: session.sessionId,
          agentAddress: session.agentAddress,
          room,
          amountUsdc,
          reason: resume?.reason ?? reason,
          purpose,
          resume,
          onAgentState: (state) => { session.agentState = state; },
        });
      } catch (err) {
        if (err?.pending) {
          session.pending = err.pending;
          console.error("[kiriko-server] settlement pending:", redactSecrets(err.message));
          sendJson(res, 502, {
            live: true,
            sessionId: session.sessionId,
            retryable: true,
            agentState: session.agentState,
            uniswapTx: err.pending.progress.uniswapTx,
            payoutTx: err.pending.progress.payoutTx,
            error: err.message,
          });
          return;
        }
        throw err;
      }
      session.pending = null;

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
        room,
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

      session.agentState = result.agentState;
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
        agentIdentity: readPublicAgentIdentity(),
        ensRecords: readJsonIfExists("docs/live/ens-records.json"),
        job120: readJsonIfExists("docs/live/job-120.json"),
      });
      return;
    }

    if (req.method === "GET" && !path.startsWith("/api/") && serveStatic(path, res)) return;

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
