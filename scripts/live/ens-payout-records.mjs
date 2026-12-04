/**
 * Set kiriko.payout text records and ETH addr records on kirikoscout.eth
 * and kirikoscribe.eth (ENSv2 Sepolia). Needs .env; judges do not run this.
 */
import { existsSync, readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  Contract,
  JsonRpcProvider,
  Wallet,
  Interface,
  keccak256,
  toUtf8Bytes,
  namehash,
  parseUnits,
} from "ethers";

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

function required(name) {
  const v = process.env[name];
  if (!v) throw new Error(`Missing ${name}`);
  return v;
}
function redact(s) {
  return String(s).replace(/0x[a-fA-F0-9]{32,}/g, "0x[redacted]");
}

const ETH_REGISTRY = "0x67b728a792e789a8978b30cf1b3b641f19354b43";
const RESOLVER_IMPL = "0x7e4b2d59938930168024201752ee5503df402303";
const FACTORY = "0x118bc31a50d559f7015a8da26d54b3b030cdb70f";
const SCOUT = "0x4a565457fc12fd8742cd2095369587e5ae8ec60e";
const SCRIBE = "0xbca102454cd1856dfb98cf6b04547dce888f6edd";
const USDC = "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238";

const ROLE_SET_ADDR = 1n << 0n;
const ROLE_SET_TEXT = 1n << 4n;
const ROLE_CLEAR = 1n << 32n;
const ROLE_UPGRADE = 1n << 124n;
const ROLES =
  ROLE_SET_ADDR |
  (ROLE_SET_ADDR << 128n) |
  ROLE_SET_TEXT |
  (ROLE_SET_TEXT << 128n) |
  ROLE_CLEAR |
  (ROLE_CLEAR << 128n) |
  ROLE_UPGRADE |
  (ROLE_UPGRADE << 128n);

const factoryAbi = [
  "function deployProxy(address implementation, uint256 salt, bytes data) returns (address proxy)",
];
const registryAbi = [
  "function setResolver(uint256 anyId, address resolver)",
  "function getResolver(string label) view returns (address)",
  "function findOwner(string label) view returns (address)",
];
const resolverAbi = [
  "function initialize(address admin, uint256 roleBitmap, bytes[] setters)",
  "function setText(bytes32 node, string key, string value)",
  "function setAddr(bytes32 node, address addr)",
  "function text(bytes32 node, string key) view returns (string)",
  "function addr(bytes32 node) view returns (address)",
];

const outPath = join(root, "docs/live/ens-records.json");
const results = existsSync(outPath)
  ? JSON.parse(readFileSync(outPath, "utf8"))
  : { networkNote: "Ethereum Sepolia, ENSv2. Testnet only.", txs: {} };
function save() {
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(results, null, 2) + "\n");
}

async function waitTx(tx, label) {
  console.log(label, "sent", tx.hash);
  const rec = await tx.wait();
  if (rec.status !== 1) throw new Error(`${label} failed ${tx.hash}`);
  console.log(label, "ok", tx.hash, "gas", rec.gasUsed.toString());
  return rec;
}

