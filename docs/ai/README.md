# AI Usage, Specs & Prompts

This directory holds Kiriko's product specifications, prompt records, and per-file AI-usage disclosure in accordance with ETHGlobal's AI transparency guidelines. Commit messages intentionally omit AI attribution and `Co-authored-by` trailers.

## Index

| Document | Purpose |
| --- | --- |
| [phase-1-spec.md](phase-1-spec.md) | Product summary, target chains, prize tracks, and initial scaffold boundaries |
| [phase-1-scaffold-prompt.md](phase-1-scaffold-prompt.md) | Condensed copy of the initial scaffold instructions (no secrets) |
| [dashboard-and-playbook-pass.md](dashboard-and-playbook-pass.md) | Notes on the dashboard clarity pass and hackathon playbook documentation pass |
| [ui-pass-2026-12-04.md](ui-pass-2026-12-04.md) | Cream look, action pills, patrol loops, pause, music, live test runs (Grok Bot) |
| [../audits/](../audits/) | Codex, Gemini and DeepSeek audits with scores (review only) |

## Per-file disclosure: the Kiriko game (current)

| Files | AI assistant / tool | Role |
| --- | --- | --- |
| `docs/game/ART-DIRECTION.md`, `public/game/*.png` | Codex | 2D art direction (raccoon in trench coat, sketchy ink style), tile layouts, palette, 1×/2× sprites, Kiriko title PNG |
| `server/chain.mjs`, `server/index.mjs`, `scripts/dev.mjs` | Gemini 4 Neon | Local testnet payment backend (Hedera Spend-Gate, HCS, Sepolia ENS, Uniswap v3 for doors, smoke bombs, chase escapes) |
| `src/game/engine.ts`, `src/game/fixerAi.ts`, `src/game/api.ts`, `src/game/sound.ts`, `src/game/types.ts` | Gemini 4 Neon | 2D canvas arcade engine (chase/cover, donuts, smoke bombs, lasers, vision cones, AI fixer policy, Web Audio) |
| `src/App.tsx`, `src/styles.css`, `src/components/JudgeDrawer.tsx`, `index.html` | Gemini 4 Neon | Game-first React shell, plain-English HUD, fixed FIRE control, For judges drawer |
| `docs/game/STATUS.md`, `JUDGES.md`, `README.md`, `scripts/verify.mjs`, `docs/ai/game-pivot-and-backend-pass.md` | Gemini 4 Neon | Playbook documentation, status report, automated verification checks |
| `contracts/KirikoSpendGate.sol`, `contracts/KirikoJob.sol`, `scripts/live/job-120.mjs`, `scripts/live/ens-payout-records.mjs`, `docs/brand/` | Earlier project passes (documented in `docs/ai/`) | Solidity contracts, 120 USDC live job scripts, Logo B brand assets |
| `src/game/engine.ts` (guard patrol loops, sprint, click-to-throw, red cones, goal line, pause), `src/game/sound.ts` (`HeistMusic`), `src/App.tsx`, `src/components/ActionPill.tsx`, `src/styles.css`, `index.html`, `server/chain.mjs` (room 2 blocked message), `server/validate.mjs`, `tests/*` | Grok Bot (AI assistant) | Gameplay and UI pass on 4 Dec: cream look, action pills, Busted/win/Paused cards, music, live testnet test runs. Notes in `docs/ai/ui-pass-2026-12-04.md` |
| `docs/audits/*` | Codex, Gemini, DeepSeek | Review only. Scores and reasons from each auditor, kept as written |

## Per-file disclosure: earlier dashboard phase (before the game pivot; most of these files are now archived or replaced)

| Path | Pass | Notes |
| --- | --- | --- |
| `.gitignore`, `.env.example` | Initial scaffold + playbook pass | Placeholder env names and safe public defaults only; no secrets |
| `README.md`, `FEEDBACK.md` | Initial scaffold + playbook pass | Solo builder voice; updated with judge quickstart, claims table, live testnet links, and honest limits |
| `JUDGES.md`, `docs/RULES-NOTES.md`, `LICENSE` | Playbook pass | Judge guide (replacing `AGENTS.md`/`CLAUDE.md`), ETHGlobal rules notes, and MIT licence |
| `scripts/verify.mjs`, `.github/workflows/ci.yml` | Playbook pass | Zero-wallet verification script and GitHub Actions CI workflow |
| `docs/architecture.md`, `docs/design-direction.md` | Initial scaffold | Retired architecture diagram and design spec for the original dashboard |
| `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `public/favicon.svg`, `src/*` | Initial scaffold + dashboard pass | Vite + React + TypeScript + plain CSS dashboard with demo job data, plain-English story line, 4-step progress strip, prominent profit/margin figures, and read-only testnet links |
