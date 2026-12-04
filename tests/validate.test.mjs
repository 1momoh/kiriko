import { test } from "node:test";
import assert from "node:assert/strict";
import { validateChargeInput } from "../server/validate.mjs";

test("a normal shortcut charge passes", () => {
  assert.deepEqual(validateChargeInput({ room: 1, amountUsdc: 1.5, purpose: "shortcut_door" }), {
    ok: true,
    room: 1,
    amountUsdc: 1.5,
    purpose: "shortcut_door",
  });
});

test("bad input is refused before any testnet call", () => {
  assert.equal(validateChargeInput({ room: 3 }).ok, false);
  assert.equal(validateChargeInput({ purpose: "steal_everything" }).ok, false);
  assert.equal(validateChargeInput({ amountUsdc: -1 }).ok, false);
  assert.equal(validateChargeInput({ amountUsdc: "abc" }).ok, false);
  assert.equal(validateChargeInput({ amountUsdc: 1000 }).ok, false);
});

test("the room 2 overcharge still reaches the spend-gate, so it can refuse it on-chain", () => {
  assert.equal(validateChargeInput({ room: 2, amountUsdc: 6.5, purpose: "shortcut_door" }).ok, true);
});
