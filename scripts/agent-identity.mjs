#!/usr/bin/env node
/**
 * Create Kiriko's helper agent on-chain identity on Hedera Testnet using
 * Hedera HCS-14 (Universal Agent ID) + HCS-11 AI Agent Profile via
 * @hashgraphonline/standards-sdk, link it to kirikoscout.eth + ledger topic
 * 0.0.11720140, and optionally set the Sepolia ENS "agent-id" text record.
 *
 * Idempotent: if docs/live/agent-identity.json already exists, prints it and exits.
 * Never logs or writes private keys or secrets.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Contract, JsonRpcProvider, Wallet, namehash, parseUnits } from "ethers";
import {
  AccountId,
  Client,
  PrivateKey,
  TopicCreateTransaction,
  TopicMessageSubmitTransaction,
} from "@hashgraph/sdk";
import {
  AIAgentCapability,
  AIAgentType,
  HCS11Client,
  HCS14Client,
  createUaid,
  parseHcs14Did,
} from "@hashgraphonline/standards-sdk";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");
const OUT_PATH = join(ROOT, "docs/live/agent-identity.json");

// 1. Idempotency guard: if docs/live/agent-identity.json exists, print and exit.
if (existsSync(OUT_PATH)) {
  console.log(readFileSync(OUT_PATH, "utf8").trim());
  process.exit(0);
}

function loadEnvFile(filePath) {
  if (!filePath || !existsSync(filePath)) return;
  for (const line of readFileSync(filePath, "utf8").split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    const val = trimmed.slice(eq + 1).trim();
    if (process.env[key] == null || process.env[key] === "") {
      process.env[key] = val;
    }
  }
}

// Load credentials silently from .env and ~/.secrets/kiriko_hedera.env (never echo).
loadEnvFile(process.env.KIRIKO_ENV_FILE);
loadEnvFile(join(ROOT, ".env"));
loadEnvFile(join(homedir(), ".secrets/kiriko_hedera.env"));

function toHashScanTxId(txIdStr) {
  const s = String(txIdStr || "");
  const m = s.match(/^(\d+\.\d+\.\d+)@(\d+)\.(\d+)$/);
  return m ? `${m[1]}-${m[2]}-${m[3]}` : s;
}

const ENS_NAME = "kirikoscout.eth";
const ENS_RESOLVER = "0x394D97E21E5aFb3f43cbA7b9C7DEa0a45919b00C";
const LEDGER_TOPIC_ID = process.env.HEDERA_HCS_TOPIC_ID || "0.0.11720140";
const SPEND_GATE_ID = "0.0.11720604";
const SEPOLIA_RPC = process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";
const ENS_TEXT_KEY = "agent-id";

const RESOLVER_ABI = [
  "function addr(bytes32 node) view returns (address)",
  "function text(bytes32 node, string key) view returns (string)",
  "function setText(bytes32 node, string key, string value)",
];

async function resolveHelperEns(provider) {
  const resolver = new Contract(ENS_RESOLVER, RESOLVER_ABI, provider);
  const node = namehash(ENS_NAME);
  const [payoutAddress, payoutRecord, hederaAccount] = await Promise.all([
    resolver.addr(node),
    resolver.text(node, "kiriko.payout"),
    resolver.text(node, "kiriko.hedera"),
  ]);
  if (!payoutAddress || payoutAddress === "0x0000000000000000000000000000000000000000") {
    throw new Error(`ENS ${ENS_NAME} returned zero payout address`);
  }
  return {
    ensName: ENS_NAME,
    resolverAddress: ENS_RESOLVER,
    payoutAddress,
    payoutRecord: payoutRecord || "eip155:11155111/slip44:60",
    helperHederaAccount: hederaAccount || "0.0.11720138",
  };
}

async function publishProfileViaNativeHcs(hederaClient, operatorKey, profileJson) {
  const createTx = await new TopicCreateTransaction()
    .setTopicMemo(`hcs-11:${ENS_NAME}`)
    .setSubmitKey(operatorKey.publicKey)
    .execute(hederaClient);
  const createRec = await createTx.getReceipt(hederaClient);
  const topicId = createRec.topicId?.toString();
  if (!topicId) {
    throw new Error("Failed to create HCS-11 profile topic on Hedera Testnet");
  }
  const createTxId = createTx.transactionId.toString();

  const submitTx = await new TopicMessageSubmitTransaction()
    .setTopicId(topicId)
    .setMessage(profileJson)
    .execute(hederaClient);
  const submitRec = await submitTx.getReceipt(hederaClient);
  const submitTxId = submitTx.transactionId.toString();
  const sequenceNumber = submitRec.topicSequenceNumber?.toString() ?? "1";

  return {
    standard: "HCS-11",
    method: "hcs-topic",
    topicId,
    topicHref: `https://hashscan.io/testnet/topic/${topicId}`,
    createTransactionId: createTxId,
    createTransactionHref: `https://hashscan.io/testnet/transaction/${toHashScanTxId(createTxId)}`,
    transactionId: submitTxId,
    transactionHref: `https://hashscan.io/testnet/transaction/${toHashScanTxId(submitTxId)}`,
    sequenceNumber,
  };
}

async function setEnsAgentTextRecord(sepoliaProvider, rawKey, uaid) {
  const skipped = (reason) => ({
    key: ENS_TEXT_KEY,
    status: "skipped",
    verified: false,
    reason,
  });
  if (!rawKey) return skipped("Sepolia signer is not configured");

  let step = "Read ENS text record";
  try {
    const wallet = new Wallet(rawKey, sepoliaProvider);
    const resolver = new Contract(ENS_RESOLVER, RESOLVER_ABI, wallet);
    const node = namehash(ENS_NAME);
    const existing = await resolver.text(node, ENS_TEXT_KEY);
    if (existing === uaid) {
      return {
        key: ENS_TEXT_KEY,
        resolver: ENS_RESOLVER,
        value: uaid,
        status: "already_set",
        verified: true,
      };
    }

    step = "Estimate ENS text record fee";
    const feeData = await sepoliaProvider.getFeeData();
    const minMaxFee = parseUnits("2", "gwei");
    const minPriority = parseUnits("1", "gwei");
    const maxFeePerGas =
      feeData.maxFeePerGas && feeData.maxFeePerGas > minMaxFee
        ? (feeData.maxFeePerGas * 12n) / 10n
        : minMaxFee;
    const maxPriorityFeePerGas =
      feeData.maxPriorityFeePerGas && feeData.maxPriorityFeePerGas > minPriority
        ? feeData.maxPriorityFeePerGas
        : minPriority;

    const est = await resolver.setText.estimateGas(node, ENS_TEXT_KEY, uaid);
    const gasLimit = est * 2n + 50_000n;
    if (gasLimit * maxFeePerGas > parseUnits("0.0003", "ether")) {
      return skipped("Estimated maximum fee exceeds 0.0003 Sepolia ETH");
    }
    step = "Submit ENS text record";
    const tx = await resolver.setText(node, ENS_TEXT_KEY, uaid, {
      gasLimit,
      maxFeePerGas,
      maxPriorityFeePerGas,
    });
    const rec = await tx.wait();
    if (!rec || rec.status !== 1) {
      throw new Error(`ENS setText reverted (${tx.hash})`);
    }
    const readback = await resolver.text(node, ENS_TEXT_KEY).catch(() => null);
    return {
      key: ENS_TEXT_KEY,
      resolver: ENS_RESOLVER,
      value: uaid,
      tx: rec.hash,
      href: `https://sepolia.etherscan.io/tx/${rec.hash}`,
      status: "set",
      verified: readback === uaid,
    };
  } catch {
    return skipped(step + " failed");
  }
}

let step = "Load Hedera operator";

async function main() {
  const operatorId =
    process.env.HEDERA_ACCOUNT_ID || process.env.HEDERA_OPERATOR_ID || "0.0.11702749";
  const rawKey = process.env.HEDERA_PRIVATE_KEY || process.env.HEDERA_OPERATOR_KEY;
  if (!rawKey) {
    throw new Error("Missing HEDERA_PRIVATE_KEY / HEDERA_OPERATOR_KEY in .env or ~/.secrets/kiriko_hedera.env");
  }
  const sepoliaKey = process.env.SEPOLIA_DEPLOYER_PRIVATE_KEY;
  const keyHex = rawKey.startsWith("0x") ? rawKey.slice(2) : rawKey;
  const operatorKey = PrivateKey.fromStringECDSA(keyHex);

  const sepoliaProvider = new JsonRpcProvider(SEPOLIA_RPC, 11155111);
  const hederaClient = Client.forTestnet().setOperator(
    AccountId.fromString(operatorId),
    operatorKey,
  );

  try {
    // Step 1: Resolve kirikoscout.eth live from Sepolia ENS
    step = "Resolve helper ENS on Sepolia";
    const ens = await resolveHelperEns(sepoliaProvider);

    // Step 2: Generate HCS-14 Universal Agent ID (UAID) via @hashgraphonline/standards-sdk
    step = "Generate HCS-14 UAID";
    const hcs14 = new HCS14Client();
    const nativeId = hcs14.toHederaCaip10("testnet", ens.helperHederaAccount);
    const payoutCaip10 = hcs14.toEip155Caip10(11155111, ens.payoutAddress);
    const skills = [
      AIAgentCapability.TRANSACTION_ANALYTICS,
      AIAgentCapability.WORKFLOW_AUTOMATION,
    ];

    const canonicalAgentData = {
      registry: "hol",
      name: ens.ensName,
      version: "1.0.0",
      protocol: "hcs-10",
      nativeId,
      skills,
    };

    const uaid = await createUaid(canonicalAgentData, {
      uid: `${LEDGER_TOPIC_ID}@${ens.helperHederaAccount}`,
      registry: "hol",
      proto: "hcs-10",
      nativeId,
      domain: ens.ensName,
    });
    const parsedUaid = parseHcs14Did(uaid);

    // Step 3: Build & validate HCS-11 AI Agent Profile containing the UAID
    step = "Build HCS-11 profile";
    const hcs11Client = new HCS11Client({
      network: "testnet",
      auth: { operatorId },
      client: hederaClient,
      silent: true,
    });

    const profile = hcs11Client.createAIAgentProfile(
      "Kiriko Scout",
      AIAgentType.AUTONOMOUS,
      skills,
      "kiriko-fixer-rule-engine-v1",
      {
        alias: ens.ensName,
        bio: `AI stealth heist helper for Kiriko under a $5 Hedera spend-gate (${SPEND_GATE_ID}), paid via Sepolia ENS (${ens.ensName}) and Uniswap v3.`,
        creator: "Kiriko (1momoh)",
        outboundTopicId: LEDGER_TOPIC_ID,
        baseAccount: ens.helperHederaAccount,
        properties: {
          standard: "HCS-14",
          ensName: ens.ensName,
          ensResolver: ens.resolverAddress,
          payoutAddress: ens.payoutAddress,
          payoutCaip10,
          payoutRecord: ens.payoutRecord,
          hederaAccount: ens.helperHederaAccount,
          operatorAccount: operatorId,
          ledgerTopicId: LEDGER_TOPIC_ID,
          spendGateContractId: SPEND_GATE_ID,
        },
      },
    );
    profile.uaid = uaid;

    const validation = hcs11Client.validateProfile(profile);
    if (!validation.valid) {
      throw new Error(`Invalid HCS-11 profile: ${validation.errors.join(", ")}`);
    }
    const profileJson = hcs11Client.profileToJSONString(profile);

    step = "Publish HCS-11 profile";
    const profileResult = await publishProfileViaNativeHcs(hederaClient, operatorKey, profileJson);

    // Step 4: Anchor an HCS-14 identity attestation message on the existing ledger topic 0.0.11720140
    step = "Submit ledger attestation";
    const attestationPayload = {
      app: "kiriko",
      standard: "HCS-14",
      event: "agent_identity_registered",
      uaid,
      ensName: ens.ensName,
      helperHederaAccount: ens.helperHederaAccount,
      payoutAddress: ens.payoutAddress,
      payoutRecord: ens.payoutRecord,
      profileTopicId: profileResult.topicId,
      ledgerTopicId: LEDGER_TOPIC_ID,
      spendGateContractId: SPEND_GATE_ID,
      timestamp: new Date().toISOString(),
    };

    const attestTx = await new TopicMessageSubmitTransaction()
      .setTopicId(LEDGER_TOPIC_ID)
      .setMessage(JSON.stringify(attestationPayload))
      .execute(hederaClient);
    const attestRec = await attestTx.getReceipt(hederaClient);
    const attestTxId = attestTx.transactionId.toString();
    const attestSeq = attestRec.topicSequenceNumber?.toString() ?? null;

    // Step 5: Set Sepolia ENS text record "agent-id" on kirikoscout.eth (best-effort)
    const ensTextRecord = await setEnsAgentTextRecord(sepoliaProvider, sepoliaKey, uaid);

    // Step 6: Save public-only output JSON
    const output = {
      standard: "HCS-14",
      sdk: "@hashgraphonline/standards-sdk",
      network: "testnet",
      uaid,
      parsedUaid,
      ensName: ens.ensName,
      ensResolver: ens.resolverAddress,
      ensAppHref: `https://sepolia.app.ens.domains/${ens.ensName}`,
      helperHederaAccount: ens.helperHederaAccount,
      helperHederaAccountHref: `https://hashscan.io/testnet/account/${ens.helperHederaAccount}`,
      operatorAccount: operatorId,
      payoutAddress: ens.payoutAddress,
      payoutAddressHref: `https://sepolia.etherscan.io/address/${ens.payoutAddress}`,
      payoutRecord: ens.payoutRecord,
      spendGateContractId: SPEND_GATE_ID,
      spendGateHref: `https://hashscan.io/testnet/contract/${SPEND_GATE_ID}`,
      ledgerTopicId: LEDGER_TOPIC_ID,
      ledgerTopicHref: `https://hashscan.io/testnet/topic/${LEDGER_TOPIC_ID}`,
      profile: profileResult,
      ledgerAttestation: {
        topicId: LEDGER_TOPIC_ID,
        topicHref: `https://hashscan.io/testnet/topic/${LEDGER_TOPIC_ID}`,
        transactionId: attestTxId,
        transactionHref: `https://hashscan.io/testnet/transaction/${toHashScanTxId(attestTxId)}`,
        sequenceNumber: attestSeq,
      },
      hashscanHref: profileResult.topicHref,
      ensTextRecord,
      createdAt: new Date().toISOString(),
    };

    step = "Save public identity record";
    mkdirSync(dirname(OUT_PATH), { recursive: true });
    writeFileSync(OUT_PATH, JSON.stringify(output, null, 2) + "\n");
    console.log(JSON.stringify(output, null, 2));
  } finally {
    try {
      hederaClient.close();
    } catch {}
  }
}

main()
  .then(() => process.exit(0))
  .catch(() => {
    console.error(step + " failed");
    process.exit(1);
  });
