# Kiriko 3D Helper Town — Checkpoint Status

**Checkpoint:** Friday, 4 December 2026, 18:00 WAT

## What is real

- **Walkable 3D courtyard (`src/town/`):** Built in Vite + React 19 + Three.js r187 + `@react-three/fiber` + `@react-three/postprocessing` following `docs/town/ART-DIRECTION.md` (20 × 20 m Lagos-inspired courtyard, late-morning sun at 55° elevation / 110° azimuth, ACES Filmic tone mapping, Poly Haven 2K Syferfontein HDRI sky, N8AO + subtle bloom, continuous collar and prop collision, third-person WASD / Arrow controls with mouse drag look and `E` to interact).
- **Real human avatars & official animations:** Microsoft Rocketbox web GLBs (`ada.glb`, `tunde.glb`, `player.glb`) loaded via `GLTFLoader` + `MeshoptDecoder`, bound to official Rocketbox FBX neutral walk, breathing idle, and gestural talk clips via `FBXLoader` with bone retargeting (`Bip01_*` → `Bip01 *`) and `THREE.Timer`.
- **Real small job & SHA-256 output in the browser:** When Ada reaches the notice board, she runs a real public list check against the Hedera Testnet Mirror Node (`0.0.11720140` messages, with an offline local checklist fallback) and computes a genuine SHA-256 digest via Web Crypto before stamping the notice board card.
- **Live testnet receipts & operator script:** All transaction links in the non-3D **For judges** view point to real Ethereum Sepolia and Hedera Testnet transactions from `docs/live/job-120.json` and `docs/live/ens-records.json`. Operators with `.env` keys can run `node scripts/live/town-job.mjs` to post a fresh SHA-256 proof to Hedera HCS topic `0.0.11720140` and write `docs/live/town-job.json` + `public/town/town-job.json`.
- **Automatic WebGL fallback:** If WebGL is unavailable or throws a runtime error, `TownExperience` automatically falls back to `JudgeView` with the plain-English notice and every transaction link intact.

## What is practice replay

- **Default browser walkthrough ("Practice replay."):** The browser never holds private keys or `.env` secrets, so clicking through Ada's paid loop in the 3D town animates every beat (pay once → stall over-budget red flash → cheaper spend → real list check & notice board stamp → payout & rising brass profit crown → spending shutoff) and attaches the already-live 120 USDC testnet receipts in **For judges**.
- **Attribution note:** In the live 120 USDC testnet job (`docs/live/job-120.json`), the `$14.50` over-cap block and `$4.20` retry were recorded on Tunde (`kirikoscout.eth`), while Ada (`kirikoscribe.eth`) has the `$3.10` allowed spend, `54 USDC` payout (`$50.90` net profit), revoke, and `$1.50` post-revoke rejection. The Judge view states this explicitly and separates Uniswap conversion from Hedera spend-gate checks.

## Known gaps / notes

- `public/town/textures/` was not populated with external Poly Haven image maps at build time, so worn concrete, limewash plaster, stitched awning canvas, and oiled timber use deterministic procedural PBR `CanvasTexture` maps (albedo + bump + roughness) tuned to the exact `ART-DIRECTION.md` sRGB palette.
- Running a brand-new Sepolia deposit/payout purse from the browser is intentionally omitted to keep private keys out of client code; use `scripts/live/town-job.mjs` (HCS proof) or `scripts/live/job-120.mjs` (full purse loop) from the operator terminal.
