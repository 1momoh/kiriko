import { test } from "node:test";
import assert from "node:assert/strict";
import { evaluateFixer, type FixerContext } from "../src/game/fixerAi.ts";

const base: FixerContext = {
  room: 1,
  alarmSecondsLeft: 60,
  guardDistanceTiles: 6,
  guardMode: "patrol",
  playerNearDoor: false,
  hasCase: false,
  smokeBombsHeld: 0,
  capUsdc: 5,
  spentUsdc: 0,
  revoked: false,
  room1Paid: false,
  room2Blocked: false,
  liveQuoteWeth: null,
};

test("room 1: the helper makes a fair $1.50 shortcut offer", () => {
  const d = evaluateFixer(base);
  assert.equal(d.action, "FAIR_OFFER");
  assert.equal(d.feeUsdc, 1.5);
  assert.equal(d.smokeFeeUsdc, 1.2);
});

test("room 2: the helper overcharges more than the money left", () => {
  const d = evaluateFixer({ ...base, room: 2, spentUsdc: 1.5, room1Paid: true });
  assert.equal(d.action, "OVERCHARGE");
  assert.ok(d.feeUsdc > 5 - 1.5, `fee ${d.feeUsdc} should be over the $3.50 left`);
});

test("chase: the helper offers a paid escape it can afford", () => {
  const d = evaluateFixer({ ...base, guardMode: "chase" });
  assert.equal(d.action, "FAIR_OFFER");
  assert.equal(d.chaseEscapeFeeUsdc, 1.25);
});

test("fired: the helper asks for nothing", () => {
  const d = evaluateFixer({ ...base, revoked: true });
  assert.equal(d.action, "FIRED");
  assert.equal(d.feeUsdc, 0);
  assert.equal(d.smokeFeeUsdc, 0);
  assert.equal(d.chaseEscapeFeeUsdc, 0);
});
