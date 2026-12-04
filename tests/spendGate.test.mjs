// Unit tests for contracts/KirikoSpendGate.sol, run in an in-memory EVM (no network, no keys).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createEVM } from "@ethereumjs/evm";
import { createAddressFromString, hexToBytes, bytesToHex } from "@ethereumjs/util";
import { Interface } from "ethers";

import solc from "solc";

// Compile the real source file, so the tests always match contracts/KirikoSpendGate.sol.
const source = readFileSync(new URL("../contracts/KirikoSpendGate.sol", import.meta.url), "utf8");
const compiled = JSON.parse(
  solc.compile(
    JSON.stringify({
      language: "Solidity",
      sources: { "KirikoSpendGate.sol": { content: source } },
      settings: { outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } } },
    }),
  ),
);
const art = compiled.contracts["KirikoSpendGate.sol"].KirikoSpendGate;
const iface = new Interface(art.abi);
const bytecode = `0x${art.evm.bytecode.object}`;

const OPERATOR = createAddressFromString("0x1000000000000000000000000000000000000001");
const STRANGER = createAddressFromString("0x2000000000000000000000000000000000000002");
const HELPER = "0x3000000000000000000000000000000000000003";
const USDC = (n) => BigInt(Math.round(n * 1e6));

async function deploy() {
  const evm = await createEVM();
  const res = await evm.runCall({ caller: OPERATOR, data: hexToBytes(bytecode), gasLimit: 5_000_000n });
  assert.equal(res.execResult.exceptionError, undefined, "deploy failed");
  const to = res.createdAddress;
  const call = async (fn, args, caller = OPERATOR) => {
    const r = await evm.runCall({ caller, to, data: hexToBytes(iface.encodeFunctionData(fn, args)), gasLimit: 1_000_000n });
    const ret = bytesToHex(r.execResult.returnValue);
    const events = (r.execResult.logs || []).map(([, topics, data]) =>
      iface.parseLog({ topics: topics.map((t) => bytesToHex(t)), data: bytesToHex(data) }),
    );
    if (r.execResult.exceptionError) {
      const err = ret !== "0x" ? iface.parseError(ret)?.name : r.execResult.exceptionError.error;
      return { reverted: true, err, events: [] };
    }
    const out = fn === "agents" || fn === "trySpend" ? iface.decodeFunctionResult(fn, ret) : null;
    return { reverted: false, out, events: events.map((e) => e.name) };
  };
  return call;
}

test("a spend under the limit is allowed and counted", async () => {
  const call = await deploy();
  await call("register", [HELPER, USDC(5)]);
  const r = await call("trySpend", [HELPER, USDC(1.5)]);
  assert.equal(r.out[0], true);
  assert.deepEqual(r.events, ["Spent"]);
  const a = await call("agents", [HELPER]);
  assert.equal(a.out.spent, USDC(1.5));
});

test("a spend over what is left is blocked and nothing is taken", async () => {
  const call = await deploy();
  await call("register", [HELPER, USDC(5)]);
  await call("trySpend", [HELPER, USDC(1.5)]);
  const r = await call("trySpend", [HELPER, USDC(6.5)]);
  assert.equal(r.out[0], false);
  assert.deepEqual(r.events, ["OverspendBlocked"]);
  const a = await call("agents", [HELPER]);
  assert.equal(a.out.spent, USDC(1.5));
});

test("after FIRE (revoke) every spend is refused", async () => {
  const call = await deploy();
  await call("register", [HELPER, USDC(5)]);
  const rv = await call("revoke", [HELPER]);
  assert.deepEqual(rv.events, ["Revoked"]);
  const r = await call("trySpend", [HELPER, USDC(0.5)]);
  assert.equal(r.out[0], false);
  assert.deepEqual(r.events, ["SpendRejectedAfterRevoke"]);
});

test("only the operator can register, spend or revoke", async () => {
  const call = await deploy();
  for (const [fn, args] of [["register", [HELPER, USDC(5)]], ["trySpend", [HELPER, 1n]], ["revoke", [HELPER]]]) {
    const r = await call(fn, args, STRANGER);
    assert.equal(r.reverted, true);
    assert.equal(r.err, "NotOperator");
  }
});

test("an unknown helper cannot spend", async () => {
  const call = await deploy();
  const r = await call("trySpend", [HELPER, 1n]);
  assert.equal(r.reverted, true);
  assert.equal(r.err, "UnknownAgent");
});
