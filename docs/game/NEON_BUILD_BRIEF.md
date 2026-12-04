# Neon brief — build Kiriko (2D arcade), not a 3D town

You write the code in `/Users/a87/Projects/kiriko`. Do not commit, do not push, do not create AGENTS.md, do not touch `.env`, do not make videos.

## Naming (non-negotiable)
The game's name is **Kiriko** only. Use "Kiriko" on the title screen, `index.html` title, README, JUDGES.md, page chrome, comments that name the product, and docs. A heist may describe the *gameplay* ("steal the case, reach the exit") but the words "Kiriko Heist" must never be the product name, heading, or repo title.

## What to build (approved plan)
A real, fun, tight **2D arcade** game (Phaser 3 or a well-tuned canvas; Vite + TypeScript + the existing React shell for HUD / judge view). Responsive keyboard controls (WASD / arrows), guard vision cones, one shared alarm timer across two rooms, fail and retry, juicy feedback (screen shake, flashes, clear sounds optional).

**Loop:** sneak past guards, grab the case, escape before the alarm runs out. An AI fixer with a live Sepolia ENS name decides each moment, from guards, time left, remaining cap, and a live Uniswap quote, whether to **wait**, **offer a fair fee**, or **demand too much**.

**Rooms:** (1) Lobby — learn stealth; one valid paid shortcut door. (2) Laser room — tighter; the fixer overcharges, Hedera blocks, the player hits FIRE, takes the stairs, escapes. A third room only if today's live pay path is already working; do not start it before room 1's real payment works.

**Sponsor rules (must be necessary, not decoration):**
- The shortcut door pays **only** the address and token on the fixer's live Sepolia ENS records.
- **Uniswap** converts the player's (operator-funded guest) money into that token **before** the door opens. The live quote sets the fee. This is not a post-win cash-out.
- **Hedera spend-gate** approves each charge, **blocks an overspend**, honors **FIRE** (on-chain revoke), and stamps the refusal on **HCS**.

**Wow beat:** room 1's door opens with a real receipt; in room 2 the fixer overcharges, the block and HCS stamp appear, the player hits FIRE, takes the stairs, and escapes.

**CUT:** shop, extra sidekicks, coin pickers, post-win swap as the Uniswap beat, leaderboard, fancy 3D, GTA look.

## Archive Helper Town
Move the 3D town out of the main path: e.g. `archive/helper-town/` for `src/town`, `public/town` assets, and town-only docs (`docs/town/*` art/status; keep `docs/live/` and contracts). Remove "Enter the town" from the first screen. The first screen and default route should launch the 2D game (plus a quiet "For judges" receipt view). Do not delete git history; archive is enough. Leave logo B in place.

## No keys in the browser
Payments go through a small local Node backend (folder `server/` is fine) that reads `.env` on the machine, never ships keys to the client. Plan to deploy that backend to Render later; for today, `npm run dev` should start Vite **and** the backend (or document two commands clearly).

Reuse what is already live:
- Spend-gate `0.0.11720604` (Hedera testnet)
- HCS topic `0.0.11720140`
- Sepolia Uniswap (see `docs/live/job-120.json`)
- ENS: `kirikoscout.eth` / `kirikoscribe.eth` (`docs/live/ens-records.json`)
- Scripts: `scripts/live/job-120.mjs` patterns (ethers, Hedera SDK)

**Important on-chain fact:** after the 120 USDC job, **kirikoscribe.eth is already revoked** on the spend-gate; **kirikoscout.eth** is not, with cap $8.00 and spent $4.20. Prefer a **dedicated fixer agent** the operator registers on the existing spend-gate (or a careful reuse of scout). Do not silently break the documented 120 job evidence. Record any new register/tx in `docs/live/`.

Judge mode: a pre-funded guest session, **no wallet**, no key, no account. If the backend or testnet is down, the game must still be playable with a clearly labelled practice path, but Friday's checkpoint is **room 1 with a real shortcut-door payment** and a public tx link.

Suggested API (you may refine): read ENS + quote; request a door charge; FIRE / revoke; fetch proof links. The door in room 1 opens only after a successful charge.

## AI fixer
From live game state (guard / laser phase, player position, time left, remaining cap, live Uniswap quote) choose: wait, offer a fair fee, or demand a premium (room 2 should be able to exceed the remaining cap). Show a one-line plain-language reason. The spend-gate, not the AI, decides whether money moves.

## Playbook docs (required)
Follow the ETHGlobal / hackathon playbook: grandma-safe first path, `JUDGES.md` 5-minute no-wallet steps, `npm run verify` with a pass count, claims table, trust model, real vs simulated, honest limits. **AI disclosure per file** in `README.md` and `docs/ai/` (which files Codex/Neon/others touched). Do **not** add `AGENTS.md`. Keep screenshots for the new game in `docs/screenshots/` once room 1 runs. Title the README **Kiriko**. Update copy so the 2D game is the demo, not the courtyard.

## Checkpoint (Friday 6:00 PM WAT)
Room 1 is playable locally: sneak, grab the case, paid shortcut door opens after a **real** testnet payment, receipt link visible. HUD in plain words. Fail/retry works. Leave `docs/game/STATUS.md` with what is real, what is practice, and any blocker.

`npm run build` must succeed. Do not invent contributors.
