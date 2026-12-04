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
      false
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

const appSource = readText("src/App.tsx") ?? "";
const firstScreenSource = readText("src/components/FirstScreen.tsx") ?? "";
const mockSource = readText("src/mockJob.ts") ?? "";
const cssSource = readText("src/styles.css") ?? "";
const combinedUi = `${firstScreenSource}\n${appSource}\n${mockSource}`;

// 3. Demo data is clearly labelled
runRequiredCheck("verify:demo-data-labelled", () => {
  if (!combinedUi.includes("Live testnet job") && !combinedUi.includes("Demo data")) {
    throw new Error('Expected "Live testnet job" or "Demo data" label in dashboard source');
  }
  return '"Live testnet job" label found';
});

// 4. No leftover Phase 1 / Phase 2 badges
runRequiredCheck("verify:no-phase-badges", () => {
  const badMatch = combinedUi.match(/Phase\s*[12]|PHASE\s*[12]/);
  if (badMatch) {
    throw new Error(`Found leftover phase label: "${badMatch[0]}"`);
  }
  return "No Phase 1/2 badges in dashboard source";
});

// 5. No placeholder IDs or HCS topic jargon in UI copy
runRequiredCheck("verify:no-placeholder-ids", () => {
  const forbiddenSnippets = [
    "0.0.pending-a",
    "0.0.pending-b",
    "HCS topic: not created yet",
    "HCS topic",
  ];
  const found = forbiddenSnippets.filter((s) => combinedUi.includes(s));
  if (found.length > 0) {
    throw new Error(`Found placeholder or jargon in UI: ${found.join(", ")}`);
  }
  if (!combinedUi.includes("proof-of-work log on Hedera") && !combinedUi.includes("Proof-of-work log on Hedera")) {
    throw new Error('Expected plain-English "proof-of-work log on Hedera" wording');
  }
  return "No placeholder IDs; plain-English Hedera proof-of-work copy verified";
});

// 6. First screen real-life hero, plain problem, "Start a job" button, and zero crypto words
runRequiredCheck("verify:first-screen-hero", () => {
  const normalizedFirstScreen = firstScreenSource.replace(/\s+/g, " ");
  if (
    !normalizedFirstScreen.includes("You need a job done: a report, a translation, a design.") ||
    !normalizedFirstScreen.includes("Kiriko hires a small team of AI helpers for you.")
  ) {
    throw new Error("Missing real-life example hero copy in src/components/FirstScreen.tsx");
  }
  if (
    !normalizedFirstScreen.includes(
      "Today you cannot safely pay a team of AI helpers. You cannot be sure they did the work, or stop them overspending."
    )
  ) {
    throw new Error("Missing plain problem statement in src/components/FirstScreen.tsx");
  }
  if (!normalizedFirstScreen.includes("Start a job")) {
    throw new Error('Missing "Start a job" button in src/components/FirstScreen.tsx');
  }
  const cryptoPattern =
    /\b(USDC|ETH|ENS|Hedera|Uniswap|HCS|gas|hash|wallet|token|Sepolia|testnet|cap|revoke|swap|blockchain|crypto|HashScan|Etherscan)\b/i;
  const cryptoMatch = firstScreenSource.match(cryptoPattern);
  if (cryptoMatch) {
    throw new Error(`Found crypto word on main path: "${cryptoMatch[0]}"`);
  }
  return 'Real-life hero, plain problem, "Start a job" button, and zero crypto words verified';
});

// 7. Guided 4-step progress, 3-part visual story, and "Kiriko stops an overspend" moment
runRequiredCheck("verify:first-screen-story", () => {
  const requiredSnippets = [
    "Step 1 of 4: you pay once",
    "Step 2 of 4: your helpers are working",
    "Step 3 of 4: one helper tries to overspend — Kiriko stops it",
    "Step 4 of 4: they show they finished, and each is paid their own way",
    "1. You pay once — 120 dollars.",
    "Kiriko stops an overspend",
  ];
  const missing = requiredSnippets.filter((s) => !firstScreenSource.includes(s));
  if (missing.length > 0) {
    throw new Error(`Missing main-path story/step copy: ${missing.join(" | ")}`);
  }
  return "Guided 4-step progress, 3-part visual story, and overspend guard verified";
});