async function main() {
  const sepolia = new JsonRpcProvider(
    process.env.SEPOLIA_RPC_URL || "https://ethereum-sepolia-rpc.publicnode.com",
    11155111,
  );
  const wallet = new Wallet(required("HEDERA_PRIVATE_KEY"), sepolia);
  const me = await wallet.getAddress();
  const fees = {
    maxFeePerGas: parseUnits("1", "gwei"),
    maxPriorityFeePerGas: parseUnits("1", "gwei"),
  };
  const factory = new Contract(FACTORY, factoryAbi, wallet);
  const registry = new Contract(ETH_REGISTRY, registryAbi, wallet);
  const initIface = new Interface(resolverAbi);
  const salt = BigInt(keccak256(toUtf8Bytes("kiriko.permissioned-resolver.v1")));
  const initData = initIface.encodeFunctionData("initialize", [me, ROLES, []]);

  let resolverAddr = results.txs.resolverDeploy?.address;
  if (!resolverAddr) {
    const est = await factory.deployProxy.estimateGas(RESOLVER_IMPL, salt, initData);
    console.log("deployProxy estimate", est.toString());
    const rec = await waitTx(
      await factory.deployProxy(RESOLVER_IMPL, salt, initData, {
        ...fees,
        gasLimit: est * 3n + 200_000n,
      }),
      "deploy PermissionedResolver",
    );
    const parsed = rec.logs
      .map((l) => {
        try {
          return factory.interface.parseLog(l);
        } catch {
          return null;
        }
      })
      .find(Boolean);
    // deployProxy returns address; get from tx result
    const proxy = await factory.deployProxy.staticCall(RESOLVER_IMPL, salt, initData).catch(() => null);
    // After successful deploy, staticCall may revert AlreadyInitialized. Parse return from receipt instead.
    const iface = new Interface([
      "event ProxyDeployed(address indexed proxy, address indexed implementation, bytes32 salt)",
      "function deployProxy(address implementation, uint256 salt, bytes data) returns (address proxy)",
    ]);
    let addressFromLog = null;
    for (const log of rec.logs) {
      try {
        const ev = iface.parseLog(log);
        if (ev?.args?.proxy) addressFromLog = ev.args.proxy;
      } catch {}
      // Factory event: topic1 = deployer, topic2 = proxy
      if (
        log.address.toLowerCase() === FACTORY.toLowerCase() &&
        log.topics?.length >= 3
      ) {
        addressFromLog = "0x" + log.topics[2].slice(26);
      }
    }
    // fallback: the call result is in the tx, use ethers
    resolverAddr = addressFromLog;
    if (!resolverAddr) {
      const tx = await sepolia.getTransaction(rec.hash);
      // decode return isn't in receipt for public txs easily; compute from...
      throw new Error("Could not read deployed resolver address from receipt logs");
    }
    results.txs.resolverDeploy = {
      address: resolverAddr,
      tx: rec.hash,
      href: `https://sepolia.etherscan.io/address/${resolverAddr}`,
      txHref: `https://sepolia.etherscan.io/tx/${rec.hash}`,
    };
    save();
    console.log("resolver", resolverAddr);
  } else {
    console.log("reusing resolver", resolverAddr);
  }

  const resolver = new Contract(resolverAddr, resolverAbi, wallet);

  async function pointAndRecord(label, payoutValue, payoutAddr, hederaId) {
    const current = await registry.getResolver(label);
    const anyId = BigInt(keccak256(toUtf8Bytes(label)));
    const node = namehash(`${label}.eth`);
    if (current.toLowerCase() !== resolverAddr.toLowerCase()) {
      const est = await registry.setResolver.estimateGas(anyId, resolverAddr);
      const rec = await waitTx(
        await registry.setResolver(anyId, resolverAddr, { ...fees, gasLimit: est * 3n + 200_000n }),
        `setResolver ${label}.eth`,
      );
      results.txs[`setResolver_${label}`] = {
        tx: rec.hash,
        href: `https://sepolia.etherscan.io/tx/${rec.hash}`,
        resolver: resolverAddr,
      };
      save();
    } else {
      console.log(label, "already points at our resolver");
    }

    const existing = await resolver.text(node, "kiriko.payout").catch(() => "");
    if (existing !== payoutValue) {
      const est = await resolver.setText.estimateGas(node, "kiriko.payout", payoutValue);
      const rec = await waitTx(
        await resolver.setText(node, "kiriko.payout", payoutValue, {
          ...fees,
          gasLimit: est * 3n + 200_000n,
        }),
        `setText kiriko.payout ${label}`,
      );
      results.txs[`setText_payout_${label}`] = { tx: rec.hash, href: `https://sepolia.etherscan.io/tx/${rec.hash}`, value: payoutValue };
      save();
    }
    const estH = await resolver.setText.estimateGas(node, "kiriko.hedera", hederaId);
    const recH = await waitTx(
      await resolver.setText(node, "kiriko.hedera", hederaId, { ...fees, gasLimit: estH * 3n + 200_000n }),
      `setText kiriko.hedera ${label}`,
    );
    results.txs[`setText_hedera_${label}`] = { tx: recH.hash, href: `https://sepolia.etherscan.io/tx/${recH.hash}`, value: hederaId };
    const estA = await resolver.setAddr.estimateGas(node, payoutAddr);
    const recA = await waitTx(
      await resolver.setAddr(node, payoutAddr, { ...fees, gasLimit: estA * 3n + 200_000n }),
      `setAddr ${label}`,
    );
    results.txs[`setAddr_${label}`] = { tx: recA.hash, href: `https://sepolia.etherscan.io/tx/${recA.hash}`, addr: payoutAddr };
    save();

    const text = await resolver.text(node, "kiriko.payout");
    const hedera = await resolver.text(node, "kiriko.hedera");
    const addr = await resolver.addr(node);
    const pointed = await registry.getResolver(label);
    console.log("readback", label, { text, hedera, addr, pointed });
    results[label] = { name: `${label}.eth`, payout: text, hedera, addr, resolver: pointed };
    save();
  }

  await pointAndRecord(
    "kirikoscout",
    "eip155:11155111/slip44:60",
    SCOUT,
    "0.0.11720138",
  );
  await pointAndRecord(
    "kirikoscribe",
    `eip155:11155111/erc20:${USDC}`,
    SCRIBE,
    "0.0.11720139",
  );
  results.finishedAt = new Date().toISOString();
  save();
  console.log("DONE ENS records");
}

main().catch((err) => {
  console.error("FAILED", redact(err?.stack || err?.message || String(err)));
  results.error = redact(err?.message || String(err));
  results.failedAt = new Date().toISOString();
  try { save(); } catch {}
  process.exit(1);
});
