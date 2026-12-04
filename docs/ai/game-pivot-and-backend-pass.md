# AI Disclosure — 2D Kiriko Game Pivot & Live Payment Backend

## Tools used
- **Codex:** Art direction (`docs/game/ART-DIRECTION.md`) and 1×/2× transparent PNG sprites under `public/game/` (`player*.png`, `fixer*.png`, `guard*.png`, `case*.png`, `door-*.png`, `stairs*.png`, `title*.png`).
- **Gemini 4 Neon:** Archiving Helper Town, building the Node payment backend, implementing the 2D arcade engine and React HUD/judge view, running live testnet verification, and updating playbook documentation.

## Files created or modified by Gemini 4 Neon
- `archive/helper-town/` — Moved `src/town`, `public/town`, and `docs/town` out of the active app path.
- `server/chain.mjs`, `server/index.mjs` — Local Node backend reading `.env` on the server (no keys in browser), calling Hedera Spend-Gate `0.0.11720604`, Hedera HCS `0.0.11720140`, Sepolia ENSv2 resolver `0x394D97E21E5aFb3f43cbA7b9C7DEa0a45919b00C`, and Sepolia Uniswap v3 `QuoterV2` + `SwapRouter02`.
- `scripts/dev.mjs`, `vite.config.ts`, `package.json` — Combined `npm run dev` launcher and `/api` proxy.
- `src/game/types.ts`, `src/game/api.ts`, `src/game/fixerAi.ts`, `src/game/sound.ts`, `src/game/engine.ts` — 2D canvas arcade engine matching `docs/game/ART-DIRECTION.md` (14×10 tile rooms, guard vision cones, lasers, shared alarm clock, hit flashes, door slam, case lift, AI fixer policy).
- `src/App.tsx`, `src/styles.css`, `src/components/JudgeDrawer.tsx`, `src/vite-env.d.ts`, `index.html` — Game-first React shell, solid-Ink HUD, fixed Alarm Red `FIRE` button, and For judges drawer.
- `docs/live/game-sessions.json` — Recorded live testnet session `kiriko-07cdde59` (register, Room 1 paid shortcut, Room 2 overspend block, FIRE revoke, HCS sequences 5–7).
- `docs/game/STATUS.md`, `JUDGES.md`, `README.md`, `scripts/verify.mjs` — Updated playbook docs and automated verification checks.