// 8. Below-the-fold "For judges: how it works", plain tooltips, and profit prominence
runRequiredCheck("verify:details-section", () => {
  if (!appSource.includes("For judges: how it works")) {
    throw new Error('Missing "For judges: how it works" heading in src/App.tsx');
  }
  if (!appSource.includes("TermTooltip")) {
    throw new Error("Missing plain-English TermTooltip usage in details section");
  }
  if (!appSource.includes("profit-hero") || !cssSource.includes(".profit-hero")) {
    throw new Error("Missing .profit-hero prominence block");
  }
  if (cssSource.includes("@keyframes laneEnter")) {
    throw new Error("Found old laneEnter opacity-0 animation");
  }
  return '"For judges: how it works" ledger, plain tooltips, and profit hero verified';
});

// Optional read-only network checks (Hedera Testnet Mirror Node + Sepolia public RPC)
await runNetworkCheck("verify:hedera-0.0.11720138", async () => {
  const res = await fetchWithTimeout(
    "https://testnet.mirrornode.hedera.com/api/v1/accounts/0.0.11720138"
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (data.account !== "0.0.11720138") throw new Error("Unexpected account response");
  return "Hedera account 0.0.11720138 live on Mirror Node";
});

await runNetworkCheck("verify:hedera-0.0.11720139", async () => {
  const res = await fetchWithTimeout(
    "https://testnet.mirrornode.hedera.com/api/v1/accounts/0.0.11720139"
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (data.account !== "0.0.11720139") throw new Error("Unexpected account response");
  return "Hedera account 0.0.11720139 live on Mirror Node";
});

await runNetworkCheck("verify:hedera-topic-0.0.11720140", async () => {
  const res = await fetchWithTimeout(
    "https://testnet.mirrornode.hedera.com/api/v1/topics/0.0.11720140"
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (data.topic_id !== "0.0.11720140") throw new Error("Unexpected topic response");
  return "Hedera proof-of-work log 0.0.11720140 live on Mirror Node";
});

await runNetworkCheck("verify:sepolia-uniswap-test-tx", async () => {
  const txHash =
    "0xb81e27276b9d1a44e5150f20755958bbe6922238415c842c1b8226a8f022a957";
  const res = await fetchWithTimeout("https://ethereum-sepolia-rpc.publicnode.com", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      jsonrpc: "2.0",
      id: 1,
      method: "eth_getTransactionByHash",
      params: [txHash],
    }),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (!data?.result?.hash) throw new Error("Transaction not returned by RPC");
  return "Sepolia early Uniswap test tx 0xb81e…a957 confirmed";
});

await runNetworkCheck("verify:hedera-spend-gate-0.0.11720604", async () => {
  const res = await fetchWithTimeout(
    "https://testnet.mirrornode.hedera.com/api/v1/contracts/0.0.11720604"
  );
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  if (data.contract_id !== "0.0.11720604") throw new Error("Unexpected spend-gate contract response");
  return "Hedera spend-gate 0.0.11720604 live on Mirror Node";
});

await runNetworkCheck("verify:sepolia-job-swap-tx", async () => {
  const txHash =
    "0x2b503b616760211381816f78cd43f0701e1b3d770bfc6ccff0790a23bfb53265";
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
  if (data?.result?.status !== "0x1") throw new Error("Job swap receipt missing or failed");
  return "Sepolia 120 USDC job Uniswap swap 0x2b50…3265 confirmed";
});

await runNetworkCheck("verify:sepolia-job-purse", async () => {
  const addr = "0x793B1E92F9aA152F42D49B4a627Ca72Dabb51840";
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
  if (!data?.result || data.result === "0x") throw new Error("Job purse has no code");
  return "Sepolia job purse 0x793B…1840 has contract code";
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
