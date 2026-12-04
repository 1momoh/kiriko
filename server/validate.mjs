/**
 * Checks a charge request from the browser before any testnet call is made.
 * The Hedera spend-gate still has the final say on the $5 limit; this only stops
 * nonsense input (wrong room, unknown purpose, a negative, missing or huge amount).
 */
export const CHARGE_PURPOSES = ["shortcut_door", "smoke_bomb", "chase_escape"];
export const MAX_SINGLE_CHARGE_USDC = 20;

export function validateChargeInput(body) {
  const room = Number(body?.room ?? 1);
  const amountUsdc = Number(body?.amountUsdc ?? 1.5);
  const purpose = body?.purpose ?? "shortcut_door";
  if (room !== 1 && room !== 2) return { ok: false, error: "room must be 1 or 2" };
  if (!CHARGE_PURPOSES.includes(purpose)) return { ok: false, error: "unknown purpose" };
  if (!Number.isFinite(amountUsdc) || amountUsdc <= 0) return { ok: false, error: "amountUsdc must be a positive number" };
  if (amountUsdc > MAX_SINGLE_CHARGE_USDC) return { ok: false, error: `amountUsdc must be at most ${MAX_SINGLE_CHARGE_USDC}` };
  return { ok: true, room, amountUsdc: Number(amountUsdc.toFixed(2)), purpose };
}
