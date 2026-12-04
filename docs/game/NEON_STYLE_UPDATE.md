# Neon follow-up — apply the player's Kiriko design picks (do not start over)

The product name is still **Kiriko** only. Never brand it "Kiriko Heist". Do not commit, do not push, do not create AGENTS.md, do not touch `.env`.

Keep the 2D canvas game, the `server/` payment backend, the archived Helper Town, and the live testnet path you already proved. Do **not** rewrite from scratch. Do **not** copy any Google Pillowfort code if it appears; gameplay and chain code stay ours. Codex is redrawing sprites as a **clumsy raccoon in an oversized trench coat and mask**, in a **hand-drawn sketchy ink** style (not clean vector). When new PNGs land in `public/game/` (including `donut.png`, `smoke-bomb.png`, `cover.png`, and raccoon `player*.png`), load them.

## Gameplay you must add

1. **Chase, not instant restart.** If a guard spots the player, start a short chase window (about 3–5 seconds, shown clearly). The player can **duck behind cover** (new cover props) and break line of sight to shake the guard. Only fail and retry if the chase runs out without a successful hide, or if the guard reaches the player while still alert. Plain HUD: "A guard is chasing you. Hide!" then "You got away." or "They caught you. Try again."

2. **Paid escape mid-chase.** While chased, the AI fixer may offer a paid way out (same ENS / Uniswap / Hedera charge path as the shortcut door). If the spend-gate allows it, the chase ends (or a door/smoke escape resolves). If the fixer demands too much, show the block and HCS stamp; the player can still hide, take stairs, or hit FIRE.

3. **Donuts.** Place donut pickups in the lobby. Picking one up, then dropping/tossing it (a clearly labelled key, e.g. **F** or the on-screen button "Toss a donut") distracts a patrolling guard, who walks to the donut and pauses. Grandma-plain feedback: "The guard stopped for a donut."

4. **Smoke bomb from the fixer.** The fixer can sell a smoke bomb as a **paid moment** through the same backend path (ENS payout address/token, Uniswap convert-before-deliver, Hedera cap, receipts). After a successful buy, the player can use it (e.g. **G** or "Use smoke") to break a chase or briefly block a vision cone. If the charge is blocked, show the stamp; no bomb.

Keep two rooms on one timer, FIRE, fail/retry, juicy feedback, no-wallet judge mode, and no keys in the browser. Room 1's real shortcut-door payment stays the Friday 6 PM checkpoint. Update `docs/game/ART-DIRECTION.md` only if Codex has not already recorded these beats; update HUD copy, `docs/game/STATUS.md`, README, and JUDGES.md so they describe the raccoon, chase/cover, donuts, and smoke bomb, and so leftover "Enter the town" / 3D courtyard copy is gone. First-screen primary action should start the 2D game ("Play Kiriko").

If a new live charge is needed for the smoke bomb, record it in `docs/live/game-sessions.json`. If the current fixer is already revoked, open a fresh session rather than breaking the existing receipt log.
