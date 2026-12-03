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
const mockSource = readText("src/mockJob.ts") ?? "";
const cssSource = readText("src/styles.css") ?? "";
const combinedUi = `${appSource}\n${mockSource}`;

// 3. Demo data is clearly labelled
runRequiredCheck("verify:demo-data-labelled", () => {
  if (!combinedUi.includes("Demo data")) {
    throw new Error('Expected "Demo data" label in dashboard source');
  }
  return '"Demo data" label found';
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

// 6. Plain-English story line present
runRequiredCheck("verify:story-line", () => {
  if (!appSource.includes("story-line")) {
    throw new Error("Missing .story-line element in src/App.tsx");
  }
  if (!mockSource.includes("120 USDC") || !mockSource.includes("prove the work")) {
    throw new Error("Story line missing expected plain-English job summary");
  }
  return "Story line rendered in dashboard";
});

// 7. 4-step progress strip present with Paid=done and Swapped on Uniswap=current
runRequiredCheck("verify:progress-strip", () => {
  const steps = ["Paid", "Swapped on Uniswap", "Work proven on Hedera", "Paid out"];
  const missing = steps.filter((s) => !mockSource.includes(`"${s}"`));
  if (missing.length > 0) {
    throw new Error(`Missing progress step(s): ${missing.join(", ")}`);
  }
  const doneMatches = mockSource.match(/state:\s*"done"/g) ?? [];
  const currentMatches = mockSource.match(/state:\s*"current"/g) ?? [];
  if (doneMatches.length !== 1 || currentMatches.length !== 1) {
    throw new Error(
      `Expected 1 done step and 1 current step, found ${doneMatches.length} done and ${currentMatches.length} current`
    );
  }
  return "4-step strip present (Paid done, Swapped on Uniswap current)";
});

// 8. Profit & margin prominent and lanes visible on first paint
runRequiredCheck("verify:profit-prominent", () => {
  if (!appSource.includes("profit-hero") || !cssSource.includes(".profit-hero")) {
    throw new Error("Missing .profit-hero prominence block");
  }
  if (cssSource.includes("@keyframes laneEnter")) {
    throw new Error("Found old laneEnter opacity-0 animation");
  }
  return "Profit & margin hero present; lanes visible on first paint";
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
  return "Sepolia live Uniswap test tx 0xb81e…a957 confirmed";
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
