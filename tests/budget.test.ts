import { test } from "node:test";
import assert from "node:assert/strict";
import { computeBudgetMeter, computeHelperBooks, formatFeeUsd, formatUsd, payoutValueUsd } from "../src/game/budget.ts";

test("budget meter starts at full $5.00 cap and drops right after each approved spend", () => {
  const start = computeBudgetMeter({ capUsdc: 5, spentUsdc: 0, revoked: false });
  assert.equal(start.tone, "active");
  assert.equal(start.text, "Helper budget: $5.00 left of $5.00");
  assert.equal(start.leftUsdc, 5);
  assert.equal(start.percent, 100);

  const afterDoor = computeBudgetMeter({ capUsdc: 5, spentUsdc: 1.5, revoked: false });
  assert.equal(afterDoor.text, "Helper budget: $3.50 left of $5.00");
  assert.equal(afterDoor.leftUsdc, 3.5);
  assert.equal(afterDoor.percent, 70);

  const afterSmoke = computeBudgetMeter({ capUsdc: 5, spentUsdc: 2.7, revoked: false });
  assert.equal(afterSmoke.text, "Helper budget: $2.30 left of $5.00");
  assert.equal(afterSmoke.leftUsdc, 2.3);
  assert.equal(Math.round(afterSmoke.percent), 46);
});

test("budget meter shows blocked warning when a charge is refused", () => {
  const blocked = computeBudgetMeter({ capUsdc: 5, spentUsdc: 1.5, revoked: false }, true);
  assert.equal(blocked.tone, "blocked");
  assert.equal(blocked.text, "Blocked: over your $5 limit");
  assert.equal(blocked.leftUsdc, 3.5);
});

test("budget meter shows fired state with $0 spendable after Fire", () => {
  const fired = computeBudgetMeter({ capUsdc: 5, spentUsdc: 1.5, revoked: true }, true);
  assert.equal(fired.tone, "fired");
  assert.equal(fired.text, "Helper fired - $0 can be spent");
  assert.equal(fired.leftUsdc, 0);
  assert.equal(fired.percent, 0);
});

test("budget meter clamps overspent or non-integer server caps safely", () => {
  const maxed = computeBudgetMeter({ capUsdc: 5, spentUsdc: 6.5, revoked: false });
  assert.equal(maxed.leftUsdc, 0);
  assert.equal(maxed.percent, 0);
  assert.equal(maxed.text, "Helper budget: $0.00 left of $5.00");

  const customBlocked = computeBudgetMeter({ capUsdc: 7.5, spentUsdc: 2, revoked: false }, true);
  assert.equal(customBlocked.text, "Blocked: over your $7.50 limit");
});

test("meter subtracts the full server amounts before formatting", () => {
  const meter = computeBudgetMeter({ capUsdc: 5.004, spentUsdc: 1.006, revoked: false });
  assert.equal(meter.text, "Helper budget: $4.00 left of $5.00");
});

test("a completed swap can incur fees before the helper receives its payout", () => {
  const swap = { amountInUsdc: "1.50", amountOutWeth: "0.001" };
  const swaps = [{ amountInUsdc: Number(swap.amountInUsdc), feeTier: 3000 }];
  const pending = computeHelperBooks({ payoutsUsd: [], swaps });
  assert.equal(pending.earnedUsd, 0);
  assert.equal(pending.gasUsd, 0);
  assert.equal(formatFeeUsd(pending.feesUsd), "$0.0045");
  assert.equal(pending.netUsd, -pending.feesUsd);

  const eth = payoutValueUsd({ token: "ETH", amount: "0.001" }, swap);
  const usdc = payoutValueUsd({ token: "USDC", amount: "1.25" });
  const books = computeHelperBooks({ payoutsUsd: [eth, usdc], swaps });
  assert.equal(books.earnedUsd, 2.75);
  assert.equal(formatUsd(books.netUsd), "$2.75");
});
