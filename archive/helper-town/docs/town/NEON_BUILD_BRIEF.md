# Neon brief — build the Kiriko 3D town (checkpoint)

You are Gemini 4 Neon. You write the code in `/Users/a87/Projects/kiriko`. Codex owns art direction; follow `docs/town/ART-DIRECTION.md` if it exists, otherwise follow the fallback look in this brief. Do not commit, do not push, do not create AGENTS.md, do not add AI trailers or videos, do not touch `.env`, and do not change the official logo B wordmark.

## Goal (Friday 6 PM WAT checkpoint)
A walkable, realistic 3D plaza in the existing Vite + React app, with **one helper (Ada) doing the full paid loop**, plus a non-3D judge/fallback view that shows every transaction link. Fun, sunny, and understandable to an 89-year-old.

## Fallback look if ART-DIRECTION.md is missing
Warm Lagos-inspired courtyard, late morning. Hard warm sun, ACES tone mapping, Poly Haven HDRI sky, subtle bloom + SSAO. No voxels, no blocky style, no low-poly toys. Tight 20×20 m plaza, buildings as a collar. Grandma prompts: “Walk to Ada. Press E to give her a job.”

## Stack
- Keep Vite + React 19.
- Add `three`, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`.
- Use `GLTFLoader` / `useGLTF` with the **Meshopt decoder** (the character GLBs use EXT_meshopt_compression + webp).
- Use three.js `FBXLoader` for official Rocketbox animations.
- Third-person camera behind the player; WASD / arrow keys to walk; pointer-lock or RMB-drag to look. Press E to interact when in range.
- `THREE.Timer` (not Clock). `renderer.setAnimationLoop` via R3F. ACESFilmicToneMapping. Shadows on. Cap pixel ratio at 2.

## Assets already staged (or being staged) under `public/town/`
Characters (Microsoft Rocketbox, MIT), web GLBs:
- `public/town/characters/ada.glb` ← female-adult-08
- `public/town/characters/tunde.glb` ← male-adult-07
- `public/town/characters/player.glb` ← male-adult-03
Animations (official Rocketbox FBX, MIT):
- `public/town/animations/f_walk_neutral.max.fbx`
- `public/town/animations/m_walk_neutral.max.fbx`
- `public/town/animations/f_idle_breathe_01.max.fbx`
- `public/town/animations/m_idle_breathe_01.max.fbx`
- `public/town/animations/f_gestic_talk_neutral_01.max.fbx`
- `public/town/animations/m_gestic_talk_neutral_01.max.fbx` (if present)
Environment:
- `public/town/env/syferfontein_18d_clear_puresky_2k.hdr` (Poly Haven, CC0)
- PBR textures under `public/town/textures/` (Poly Haven, CC0)
Licences and credit notes: `docs/town/CREDITS.md` (create it if missing; include MIT notice for Rocketbox and CC0 for Poly Haven).

If an asset file is not there yet, wait a moment and check again; do not substitute boxy capsules as the final characters. A temporary placeholder is allowed only while a model loads, never as the shipped look.

## App structure
Do not throw away the existing grandma first screen or the live ledger dashboard. Extend the app:
- After “Start a job” (or a new clear “Enter the town” action on the first screen), go into the 3D plaza. Keep the first-screen copy grandma-safe.
- In the town HUD, a quiet “For judges” control opens the **non-3D fallback view** (the existing ledger, or a slim judge page) with every tx link from `src/mockJob.ts` / `docs/live/job-120.json` and any new town-job proofs.
- 3D can be skipped entirely from that judge view (important if WebGL fails).

Suggested folders (you may refine):
- `src/town/TownExperience.tsx` — canvas, lights, postprocessing, HUD
- `src/town/Plaza.tsx` — ground, walls, stall, notice board, crown
- `src/town/Person.tsx` — load GLB, bind FBX clips, idle/walk/talk, simple path following for Ada
- `src/town/PlayerControls.tsx` — third-person movement and camera
- `src/town/jobLoop.ts` — state machine for the paid loop
- `src/town/JudgeView.tsx` — non-3D fallback with links
- Reuse `src/mockJob.ts` for already-live 120 USDC job links.

## The paid loop (Ada, guided first job)
Plain-language beats on screen, and real work behind them:

1. Prompt: “Walk to Ada. Press E to give her a job.”
2. Player pays once (practice testnet money). Show this in plain words.
3. Ada walks to the money-changing stall. A **too-big spend flashes red** and is blocked (Hedera spend-gate). She finishes a **cheaper** spend that is allowed.
4. Ada does a **real small job**: prefer checking a public list or page (no new API key required if DeepSeek is not in `.env`) and show a short plain-language result. The proof hash is **SHA-256 of her real output**, posted to the existing Hedera HCS topic when the operator script can run.
5. A stamp appears on the notice board.
6. Ada is paid in her ENS-chosen token (scribe: USDC on Sepolia, see `docs/live/ens-records.json`).
7. The profit crown moves to Ada and shows her profit in plain words.
8. Include a **revoke** beat (Tunde or a clearly labelled control): after revoke, a later spend is rejected. The existing live revoke txs can be shown if a fresh revoke cannot be sent from the browser.

### Honest wiring (important)
Do not put private keys in client code. Browser code must not ship `.env`.

Preferred:
- A small `scripts/live/town-job.mjs` (Node, reuse patterns from `scripts/live/job-120.mjs`) that can run the spend-gate / optional swap / HCS proof / payout for a new small job, writing `docs/live/town-job.json`.
- A local-only Vite middleware or `npm` script the operator runs during a live demo.
- The 3D loop should also be playable in **guided replay mode**: animate Ada through the beats and attach the **already-live** testnet links from `docs/live/job-120.json` so judges always have proof, even when the operator script is not running.

If you cannot safely fire a new on-chain job from the browser, ship replay mode + the operator script, and say so in a short `docs/town/STATUS.md`. That is honest, not a fake loop.

Reuse existing contracts and records:
- Spend-gate on Hedera: `0.0.11720604`
- Job purse on Sepolia: `0x793B1E92F9aA152F42D49B4a627Ca72Dabb51840` (already used for the 120 USDC job; a new job may need a new purse deploy in the operator script)
- HCS topic: `0.0.11720140`
- ENS: `kirikoscout.eth`, `kirikoscribe.eth` on Sepolia

## Grandma rule
- On-screen prompts in plain words, 18px+, high contrast, one action at a time.
- Guided first job. Keyboard hint: “Move with the arrow keys or W A S D.”
- No raw words like Uniswap, Sepolia, HCS, ENS on the main path. Those belong in the judge view with tooltips, as the current dashboard already does.
- If the 3D view cannot start, fall back automatically to the judge view with a short explanation: “The town could not start on this computer. You can still see the job and the receipts below.”

## README / playbook
Update `README.md` and `JUDGES.md` so they describe the town as the main demo, keep logo B, keep live links, and mention the judge fallback. Keep claims honest. Add credits for Rocketbox and Poly Haven.

## Done when
- `npm run build` succeeds.
- A developer can `npm run dev` and walk the plaza in third person.
- Ada can be given a job and will play the full paid loop (live operator script and/or honest replay with live links).
- Judge view lists tx links.
- You leave `docs/town/STATUS.md` with what is real, what is replay, and any blocker.

Do not invent contributors, do not add AGENTS.md, do not commit.
