/**
 * Live testnet bridge for Kiriko's 2D arcade game.
 *
 * Reads secrets from .env on the local machine (or Render env vars).
 * Never ships keys to the browser and never prints private keys.
 *
 * Reuses the deployed Kiriko contracts & records:
 * - Hedera Spend-Gate: 0.0.11720604 (0x84bee6B93471ead3D87dd295bE2179e740424930)
 * - Hedera HCS Topic:  0.0.11720140
 * - Sepolia ENSv2 Resolver: 0x394D97E21E5aFb3f43cbA7b9C7DEa0a45919b00C (kirikoscout.eth)
 * - Sepolia Uniswap v3 QuoterV2 & SwapRouter02
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  Contract,
  JsonRpcProvider,
  Wallet,
  formatUnits,
  namehash,
  parseUnits,
} from "ethers";
import {
  AccountId,
  Client,
  PrivateKey,
  TopicMessageSubmitTransaction,
} from "@hashgraph/sdk";

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = join(__dirname, "..");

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

loadEnvFile(process.env.KIRIKO_ENV_FILE);
loadEnvFile(join(ROOT, ".env"));

export function redactSecrets(input) {
  const privateKey = process.env.HEDERA_PRIVATE_KEY?.replace(/^0x/i, "");
  let message = String(input ?? "");
  if (privateKey) {
    message = message.split(privateKey).join("[redacted]");
  }
  return message
    .replace(/https?:\/\/[^\s"'<>]+/gi, "[redacted URL]")
    .replace(/0x[a-fA-F0-9]{48,}/g, "0x[redacted]");
}

export const CONFIG = {
  sepoliaRpc: process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com",
  hederaRpc: process.env.HEDERA_JSON_RPC || "https://testnet.hashio.io/api",
  spendGateAddress: "0x84bee6B93471ead3D87dd295bE2179e740424930",
  spendGateHederaId: "0.0.11720604",
  hcsTopicId: process.env.HEDERA_HCS_TOPIC_ID || "0.0.11720140",
  ensResolverAddress: "0x394D97E21E5aFb3f43cbA7b9C7DEa0a45919b00C",
  fixerEnsName: "kirikoscout.eth",
  usdcAddress: "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238",
  wethAddress: "0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14",
  swapRouterAddress: "0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E",
  quoterV2Address: "0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3",
  defaultCapUsdc: 5.0,
};

const SPEND_GATE_ABI = [
  "function register(address agent, uint256 cap)",
  "function revoke(address agent)",
  "function trySpend(address agent, uint256 amount) returns (bool allowed)",
  "function agents(address agent) view returns (uint256 cap, uint256 spent, bool revoked, bool exists)",
  "event AgentRegistered(address indexed agent, uint256 cap)",
  "event Spent(address indexed agent, uint256 amount, uint256 spent, uint256 cap)",
  "event OverspendBlocked(address indexed agent, uint256 amount, uint256 remaining)",
  "event Revoked(address indexed agent)",
  "event SpendRejectedAfterRevoke(address indexed agent, uint256 amount)",
];

const RESOLVER_ABI = [
  "function text(bytes32 node, string key) view returns (string)",
  "function addr(bytes32 node) view returns (address)",
];

const ERC20_ABI = [
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function balanceOf(address owner) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)",
];

const WETH_ABI = [
  ...ERC20_ABI,
  "function withdraw(uint256 wad)",
];

const ROUTER_ABI = [
  "function exactInputSingle((address tokenIn, address tokenOut, uint24 fee, address recipient, uint256 amountIn, uint256 amountOutMinimum, uint160 sqrtPriceLimitX96)) payable returns (uint256 amountOut)",
];

const QUOTER_ABI = [
  "function quoteExactInputSingle((address tokenIn, address tokenOut, uint256 amountIn, uint24 fee, uint160 sqrtPriceLimitX96)) returns (uint256 amountOut, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)",
];

const sepoliaProvider = new JsonRpcProvider(CONFIG.sepoliaRpc, 11155111, { staticNetwork: true });
const hederaProvider = new JsonRpcProvider(CONFIG.hederaRpc, 296, { staticNetwork: true });

const SESSIONS_LOG_PATH = join(ROOT, "docs/live/game-sessions.json");

export function readSessionsLog() {
  if (!existsSync(SESSIONS_LOG_PATH)) {
    return {
      networkNote: "All links below are testnet only (Sepolia + Hedera testnet).",
      spendGateContract: CONFIG.spendGateHederaId,
      hcsTopicId: CONFIG.hcsTopicId,
      fixerEnsName: CONFIG.fixerEnsName,
      sessions: [],
    };
  }
  try {
    return JSON.parse(readFileSync(SESSIONS_LOG_PATH, "utf8"));
  } catch {
    return {
      networkNote: "All links below are testnet only (Sepolia + Hedera testnet).",
      spendGateContract: CONFIG.spendGateHederaId,
      hcsTopicId: CONFIG.hcsTopicId,
      fixerEnsName: CONFIG.fixerEnsName,
      sessions: [],
    };
  }
}

export function appendSessionEvent(sessionId, event) {
  const log = readSessionsLog();
  let entry = log.sessions.find((s) => s.sessionId === sessionId);
  if (!entry) {
    entry = {
      sessionId,
      startedAt: new Date().toISOString(),
      events: [],
    };
    log.sessions.unshift(entry);
    if (log.sessions.length > 25) log.sessions = log.sessions.slice(0, 25);
  }
  entry.updatedAt = new Date().toISOString();
  entry.events.push({
    at: new Date().toISOString(),
    ...event,
  });
  try {
    mkdirSync(dirname(SESSIONS_LOG_PATH), { recursive: true });
    writeFileSync(SESSIONS_LOG_PATH, JSON.stringify(log, null, 2) + "\n");
  } catch (err) {
    // A read-only disk (hosting) must never break a payment. The receipts are on-chain anyway.
    console.warn("[kiriko-server] could not write the session log:", err?.code || err?.message);
  }
  return entry;
}

export function isLiveConfigured() {
  return Boolean(process.env.HEDERA_PRIVATE_KEY && (process.env.HEDERA_ACCOUNT_ID || process.env.HEDERA_OPERATOR_ID));
}

function getOperatorWallets() {
  const rawKey = process.env.HEDERA_PRIVATE_KEY;
  if (!rawKey) throw new Error("Server is missing HEDERA_PRIVATE_KEY (practice mode only)");
  return {
    sepoliaWallet: new Wallet(rawKey, sepoliaProvider),
    hederaWallet: new Wallet(rawKey, hederaProvider),
    rawKey,
  };
}

async function getHederaOverrides(gasLimit = 500_000) {
  const feeData = await hederaProvider.getFeeData();
  const baseFee = feeData.maxFeePerGas ?? feeData.gasPrice ?? parseUnits("500", "gwei");
  return {
    gasLimit,
    maxFeePerGas: baseFee,
    maxPriorityFeePerGas: feeData.maxPriorityFeePerGas ?? 0n,
  };
}

async function getSepoliaOverrides(gasLimit = 500_000) {
  const feeData = await sepoliaProvider.getFeeData();
  const minMaxFee = parseUnits("2", "gwei");
  const minPriority = parseUnits("1", "gwei");
  const maxFeePerGas = feeData.maxFeePerGas && feeData.maxFeePerGas > minMaxFee
    ? (feeData.maxFeePerGas * 12n) / 10n
    : minMaxFee;
  const maxPriorityFeePerGas = feeData.maxPriorityFeePerGas && feeData.maxPriorityFeePerGas > minPriority
    ? feeData.maxPriorityFeePerGas
    : minPriority;
  return {
    gasLimit,
    maxFeePerGas,
    maxPriorityFeePerGas,
  };
}

export async function readFixerEns(ensName = CONFIG.fixerEnsName) {
  const resolver = new Contract(CONFIG.ensResolverAddress, RESOLVER_ABI, sepoliaProvider);
  const node = namehash(ensName);
  const [addr, payoutRecord, hederaAccount] = await Promise.all([
    resolver.addr(node),
    resolver.text(node, "kiriko.payout"),
    resolver.text(node, "kiriko.hedera"),
  ]);

  const isEthPayout = payoutRecord.includes("slip44:60");
  const tokenSymbol = isEthPayout ? "ETH" : "USDC";

  return {
    ensName,
    resolverAddress: CONFIG.ensResolverAddress,
    resolverHref: `https://sepolia.etherscan.io/address/${CONFIG.ensResolverAddress}`,
    payoutAddress: addr,
    payoutAddressHref: `https://sepolia.etherscan.io/address/${addr}`,
    payoutRecord,
    tokenSymbol,
    hederaAccount: hederaAccount || "0.0.11720138",
    hederaAccountHref: `https://hashscan.io/testnet/account/${hederaAccount || "0.0.11720138"}`,
  };
}

export async function quoteDoorFee(amountUsdc) {
  const numericAmount = Number(amountUsdc);
  if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
    throw new Error("Invalid USDC amount for quote");
  }
  const amountInUnits = parseUnits(numericAmount.toFixed(6), 6);
  const quoter = new Contract(CONFIG.quoterV2Address, QUOTER_ABI, sepoliaProvider);

  const feeTiers = [3000, 500, 10000, 100];
  let amountOut = 0n;
  let feeUsed = null;
  for (const fee of feeTiers) {
    try {
      const result = await quoter.quoteExactInputSingle.staticCall({
        tokenIn: CONFIG.usdcAddress,
        tokenOut: CONFIG.wethAddress,
        amountIn: amountInUnits,
        fee,
        sqrtPriceLimitX96: 0,
      });
      amountOut = result.amountOut ?? result[0];
      if (amountOut > 0n) {
        feeUsed = fee;
        break;
      }
    } catch {
      // try next fee tier
    }
  }

  if (feeUsed === null || amountOut === 0n) {
    throw new Error("No Sepolia Uniswap v3 quote available for USDC -> WETH");
  }

  return {
    amountUsdc: numericAmount.toFixed(2),
    amountInUnits: amountInUnits.toString(),
    amountOutWeth: formatUnits(amountOut, 18),
    amountOutWei: amountOut.toString(),
    feeTier: feeUsed,
    pair: "USDC -> ETH (via WETH)",
    quoterAddress: CONFIG.quoterV2Address,
    routerAddress: CONFIG.swapRouterAddress,
  };
}

export async function getSpendGateAgentState(agentAddress) {
  const gate = new Contract(CONFIG.spendGateAddress, SPEND_GATE_ABI, hederaProvider);
  const [cap, spent, revoked, exists] = await gate.agents(agentAddress);
  const remaining = cap > spent ? cap - spent : 0n;
  return {
    agentAddress,
    capUsdc: Number(formatUnits(cap, 6)),
    spentUsdc: Number(formatUnits(spent, 6)),
    remainingUsdc: Number(formatUnits(remaining, 6)),
    revoked,
    exists,
    contractId: CONFIG.spendGateHederaId,
    contractHref: `https://hashscan.io/testnet/contract/${CONFIG.spendGateHederaId}`,
  };
}

export async function postHcsMessage(payload) {
  const accountIdStr = process.env.HEDERA_ACCOUNT_ID || process.env.HEDERA_OPERATOR_ID;
  const rawKey = process.env.HEDERA_PRIVATE_KEY;
  if (!accountIdStr || !rawKey) {
    throw new Error("Missing Hedera operator credentials for HCS");
  }
  const keyHex = rawKey.startsWith("0x") ? rawKey.slice(2) : rawKey;
  const client = Client.forTestnet().setOperator(
    AccountId.fromString(accountIdStr),
    PrivateKey.fromStringECDSA(keyHex),
  );
  try {
    const tx = await new TopicMessageSubmitTransaction()
      .setTopicId(CONFIG.hcsTopicId)
      .setMessage(JSON.stringify(payload))
      .execute(client);
    const receipt = await tx.getReceipt(client);
    const sequence = receipt.topicSequenceNumber?.toString() ?? null;
    return {
      topicId: CONFIG.hcsTopicId,
      sequence,
      status: receipt.status.toString(),
      href: `https://hashscan.io/testnet/topic/${CONFIG.hcsTopicId}`,
    };
  } finally {
    client.close();
  }
}

export async function registerGameFixerAgent(sessionId, capUsdc = CONFIG.defaultCapUsdc) {
  const { hederaWallet } = getOperatorWallets();
  const fixerAgentWallet = Wallet.createRandom();
  const agentAddress = fixerAgentWallet.address;
  const capUnits = parseUnits(Number(capUsdc).toFixed(6), 6);

  const gate = new Contract(CONFIG.spendGateAddress, SPEND_GATE_ABI, hederaWallet);
  const overrides = await getHederaOverrides(500_000);
  const tx = await gate.register(agentAddress, capUnits, overrides);
  const receipt = await tx.wait();
  if (receipt.status !== 1) {
    throw new Error(`Spend-gate register failed: ${tx.hash}`);
  }

  const state = await getSpendGateAgentState(agentAddress);
  const registerTx = {
    tx: tx.hash,
    href: `https://hashscan.io/testnet/transaction/${tx.hash}`,
    agentAddress,
    capUsdc: Number(capUsdc).toFixed(2),
  };

  appendSessionEvent(sessionId, {
    type: "register_fixer",
    ...registerTx,
  });

  return {
    agentAddress,
    registerTx,
    agentState: state,
  };
}

export async function executeDoorCharge({
  sessionId,
  agentAddress,
  room,
  amountUsdc,
  reason,
  purpose = "shortcut_door",
  resume = null,
  onAgentState,
}) {
  const { sepoliaWallet, hederaWallet } = getOperatorWallets();
  const operatorAddr = await sepoliaWallet.getAddress();

  // 1. Always read live ENS records first — door pays ONLY this address and token.
  const ens = await readFixerEns(CONFIG.fixerEnsName);
  const numericAmount = Number(amountUsdc);
  const amountUnits = parseUnits(numericAmount.toFixed(6), 6);

  // 2. Ask Hedera Spend-Gate whether this charge is allowed.
  //    On a resume, the spend was already approved and booked, so we never ask (or book) twice.
  let spendHash;
  let parsedEventName = "Unknown";
  let spendGateTx;
  if (resume) {
    spendHash = resume.spendGateTx.tx;
    parsedEventName = "Spent";
    spendGateTx = resume.spendGateTx;
  } else {
    const gate = new Contract(CONFIG.spendGateAddress, SPEND_GATE_ABI, hederaWallet);
    const gateOverrides = await getHederaOverrides(500_000);
    const spendTx = await gate.trySpend(agentAddress, amountUnits, gateOverrides);
    spendHash = spendTx.hash;
    const spendRec = await spendTx.wait();
    if (spendRec.status !== 1) {
      throw new Error(`Spend-gate trySpend tx reverted: ${spendTx.hash}`);
    }

    for (const log of spendRec.logs) {
      try {
        const parsed = gate.interface.parseLog(log);
        if (parsed?.name) {
          parsedEventName = parsed.name;
          break;
        }
      } catch {
        // ignore unrelated logs
      }
    }

    spendGateTx = {
      tx: spendTx.hash,
      href: `https://hashscan.io/testnet/transaction/${spendTx.hash}`,
      event: parsedEventName,
      amountUsdc: numericAmount.toFixed(2),
    };
  }

  const agentState = await getSpendGateAgentState(agentAddress);

  onAgentState?.(agentState);

  // 3. If Spend-Gate blocked or rejected after revoke, stamp refusal on HCS and do NOT swap/pay.
  if (parsedEventName !== "Spent") {
    const hcsProof = await postHcsMessage({
      app: "kiriko",
      event: parsedEventName === "SpendRejectedAfterRevoke" ? "charge_rejected_after_fire" : "overspend_blocked",
      purpose,
      sessionId,
      room,
      fixerEns: ens.ensName,
      agentAddress,
      requestedUsdc: numericAmount.toFixed(2),
      remainingUsdc: agentState.remainingUsdc.toFixed(2),
      spendGateTx: spendHash,
      reason: reason || "Requested fee exceeded spend-gate limit",
    });

    appendSessionEvent(sessionId, {
      type: "door_charge_blocked",
      purpose,
      room,
      amountUsdc: numericAmount.toFixed(2),
      spendGateTx,
      hcsProof,
    });

    return {
      allowed: false,
      purpose,
      status: parsedEventName === "SpendRejectedAfterRevoke" ? "revoked" : "blocked",
      message:
        parsedEventName === "SpendRejectedAfterRevoke"
          ? "Helper is already fired. Charge rejected."
          : purpose === "smoke_bomb"
            ? "Smoke bomb charge blocked by your limit."
            : purpose === "chase_escape"
              ? "Escape charge blocked. Hide behind cover or hit FIRE."
              : room === 2
                ? "Charge blocked: over your limit. Fire the helper and grab the case yourself."
                : "Charge blocked. Take the stairs.",
      spendGateTx,
      hcsProof,
      ens,
      agentState,
    };
  }

  // 4. Spend-Gate approved! Convert operator-funded guest USDC into the ENS payout token via Uniswap BEFORE opening the door.
  //    Each step is written down in `progress`. If a step fails, the caller keeps `pending` and can call again
  //    with `resume`: finished steps are skipped, and the spend is never booked a second time.
  const progress = resume?.progress ?? {};
  try {
    const quote = progress.quote ?? (progress.quote = await quoteDoorFee(numericAmount));
    const usdc = new Contract(CONFIG.usdcAddress, ERC20_ABI, sepoliaWallet);
    const weth = new Contract(CONFIG.wethAddress, WETH_ABI, sepoliaWallet);
    const router = new Contract(CONFIG.swapRouterAddress, ROUTER_ABI, sepoliaWallet);

    if (ens.tokenSymbol === "ETH") {
      if (!progress.uniswapTx) {
        const usdcBal = await usdc.balanceOf(operatorAddr);
        if (usdcBal < amountUnits) {
          throw new Error(`Operator Sepolia USDC balance too low (${formatUnits(usdcBal, 6)} USDC)`);
        }
        const allowance = await usdc.allowance(operatorAddr, CONFIG.swapRouterAddress);
        if (allowance < amountUnits) {
          const approveAmount = parseUnits("50", 6);
          const approveTx = await usdc.approve(
            CONFIG.swapRouterAddress,
            approveAmount,
            await getSepoliaOverrides(150_000),
          );
          await approveTx.wait();
        }

        const wethBefore = await weth.balanceOf(operatorAddr);
        const minOut = (BigInt(quote.amountOutWei) * 95n) / 100n;
        const swapTx = await router.exactInputSingle(
          {
            tokenIn: CONFIG.usdcAddress,
            tokenOut: CONFIG.wethAddress,
            fee: quote.feeTier,
            recipient: operatorAddr,
            amountIn: amountUnits,
            amountOutMinimum: minOut,
            sqrtPriceLimitX96: 0,
          },
          await getSepoliaOverrides(600_000),
        );
        const swapRec = await swapTx.wait();
        if (swapRec.status !== 1) {
          throw new Error(`Uniswap swap failed: ${swapTx.hash}`);
        }
        const wethAfter = await weth.balanceOf(operatorAddr);
        const received = wethAfter > wethBefore ? wethAfter - wethBefore : BigInt(quote.amountOutWei);
        progress.wethReceivedWei = received.toString();
        progress.uniswapTx = {
          tx: swapTx.hash,
          href: `https://sepolia.etherscan.io/tx/${swapTx.hash}`,
          amountInUsdc: numericAmount.toFixed(2),
          amountOutWeth: formatUnits(received, 18),
          feeTier: quote.feeTier,
        };
      }

      const wethReceived = BigInt(progress.wethReceivedWei);
      if (!progress.payoutTx) {
        // Unwrap WETH -> ETH and pay the exact ENS payout address
        if (!progress.unwrapped) {
          const wethBal = await weth.balanceOf(operatorAddr);
          if (wethBal >= wethReceived) {
            const unwrapTx = await weth.withdraw(wethReceived, await getSepoliaOverrides(120_000));
            await unwrapTx.wait();
          }
          progress.unwrapped = true;
        }
        if (process.env.KIRIKO_TEST_FAIL_PAYOUT_ONCE === "1" && !globalThis.__kirikoFailedOnce) {
          // Test switch for the resume path. Never set on the hosted service.
          globalThis.__kirikoFailedOnce = true;
          throw new Error("Test: payout failed on purpose (resume path)");
        }
        const payTx = await sepoliaWallet.sendTransaction({
          to: ens.payoutAddress,
          value: wethReceived,
          ...(await getSepoliaOverrides(60_000)),
        });
        const payRec = await payTx.wait();
        if (payRec.status !== 1) {
          throw new Error(`ETH payout to ENS address failed: ${payTx.hash}`);
        }
        progress.payoutTx = {
          tx: payTx.hash,
          href: `https://sepolia.etherscan.io/tx/${payTx.hash}`,
          to: ens.payoutAddress,
          token: "ETH",
          amount: formatUnits(wethReceived, 18),
        };
      }
    } else if (!progress.payoutTx) {
      // Fallback if ENS record ever changes to USDC
      const transferTx = await usdc.transfer(
        ens.payoutAddress,
        amountUnits,
        await getSepoliaOverrides(120_000),
      );
      const transferRec = await transferTx.wait();
      if (transferRec.status !== 1) {
        throw new Error(`USDC payout failed: ${transferTx.hash}`);
      }
      progress.payoutTx = {
        tx: transferTx.hash,
        href: `https://sepolia.etherscan.io/tx/${transferTx.hash}`,
        to: ens.payoutAddress,
        token: "USDC",
        amount: numericAmount.toFixed(2),
      };
    }
  } catch (err) {
    const failure = new Error(
      `Your limit was charged, but the payment did not finish: ${redactSecrets(err?.message || String(err))}`,
    );
    failure.pending = { spendGateTx, amountUsdc: numericAmount, purpose, room, reason, progress };
    throw failure;
  }
  const { uniswapTx = null, payoutTx, quote } = progress;

  // 5. Stamp the paid receipt on Hedera HCS
  const hcsEvent =
    purpose === "smoke_bomb"
      ? "smoke_bomb_paid"
      : purpose === "chase_escape"
        ? "chase_escape_paid"
        : "shortcut_door_paid";

  if (!progress.hcsProof) {
    try {
      progress.hcsProof = await postHcsMessage({
        app: "kiriko",
        event: hcsEvent,
        purpose,
        sessionId,
        room,
        fixerEns: ens.ensName,
        payoutTo: ens.payoutAddress,
        payoutToken: ens.tokenSymbol,
        amountUsdc: numericAmount.toFixed(2),
        spendGateTx: spendHash,
        uniswapTx: uniswapTx?.tx,
        payoutTx: payoutTx.tx,
      });
    } catch (err) {
      const failure = new Error(
        `Your limit was charged and the money moved, but the receipt did not post: ${redactSecrets(err?.message || String(err))}`,
      );
      failure.pending = { spendGateTx, amountUsdc: numericAmount, purpose, room, reason, progress };
      throw failure;
    }
  }
  const hcsProof = progress.hcsProof;

  appendSessionEvent(sessionId, {
    type: purpose === "smoke_bomb" ? "smoke_bomb_paid" : purpose === "chase_escape" ? "chase_escape_paid" : "door_charge_paid",
    purpose,
    room,
    amountUsdc: numericAmount.toFixed(2),
    spendGateTx,
    uniswapTx,
    payoutTx,
    hcsProof,
    ensPayoutAddress: ens.payoutAddress,
    ensPayoutRecord: ens.payoutRecord,
  });

  return {
    allowed: true,
    purpose,
    status: "paid",
    resumed: Boolean(resume),
    message:
      purpose === "smoke_bomb"
        ? "Smoke bomb delivered. Press G to use smoke."
        : purpose === "chase_escape"
          ? "Paid escape worked. You got away."
          : "Door paid and unlocked.",
    spendGateTx,
    uniswapTx,
    payoutTx,
    hcsProof,
    quote,
    ens,
    agentState,
  };
}

export async function fireFixerAgent({ sessionId, agentAddress, reason }) {
  const { hederaWallet } = getOperatorWallets();
  const gate = new Contract(CONFIG.spendGateAddress, SPEND_GATE_ABI, hederaWallet);
  const overrides = await getHederaOverrides(500_000);
  const tx = await gate.revoke(agentAddress, overrides);
  const rec = await tx.wait();
  if (rec.status !== 1) {
    throw new Error(`Spend-gate revoke failed: ${tx.hash}`);
  }

  const revokeTx = {
    tx: tx.hash,
    href: `https://hashscan.io/testnet/transaction/${tx.hash}`,
    agentAddress,
  };

  const hcsProof = await postHcsMessage({
    app: "kiriko",
    event: "fixer_fired_revoked",
    sessionId,
    fixerEns: CONFIG.fixerEnsName,
    agentAddress,
    revokeTx: tx.hash,
    reason: reason || "Player fired helper after overcharge",
  });

  const agentState = await getSpendGateAgentState(agentAddress);

  appendSessionEvent(sessionId, {
    type: "fixer_fired",
    revokeTx,
    hcsProof,
  });

  return {
    revoked: true,
    message: "Helper fired. Spend access turned off on-chain.",
    revokeTx,
    hcsProof,
    agentState,
  };
}

export async function getOperatorStatus() {
  const liveReady = isLiveConfigured();
  const result = {
    liveReady,
    spendGateContract: CONFIG.spendGateHederaId,
    spendGateHref: `https://hashscan.io/testnet/contract/${CONFIG.spendGateHederaId}`,
    hcsTopicId: CONFIG.hcsTopicId,
    hcsTopicHref: `https://hashscan.io/testnet/topic/${CONFIG.hcsTopicId}`,
    fixerEnsName: CONFIG.fixerEnsName,
  };

  if (!liveReady) {
    return { ...result, mode: "practice", note: "No server keys configured; practice mode active." };
  }

  try {
    const { sepoliaWallet } = getOperatorWallets();
    const operatorAddr = await sepoliaWallet.getAddress();
    const usdc = new Contract(CONFIG.usdcAddress, ERC20_ABI, sepoliaProvider);
    const [ethBal, usdcBal, hbarBal, ens] = await Promise.all([
      sepoliaProvider.getBalance(operatorAddr),
      usdc.balanceOf(operatorAddr),
      hederaProvider.getBalance(operatorAddr),
      readFixerEns(CONFIG.fixerEnsName),
    ]);
    return {
      ...result,
      mode: "live",
      operatorAddress: operatorAddr,
      balances: {
        sepoliaEth: Number(formatUnits(ethBal, 18)).toFixed(4),
        sepoliaUsdc: Number(formatUnits(usdcBal, 6)).toFixed(2),
        hederaHbar: Number(formatUnits(hbarBal, 18)).toFixed(2),
      },
      ens,
    };
  } catch (err) {
    return {
      ...result,
      mode: "degraded",
      error: redactSecrets(err?.message || String(err)),
    };
  }
}
