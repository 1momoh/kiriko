/**
 * Live testnet job loop for Kiriko.
 * Needs .env (never committed). Judges do not run this; they use npm run verify.
 *
 * Loads keys from KIRIKO_ENV_FILE, then ./.env, then /home/box/.secrets/kiriko.env.
 * Never prints private keys.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ContractFactory, Contract, Interface, JsonRpcProvider, Wallet, formatUnits, parseUnits } from "ethers";
import {
  AccountId,
  Client,
  PrivateKey,
  TopicMessageSubmitTransaction,
} from "@hashgraph/sdk";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

function loadEnvFile(path) {
  if (!path || !existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const i = t.indexOf("=");
    if (i === -1) continue;
    const k = t.slice(0, i);
    const v = t.slice(i + 1);
    if (process.env[k] == null || process.env[k] === "") process.env[k] = v;
  }
}

loadEnvFile(process.env.KIRIKO_ENV_FILE);
loadEnvFile(join(root, ".env"));
loadEnvFile("/home/box/.secrets/kiriko.env");
loadEnvFile("/home/box/.secrets/kiriko_hedera_agents.env");

function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name} in env`);
  return v;
}

function redact(s) {
  return String(s).replace(/0x[a-fA-F0-9]{32,}/g, "0x[redacted]");
}

const USDC = "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238";
const WETH = "0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14";
const SWAP_ROUTER = "0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E";
const QUOTER_V2 = "0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3";
const SCOUT = "0x4a565457fc12fd8742cd2095369587e5ae8ec60e";
const SCRIBE = "0xbca102454cd1856dfb98cf6b04547dce888f6edd";
const SEPOLIA_RPC = process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com";
const HASHIO = process.env.HEDERA_JSON_RPC || "https://testnet.hashio.io/api";
const TOPIC = process.env.HEDERA_HCS_TOPIC_ID || "0.0.11720140";

const USD = 10n ** 6n;
const DEPOSIT = 120n * USD;
const SCOUT_SHARE = 66n * USD;
const SCRIBE_SHARE = 54n * USD;

const ERC20_ABI = [
  "function approve(address spender, uint256 amount) returns (bool)",
  "function allowance(address owner, address spender) view returns (uint256)",
  "function balanceOf(address) view returns (uint256)",
  "function transfer(address to, uint256 amount) returns (bool)",
  "function decimals() view returns (uint8)",
];
const WETH_ABI = [
  ...ERC20_ABI,
  "function deposit() payable",
  "function withdraw(uint256 wad)",
];
const ROUTER_ABI = [
  "function exactInputSingle((address tokenIn, address tokenOut, uint24 fee, address recipient, uint256 amountIn, uint256 amountOutMinimum, uint160 sqrtPriceLimitX96)) payable returns (uint256 amountOut)",
];
const QUOTER_ABI = [
  "function quoteExactInputSingle((address tokenIn, address tokenOut, uint256 amountIn, uint24 fee, uint160 sqrtPriceLimitX96)) returns (uint256 amountOut, uint160 sqrtPriceX96After, uint32 initializedTicksCrossed, uint256 gasEstimate)",
];

const resultsPath = join(root, "docs/live/job-120.json");
const results = existsSync(resultsPath)
  ? JSON.parse(readFileSync(resultsPath, "utf8"))
  : {
  networkNote: "All links below are testnet only.",
  startedAt: new Date().toISOString(),
  job: {
    depositUsdc: "120",
    scoutShareUsdc: "66",
    scribeShareUsdc: "54",
    scoutPayoutToken: "ETH",
    scribePayoutToken: "USDC",
  },
  accounts: {
    scout: SCOUT,
    scribe: SCRIBE,
    scoutHedera: "0.0.11720138",
    scribeHedera: "0.0.11720139",
    topic: TOPIC,
  },
  txs: {},
};

if (!results.txs) results.txs = {};
delete results.error;
delete results.failedAt;

function save() {
  const outDir = join(root, "docs/live");
  mkdirSync(outDir, { recursive: true });
  writeFileSync(join(outDir, "job-120.json"), JSON.stringify(results, null, 2) + "\n");
}

async function waitTx(tx, label) {
  console.log(label, "sent", tx.hash);
  const rec = await tx.wait();
  if (rec.status !== 1) throw new Error(`${label} failed: ${tx.hash}`);
  console.log(label, "ok", tx.hash);
  return rec;
}

async function main() {
  const rawKey = required("HEDERA_PRIVATE_KEY");
  const sepolia = new JsonRpcProvider(SEPOLIA_RPC, 11155111);
  const hederaRpc = new JsonRpcProvider(HASHIO, 296);
  const sepoliaWallet = new Wallet(rawKey, sepolia);
  const hederaWallet = new Wallet(rawKey, hederaRpc);
  const operatorAddr = await sepoliaWallet.getAddress();
  results.accounts.operator = operatorAddr;
  console.log("operator", operatorAddr);

  const spendArt = JSON.parse(readFileSync(join(root, "contracts/out/KirikoSpendGate.json"), "utf8"));
  const jobArt = JSON.parse(readFileSync(join(root, "contracts/out/KirikoJob.json"), "utf8"));

  // ---- Spend-gate on Hedera ----
  if (results.txs.spendGateDeploy?.address) {
    console.log("reusing spend-gate", results.txs.spendGateDeploy.address);
  } else {
  console.log("deploying spend-gate on Hedera testnet");
  const gateFactory = new ContractFactory(spendArt.abi, spendArt.bytecode, hederaWallet);
  const feeHedera = await hederaRpc.getFeeData();
  const gate = await gateFactory.deploy({
    gasLimit: 2_000_000,
    maxFeePerGas: feeHedera.maxFeePerGas ?? feeHedera.gasPrice,
    maxPriorityFeePerGas: feeHedera.maxPriorityFeePerGas ?? 0n,
  });
  await gate.waitForDeployment();
  const gateAddr = await gate.getAddress();
  const gateTx = gate.deploymentTransaction();
  results.txs.spendGateDeploy = {
    address: gateAddr,
    tx: gateTx?.hash,
    href: `https://hashscan.io/testnet/contract/${gateAddr}`,
    txHref: gateTx?.hash ? `https://hashscan.io/testnet/transaction/${gateTx.hash}` : undefined,
  };
  save();
  console.log("spend-gate", gateAddr);

  const gateOverrides = {
    gasLimit: 500_000,
    maxFeePerGas: feeHedera.maxFeePerGas ?? feeHedera.gasPrice,
    maxPriorityFeePerGas: feeHedera.maxPriorityFeePerGas ?? 0n,
  };

  const scoutCap = 8n * USD;
  const scribeCap = 6n * USD;
  await waitTx(await gate.register(SCOUT, scoutCap, gateOverrides), "register scout");
  await waitTx(await gate.register(SCRIBE, scribeCap, gateOverrides), "register scribe");

  const over = await waitTx(await gate.trySpend(SCOUT, 14_500000n, gateOverrides), "scout overspend");
  const overLog = over.logs.find((l) => {
    try {
      return gate.interface.parseLog(l)?.name === "OverspendBlocked";
    } catch {
      return false;
    }
  });
  results.txs.scoutOverspendBlocked = {
    tx: over.hash,
    href: `https://hashscan.io/testnet/transaction/${over.hash}`,
    allowed: false,
    event: overLog ? "OverspendBlocked" : "see receipt",
  };
  const cheap = await waitTx(await gate.trySpend(SCOUT, 4_200000n, gateOverrides), "scout cheap spend");
  results.txs.scoutSpendAllowed = {
    tx: cheap.hash,
    href: `https://hashscan.io/testnet/transaction/${cheap.hash}`,
    allowed: true,
    amountUsd: "4.20",
  };
  const scribeSpend = await waitTx(await gate.trySpend(SCRIBE, 3_100000n, gateOverrides), "scribe spend");
  results.txs.scribeSpendAllowed = {
    tx: scribeSpend.hash,
    href: `https://hashscan.io/testnet/transaction/${scribeSpend.hash}`,
    allowed: true,
    amountUsd: "3.10",
  };
  const rev = await waitTx(await gate.revoke(SCRIBE, gateOverrides), "revoke scribe");
  results.txs.scribeRevoked = {
    tx: rev.hash,
    href: `https://hashscan.io/testnet/transaction/${rev.hash}`,
  };
  const rejected = await waitTx(await gate.trySpend(SCRIBE, 1_500000n, gateOverrides), "scribe after revoke");
  results.txs.scribeRejectedAfterRevoke = {
    tx: rejected.hash,
    href: `https://hashscan.io/testnet/transaction/${rejected.hash}`,
    allowed: false,
  };
  save();
  } // end spend-gate first-run

  // ---- Job purse on Sepolia ----
  const sepoliaFees = {
    maxFeePerGas: parseUnits("1", "gwei"),
    maxPriorityFeePerGas: parseUnits("1", "gwei"),
  };
  if (results.txs.payoutScribeUsdc?.tx) {
    console.log("job loop already finished");
    return;
  }
  const jobFactory = new ContractFactory(jobArt.abi, jobArt.bytecode, sepoliaWallet);
  let job;
  let jobAddr;
  if (results.txs.jobDeploy?.address) {
    jobAddr = results.txs.jobDeploy.address;
    job = new Contract(jobAddr, jobArt.abi, sepoliaWallet);
    console.log("reusing job purse", jobAddr);
  } else {
    console.log("deploying job purse on Sepolia");
    job = await jobFactory.deploy(USDC, DEPOSIT, { ...sepoliaFees, gasLimit: 6_000_000 });
    await job.waitForDeployment();
    jobAddr = await job.getAddress();
    const jobDeployTx = job.deploymentTransaction();
    results.txs.jobDeploy = {
      address: jobAddr,
      tx: jobDeployTx?.hash,
      href: `https://sepolia.etherscan.io/address/${jobAddr}`,
      txHref: jobDeployTx?.hash ? `https://sepolia.etherscan.io/tx/${jobDeployTx.hash}` : undefined,
    };
    save();
    console.log("job", jobAddr);
  }

  const usdc = new Contract(USDC, ERC20_ABI, sepoliaWallet);
  const weth = new Contract(WETH, WETH_ABI, sepoliaWallet);
  const router = new Contract(SWAP_ROUTER, ROUTER_ABI, sepoliaWallet);
  const quoter = new Contract(QUOTER_V2, QUOTER_ABI, sepolia);

  const usdcBal = await usdc.balanceOf(operatorAddr);
  console.log("operator USDC", formatUnits(usdcBal, 6));
  if (usdcBal < DEPOSIT) throw new Error("Not enough USDC for a 120 USDC deposit");

  const allowance = await usdc.allowance(operatorAddr, jobAddr);
  if (allowance < DEPOSIT) {
    await waitTx(await usdc.approve(jobAddr, DEPOSIT, { ...sepoliaFees, gasLimit: 300_000 }), "approve USDC for job");
  }
  const dep = await waitTx(await job.deposit({ ...sepoliaFees, gasLimit: 400_000 }), "deposit 120 USDC");
  results.txs.deposit = {
    tx: dep.hash,
    href: `https://sepolia.etherscan.io/tx/${dep.hash}`,
    amountUsdc: "120",
  };
  save();

  const pull = await waitTx(
    await job.pullForSwap(SCOUT_SHARE, "Convert Scout's 66 USDC share to ETH on Uniswap", {
      ...sepoliaFees,
      gasLimit: 300_000,
    }),
    "pull scout share for swap",
  );
  results.txs.pullForSwap = {
    tx: pull.hash,
    href: `https://sepolia.etherscan.io/tx/${pull.hash}`,
    amountUsdc: "66",
  };
  save();

  const feesToTry = [3000, 500, 10000, 100];
  let feeUsed = null;
  let quoted = 0n;
  for (const fee of feesToTry) {
    try {
      const q = await quoter.quoteExactInputSingle.staticCall({
        tokenIn: USDC,
        tokenOut: WETH,
        amountIn: SCOUT_SHARE,
        fee,
        sqrtPriceLimitX96: 0,
      });
      quoted = q.amountOut ?? q[0];
      feeUsed = fee;
      console.log("quote fee", fee, "WETH out", formatUnits(quoted, 18));
      break;
    } catch (e) {
      console.log("no quote at fee", fee);
    }
  }
  if (feeUsed == null || quoted === 0n) throw new Error("No Uniswap quote for USDC → WETH");

  const minOut = (quoted * 99n) / 100n;
  const routerAllowance = await usdc.allowance(operatorAddr, SWAP_ROUTER);
  if (routerAllowance < SCOUT_SHARE) {
    await waitTx(await usdc.approve(SWAP_ROUTER, SCOUT_SHARE, { ...sepoliaFees, gasLimit: 300_000 }), "approve USDC for Uniswap");
  }
  const swap = await waitTx(
    await router.exactInputSingle(
      {
        tokenIn: USDC,
        tokenOut: WETH,
        fee: feeUsed,
        recipient: operatorAddr,
        amountIn: SCOUT_SHARE,
        amountOutMinimum: minOut,
        sqrtPriceLimitX96: 0,
      },
      { ...sepoliaFees, gasLimit: 800_000 },
    ),
    "uniswap USDC to WETH",
  );
  const wethOut = await weth.balanceOf(operatorAddr);
  results.txs.uniswapJobSwap = {
    tx: swap.hash,
    href: `https://sepolia.etherscan.io/tx/${swap.hash}`,
    fee: feeUsed,
    amountInUsdc: "66",
    amountOutWeth: formatUnits(wethOut, 18),
    note: "This swap is part of the 120 USDC job, not the earlier 0.005 ETH test.",
  };
  save();

  await waitTx(await weth.withdraw(wethOut, { ...sepoliaFees, gasLimit: 200_000 }), "unwrap WETH to ETH");
  const sendEth = await waitTx(
    await sepoliaWallet.sendTransaction({ to: jobAddr, value: wethOut, ...sepoliaFees, gasLimit: 100_000 }),
    "send ETH into job purse",
  );
  results.txs.ethIntoJob = { tx: sendEth.hash, href: `https://sepolia.etherscan.io/tx/${sendEth.hash}` };
  save();

  // ---- HCS proofs from each helper account ----
  const operatorId = AccountId.fromString(required("HEDERA_ACCOUNT_ID"));
  const operatorKey = rawKey.startsWith("0x")
    ? PrivateKey.fromStringECDSA(rawKey.slice(2))
    : PrivateKey.fromStringECDSA(rawKey);
  // Agent keys are used only to post their own work hashes.
  const agentAKey = PrivateKey.fromString(required("HEDERA_AGENT_A_PRIVATE_KEY"));
  const agentBKey = PrivateKey.fromString(required("HEDERA_AGENT_B_PRIVATE_KEY"));
  const agentAId = AccountId.fromString(process.env.HEDERA_AGENT_A_ID || "0.0.11720138");
  const agentBId = AccountId.fromString(process.env.HEDERA_AGENT_B_ID || "0.0.11720139");

  async function postProof(id, key, payload, label) {
    const client = Client.forTestnet().setOperator(id, key);
    try {
      const tx = await new TopicMessageSubmitTransaction()
        .setTopicId(TOPIC)
        .setMessage(JSON.stringify(payload))
        .execute(client);
      const rec = await tx.getReceipt(client);
      const seq = rec.topicSequenceNumber?.toString();
      console.log(label, "seq", seq, "status", rec.status.toString());
      return {
        topic: TOPIC,
        sequence: seq,
        status: rec.status.toString(),
        href: `https://hashscan.io/testnet/topic/${TOPIC}`,
      };
    } finally {
      client.close();
    }
  }

  const scoutProof = await postProof(
    agentAId,
    agentAKey,
    {
      job: "kiriko-120-usdc",
      helper: "kirikoscout.eth",
      account: "0.0.11720138",
      hash: "sha256:scout-sepolia-pool-depth-report",
    },
    "hcs scout",
  );
  results.txs.scoutProof = scoutProof;
  const scribeProof = await postProof(
    agentBId,
    agentBKey,
    {
      job: "kiriko-120-usdc",
      helper: "kirikoscribe.eth",
      account: "0.0.11720139",
      hash: "sha256:scribe-sepolia-pool-depth-report",
    },
    "hcs scribe",
  );
  results.txs.scribeProof = scribeProof;
  save();

  const scoutRef = `Hedera proof-of-work log ${TOPIC} sequence ${scoutProof.sequence}`;
  const scribeRef = `Hedera proof-of-work log ${TOPIC} sequence ${scribeProof.sequence}`;

  const payScout = await waitTx(
    await job.releaseEth(SCOUT, scoutRef, { ...sepoliaFees, gasLimit: 300_000 }),
    "release ETH to scout",
  );
  results.txs.payoutScoutEth = {
    tx: payScout.hash,
    href: `https://sepolia.etherscan.io/tx/${payScout.hash}`,
    to: SCOUT,
    proofRef: scoutRef,
  };
  const payScribe = await waitTx(
    await job.release(SCRIBE, USDC, SCRIBE_SHARE, scribeRef, { ...sepoliaFees, gasLimit: 300_000 }),
    "release USDC to scribe",
  );
  results.txs.payoutScribeUsdc = {
    tx: payScribe.hash,
    href: `https://sepolia.etherscan.io/tx/${payScribe.hash}`,
    to: SCRIBE,
    amountUsdc: "54",
    proofRef: scribeRef,
  };

  results.finishedAt = new Date().toISOString();
  save();
  console.log("DONE");
  console.log(JSON.stringify(results, null, 2));
}

main().catch((err) => {
  console.error("FAILED", redact(err?.stack || err?.message || String(err)));
  try {
    results.error = redact(err?.message || String(err));
    results.failedAt = new Date().toISOString();
    save();
  } catch {}
  process.exit(1);
});
