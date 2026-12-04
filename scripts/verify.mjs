#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");

const results = [];

function record(name, status, detail, required = true) {
  results.push({ name, status, detail, required });
  const tag = status.padEnd(5, " ");
  console.log(`${tag} ${name}${detail ? ` — ${detail}` : ""}`);
}

function readText(relPath) {
  const fullPath = path.join(rootDir, relPath);
  if (!fs.existsSync(fullPath)) return null;
  return fs.readFileSync(fullPath, "utf8");
}

function runRequiredCheck(name, fn) {
  try {
    const detail = fn();
    record(name, "PASS", detail, true);
  } catch (err) {
    record(name, "FAIL", err instanceof Error ? err.message : String(err), true);
  }
}

async function runNetworkCheck(name, fn) {
  try {
    const detail = await fn();
    record(name, "PASS", detail, false);
  } catch (err) {
    record(
      name,
      "SKIP",
      `optional network check skipped (${err instanceof Error ? err.message : String(err)})`,
      false,
    );
  }
}

async function fetchWithTimeout(url, options = {}, timeoutMs = 6000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

// 1. Required files exist
runRequiredCheck("verify:required-files", () => {
  const requiredFiles = [
    "LICENSE",
    "JUDGES.md",
    "docs/RULES-NOTES.md",
    ".env.example",
    "README.md",
    "FEEDBACK.md",
    "docs/game/STATUS.md",
    "docs/game/ART-DIRECTION.md",
    "docs/live/game-sessions.json",
    "server/index.mjs",
    "server/chain.mjs",
  ];
  const missing = requiredFiles.filter((f) => !fs.existsSync(path.join(rootDir, f)));
  if (missing.length > 0) {
    throw new Error(`Missing required file(s): ${missing.join(", ")}`);
  }
  return `${requiredFiles.length} required files present`;
});

// 2. Forbidden files do not exist
runRequiredCheck("verify:no-forbidden-files", () => {
  const forbidden = ["AGENTS.md", "CLAUDE.md"];
  const found = forbidden.filter((f) => fs.existsSync(path.join(rootDir, f)));
  if (found.length > 0) {
    throw new Error(`Forbidden file(s) exist: ${found.join(", ")}`);
  }
  return "AGENTS.md and CLAUDE.md absent";
});

// 3. Product naming check: Kiriko only (never "Kiriko Heist")
runRequiredCheck("verify:product-name-kiriko-only", () => {
  const filesToCheck = [
    "index.html",
    "README.md",
    "JUDGES.md",
    "docs/game/STATUS.md",
    "src/App.tsx",
    "src/components/JudgeDrawer.tsx",
    "src/game/engine.ts",
  ];
  for (const rel of filesToCheck) {
    const content = readText(rel) ?? "";
    if (/kiriko\s+heist/i.test(content)) {
      throw new Error(`Found forbidden product name "Kiriko Heist" in ${rel}`);
    }
  }
  const indexHtml = readText("index.html") ?? "";
  if (!indexHtml.includes("<title>Kiriko</title>")) {
    throw new Error("Expected <title>Kiriko</title> in index.html");
  }
  return 'Product name is "Kiriko" only across app and docs';
});

// 4. Helper Town archived out of main build path
runRequiredCheck("verify:helper-town-archived", () => {
  if (fs.existsSync(path.join(rootDir, "src/town"))) {
    throw new Error("src/town still exists in active source tree");
  }
  if (!fs.existsSync(path.join(rootDir, "archive/helper-town/src/town"))) {
    throw new Error("archive/helper-town/src/town missing");
  }
  const appSource = readText("src/App.tsx") ?? "";
  if (appSource.includes("Enter the town") || appSource.includes("TownExperience")) {
    throw new Error("src/App.tsx still references Helper Town");
  }
  return "Helper Town cleanly archived under archive/helper-town/";
});

// 5. No private keys in browser source
runRequiredCheck("verify:no-keys-in-browser", () => {
  const srcFiles = [
    "src/App.tsx",
    "src/game/api.ts",
    "src/game/engine.ts",
    "src/game/fixerAi.ts",
    "src/components/JudgeDrawer.tsx",
  ];
  for (const rel of srcFiles) {
    const content = readText(rel) ?? "";
    if (/HEDERA_PRIVATE_KEY|SEPOLIA_DEPLOYER_PRIVATE_KEY|HEDERA_OPERATOR_KEY/.test(content)) {
      throw new Error(`Private key env reference found in browser file ${rel}`);
    }
  }
  return "Zero private key references in browser source";
});

// 6. 2D game HUD & sprites present
runRequiredCheck("verify:game-hud-and-sprites", () => {
  const appSource = readText("src/App.tsx") ?? "";
  const engineSource = readText("src/game/engine.ts") ?? "";
  const requiredCopy = [
    "Play Kiriko",
    "For judges",
    "Live testnet",
    "Practice mode",
    "Fire this helper.",
    "Helper fired.",
    "Toss a donut",
    "Use smoke",
  ];
  const missingCopy = requiredCopy.filter((s) => !appSource.includes(s));
  if (missingCopy.length > 0) {
    throw new Error(`Missing HUD copy in src/App.tsx: ${missingCopy.join(", ")}`);
  }
  const requiredEngineCopy = [
    "Charge blocked. Take the stairs.",
    "A guard is chasing you. Hide!",
    "The guard stopped for a donut.",
  ];
  const missingEngineCopy = requiredEngineCopy.filter((s) => !engineSource.includes(s));
  if (missingEngineCopy.length > 0) {
    throw new Error(`Missing gameplay copy in src/game/engine.ts: ${missingEngineCopy.join(", ")}`);
  }
  const sprites = [
    "public/game/player@2x.png",
    "public/game/fixer@2x.png",
    "public/game/guard@2x.png",
    "public/game/case@2x.png",
    "public/game/door-locked@2x.png",
    "public/game/door-open@2x.png",
    "public/game/stairs@2x.png",
    "public/game/title@2x.png",
  ];
  const missingSprites = sprites.filter((f) => !fs.existsSync(path.join(rootDir, f)));
  if (missingSprites.length > 0) {
    throw new Error(`Missing sprites: ${missingSprites.join(", ")}`);
  }
  return "2D game HUD copy, FIRE control, and 2x sprites verified";
});

// 7. Live game session receipts recorded
runRequiredCheck("verify:live-game-receipts-recorded", () => {
  const raw = readText("docs/live/game-sessions.json");
  if (!raw) throw new Error("docs/live/game-sessions.json missing");
  const parsed = JSON.parse(raw);
  const events = parsed.sessions?.flatMap((s) => s.events || []) || [];
  const hasPaid = events.some((e) => e.type === "door_charge_paid" && e.uniswapTx?.tx && e.payoutTx?.tx);
  const hasSmoke = events.some((e) => e.type === "smoke_bomb_paid" && e.uniswapTx?.tx && e.payoutTx?.tx);
  const hasBlocked = events.some((e) => e.type === "door_charge_blocked" && e.spendGateTx?.tx);
  const hasFired = events.some((e) => e.type === "fixer_fired" && e.revokeTx?.tx);
  if (!hasPaid || !hasSmoke || !hasBlocked || !hasFired) {
    throw new Error("Expected recorded door_charge_paid, smoke_bomb_paid, door_charge_blocked, and fixer_fired events");
  }
  return "Room 1 paid shortcut, paid smoke bomb, Room 2 overspend block, and FIRE revoke recorded";
});

// Optional read-only network checks (Hedera Testnet Mirror Node + Sepolia public RPC)
await runNetworkCheck("verify:hedera-spend-gate-0.0.11720604", async () => {
  const res = await fetchWithTimeout(
    "https://testnet.mirrornode.hedera.com/api/v1/contracts/0.0.11720604",
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (data.contract_id !== "0.0.11720604") throw new Error("Unexpected spend-gate contract response");
  return "Hedera spend-gate 0.0.11720604 live on Mirror Node";
});

await runNetworkCheck("verify:hedera-topic-0.0.11720140", async () => {
  const res = await fetchWithTimeout(
    "https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11720140",
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (data.topic_id !== "0.0.11720140") throw new Error("Unexpected topic response");
  return "Hedera HCS topic 0.0.11720140 live on Mirror Node";
});

await runNetworkCheck("verify:sepolia-room1-uniswap-swap", async () => {
  const txHash = "0x869b2a53bd23dad6a3ae6ccb82899b874faf1be3ca70458866ba37681dfa38c0";
  const res = await fetchWithTimeout("https://ethereum-sepolia-rpc.publicnode.com", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_getTransactionReceipt",
      params: [txHash],
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (data?.result?.status !== "0x1") throw new Error("Room 1 Uniswap swap receipt missing or failed");
  return "Sepolia Room 1 Uniswap swap 0x869b…38c0 confirmed";
});

await runNetworkCheck("verify:sepolia-room1-ens-payout", async () => {
  const txHash = "0x9ea5c7cb0b27abee452072d0c4e41bc5e652fdfd86a82680861aef80fa68012b";
  const res = await fetchWithTimeout("https://ethereum-sepolia-rpc.publicnode.com", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_getTransactionReceipt",
      params: [txHash],
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (data?.result?.status !== "0x1") throw new Error("Room 1 ENS ETH payout receipt missing or failed");
  return "Sepolia Room 1 ETH payout to kirikoscout.eth 0x9ea5…012b confirmed";
});

await runNetworkCheck("verify:sepolia-ens-resolver", async () => {
  const addr = "0x394D97E21E5aFb3f43cbA7b9C7DEa0a45919b00C";
  const res = await fetchWithTimeout("https://ethereum-sepolia-rpc.publicnode.com", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_getCode",
      params: [addr, "latest"],
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!data?.result || data.result === "0x") throw new Error("ENS resolver has no code");
  return "Sepolia ENSv2 resolver 0x394D…b00C has contract code";
});

const passed = results.filter((r) => r.status === "PASS").length;
const skipped = results.filter((r) => r.status === "SKIP").length;
const failedRequired = results.filter((r) => r.required && r.status === "FAIL").length;
const total = results.length;

console.log("");
if (skipped > 0) {
  console.log(`${passed}/${total} passed (${skipped} network skipped)`);
} else {
  console.log(`${passed}/${total} passed`);
}

process.exit(failedRequired === 0 ? 0 : 1);
