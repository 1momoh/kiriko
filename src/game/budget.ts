export interface BudgetInput {
  capUsdc: number;
  spentUsdc: number;
  revoked: boolean;
}

export interface BudgetMeterView {
  tone: "active" | "blocked" | "fired";
  text: string;
  capUsdc: number;
  spentUsdc: number;
  leftUsdc: number;
  percent: number;
}

export interface SwapFeeEntry {
  amountInUsdc: number;
  feeTier: number;
}

export interface HelperBooks {
  earnedUsd: number;
  gasUsd: number;
  feesUsd: number;
  netUsd: number;
}

export function formatCapShort(capUsdc: number): string {
  const safe = Math.max(0, Number.isFinite(capUsdc) ? capUsdc : 0);
  const rounded = Number(safe.toFixed(2));
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
}

/**
 * Computes the on-screen spending limit meter from the server's real cap,
 * approved spends, and revoked status. Never invents numbers.
 */
export function computeBudgetMeter(state: BudgetInput, blockedFlash = false): BudgetMeterView {
  const capUsdc = Math.max(0, Number.isFinite(state.capUsdc) ? state.capUsdc : 0);
  const spentUsdc = Math.max(0, Number.isFinite(state.spentUsdc) ? state.spentUsdc : 0);

  if (state.revoked) {
    return {
      tone: "fired",
      text: "Helper fired - $0 can be spent",
      capUsdc,
      spentUsdc,
      leftUsdc: 0,
      percent: 0,
    };
  }

  const leftUsdc = Math.max(0, Number((capUsdc - spentUsdc).toFixed(6)));
  const percent = capUsdc > 0 ? Math.max(0, Math.min(100, (leftUsdc / capUsdc) * 100)) : 0;

  if (blockedFlash) {
    return {
      tone: "blocked",
      text: `Blocked: over your $${formatCapShort(capUsdc)} limit`,
      capUsdc,
      spentUsdc,
      leftUsdc,
      percent,
    };
  }

  return {
    tone: "active",
    text: `Helper budget: $${leftUsdc.toFixed(2)} left of $${capUsdc.toFixed(2)}`,
    capUsdc,
    spentUsdc,
    leftUsdc,
    percent,
  };
}

// Value ETH received at the run's own USDC-to-WETH execution rate.
export function payoutValueUsd(
  payout: { token: string; amount: string },
  swap?: { amountInUsdc: string; amountOutWeth: string } | null,
): number {
  const received = Number(payout.amount);
  if (payout.token === "USDC") return received;
  if (payout.token === "ETH" && swap && Number(swap.amountOutWeth) > 0) {
    return (received / Number(swap.amountOutWeth)) * Number(swap.amountInUsdc);
  }
  return 0;
}

export function computeHelperBooks(params: {
  payoutsUsd: number[];
  swaps: SwapFeeEntry[];
}): HelperBooks {
  const earnedUsd = params.payoutsUsd.reduce((sum, amount) => sum + amount, 0);
  const feesUsd = params.swaps.reduce(
    (sum, swap) => sum + swap.amountInUsdc * (swap.feeTier / 1_000_000),
    0,
  );
  // Kiriko pays gas in testnet tokens. The helper incurs no USD gas cost.
  return { earnedUsd, gasUsd: 0, feesUsd, netUsd: earnedUsd - feesUsd };
}

export function formatUsd(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  const sign = safe < 0 ? "-" : "";
  return `${sign}$${Math.abs(safe).toFixed(2)}`;
}

export function formatFeeUsd(amount: number): string {
  return amount > 0 && amount < 0.01 ? `$${amount.toFixed(4)}` : formatUsd(amount);
}
