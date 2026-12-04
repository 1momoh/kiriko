import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import solc from "solc";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const sources = {
  "KirikoSpendGate.sol": {
    content: readFileSync(join(root, "contracts/KirikoSpendGate.sol"), "utf8"),
  },
  "KirikoJob.sol": {
    content: readFileSync(join(root, "contracts/KirikoJob.sol"), "utf8"),
  },
};

const input = {
  language: "Solidity",
  sources,
  settings: {
    optimizer: { enabled: true, runs: 200 },
    evmVersion: "paris",
    outputSelection: {
      "*": {
        "*": ["abi", "evm.bytecode.object"],
      },
    },
  },
};

const out = JSON.parse(solc.compile(JSON.stringify(input)));
if (out.errors?.some((e) => e.severity === "error")) {
  for (const e of out.errors) console.error(e.formattedMessage || e.message);
  process.exit(1);
}
for (const e of out.errors || []) {
  console.warn(e.formattedMessage || e.message);
}

const dir = join(root, "contracts/out");
mkdirSync(dir, { recursive: true });
for (const file of Object.keys(sources)) {
  const name = file.replace(".sol", "");
  const art = out.contracts[file][name];
  if (!art?.evm?.bytecode?.object) {
    console.error("Missing bytecode for", name);
    process.exit(1);
  }
  writeFileSync(
    join(dir, `${name}.json`),
    JSON.stringify({ abi: art.abi, bytecode: "0x" + art.evm.bytecode.object }, null, 2),
  );
  console.log("compiled", name, "bytecode", art.evm.bytecode.object.length / 2, "bytes");
}
