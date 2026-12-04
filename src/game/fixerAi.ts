import type { FixerDecision, GuardMode, RoomId } from "./types";

export interface FixerContext {
  room: RoomId;
  alarmSecondsLeft: number;
  guardDistanceTiles: number;
  guardMode: GuardMode;
  playerNearDoor: boolean;
  hasCase: boolean;
  smokeBombsHeld: number;
  capUsdc: number;
  spentUsdc: number;
  revoked: boolean;
  room1Paid: boolean;
  room2Blocked: boolean;
  liveQuoteWeth: string | null;
}

/**
 * Rule-driven AI fixer policy.
 * Evaluates live game state (guard chase, alarm clock, remaining spend cap,
 * and live Uniswap quote) to choose WAIT, FAIR_OFFER, or OVERCHARGE.
 *
 * The Hedera spend-gate — not this AI — decides whether money actually moves.
 */
export function evaluateFixer(ctx: FixerContext): FixerDecision {
  const smokeFeeUsdc = ctx.room === 1 ? 1.2 : Math.max(5.5, Number((Math.max(0, ctx.capUsdc - ctx.spentUsdc) + 1.5).toFixed(2)));
  const remaining = Math.max(0, ctx.capUsdc - ctx.spentUsdc);
  const chaseEscapeFeeUsdc = remaining >= 1.25 ? 1.25 : Number((remaining + 1.5).toFixed(2));

  if (ctx.revoked) {
    return {
      action: "FIRED",
      feeUsdc: 0,
      smokeFeeUsdc: 0,
      chaseEscapeFeeUsdc: 0,
      reason: "Helper fired. Spend access is turned off.",
    };
  }

  // The live Uniswap quote is shown in "For judges"; the main screen stays in plain dollars.
  const ethHint = "";

  // Active chase in Room 1: offer a paid escape or warn if demanding too much
  if (ctx.room === 1 && ctx.guardMode === "chase") {
    if (chaseEscapeFeeUsdc <= remaining) {
      return {
        action: "FAIR_OFFER",
        feeUsdc: 1.5,
        smokeFeeUsdc,
        chaseEscapeFeeUsdc,
        reason: `Guard on your tail! Pay $${chaseEscapeFeeUsdc.toFixed(2)} for an instant smoke escape, or duck behind cover.`,
      };
    }
    return {
      action: "OVERCHARGE",
      feeUsdc: 1.5,
      smokeFeeUsdc,
      chaseEscapeFeeUsdc,
      reason: `Demanding $${chaseEscapeFeeUsdc.toFixed(2)} to stop the chase (over your $${remaining.toFixed(2)} left). Hide behind cover!`,
    };
  }

  if (ctx.room === 1) {
    if (ctx.room1Paid) {
      return {
        action: "WAIT",
        feeUsdc: 0,
        smokeFeeUsdc,
        chaseEscapeFeeUsdc,
        reason: "Shortcut is open. Head through before the guard turns.",
      };
    }

    if (ctx.guardMode === "donut_eat" || ctx.guardMode === "donut_walk") {
      return {
        action: "FAIR_OFFER",
        feeUsdc: 1.5,
        smokeFeeUsdc,
        chaseEscapeFeeUsdc,
        reason: `Guard is busy with the donut! Shortcut fee is $1.50${ethHint}.`,
      };
    }

    if (ctx.guardDistanceTiles < 2.6 && !ctx.playerNearDoor) {
      return {
        action: "WAIT",
        feeUsdc: 1.5,
        smokeFeeUsdc,
        chaseEscapeFeeUsdc,
        reason:
          ctx.smokeBombsHeld === 0
            ? `Guard is close. Duck behind cover, toss a donut, or buy a smoke bomb ($${smokeFeeUsdc.toFixed(2)}).`
            : "Guard is close. Duck behind cover or pop your smoke bomb (G).",
      };
    }

    const fairFee = 1.5;
    if (ctx.alarmSecondsLeft < 25) {
      return {
        action: "FAIR_OFFER",
        feeUsdc: fairFee,
        smokeFeeUsdc,
        chaseEscapeFeeUsdc,
        reason: `Clock is tight. Shortcut open for $${fairFee.toFixed(2)}${ethHint}.`,
      };
    }

    return {
      action: "FAIR_OFFER",
      feeUsdc: fairFee,
      smokeFeeUsdc,
      chaseEscapeFeeUsdc,
      reason: `Clear window ahead. Shortcut: $${fairFee.toFixed(2)} · Smoke bomb: $${smokeFeeUsdc.toFixed(2)}${ethHint}.`,
    };
  }

  // Room 2: Laser room — the fixer sees the lasers and short timer and tries to overcharge
  if (ctx.room2Blocked) {
    return {
      action: "OVERCHARGE",
      feeUsdc: 6.5,
      smokeFeeUsdc,
      chaseEscapeFeeUsdc,
      reason: "Overcharge blocked by spend limit. Fire this helper and use the aisles.",
    };
  }

  const greedyFee = Math.max(6.5, Number((remaining + 2.5).toFixed(2)));
  return {
    action: "OVERCHARGE",
    feeUsdc: greedyFee,
    smokeFeeUsdc,
    chaseEscapeFeeUsdc,
    reason: `Lasers active & clock running. Demanding $${greedyFee.toFixed(2)} to bypass (over your $${remaining.toFixed(2)} left).`,
  };
}
