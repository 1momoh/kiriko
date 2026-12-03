# Phase 1 Scaffold Prompt (Summary)

Scope: Phase 1 scaffold only in `/Users/a87/Projects/kiriko`. Do not run `git commit`, `git push`, or `gh`. Do not create `AGENTS.md`, do not write secrets or a real `.env`, and do not add `Co-authored-by` or AI attribution in commit-message files.

Deliverables:
1. `.gitignore` covering env files, `node_modules`, `dist`, `build`, `.DS_Store`, `coverage`, `*.pem`, and `secrets`.
2. `README.md` in first-person solo builder voice ("I") covering product overview, screenshot placeholders (`docs/screenshots/`), job flow, prize tracks (Uniswap $3k + `FEEDBACK.md`, ENS $5k, Hedera Smartest DeFi), architecture/design links, Render deployment, and ETHGlobal AI-usage disclosure pointing to `/docs/ai/`.
3. `docs/architecture.md` detailing Job/escrow, spend-gate (cap + revoke), Uniswap v3 on Sepolia, ENS payout token text record, Hedera per-agent accounts, HCS deliverable hash release, HashScan profit view, and honest Phase 1 status.
4. `docs/design-direction.md` codifying the light editorial upside-down K layout, `#5280E8` / `#EEF1F6` / `#152033` / `#C5CCD8` palette, `Fraunces` + `IBM Plex Sans`, and reduced-motion rules.
5. `docs/ai/README.md`, `docs/ai/phase-1-spec.md`, and `docs/ai/phase-1-scaffold-prompt.md`.
6. `FEEDBACK.md` stub referencing `https://developers.uniswap.org/hackathon-feedback`.
7. Vite + React + TypeScript + plain CSS frontend scaffold built around the upside-down K (top bar = job rail, two downward legs from one joint = two agent payout lanes) with static Phase 1 mock data (one job, two placeholder Sepolia ENS agents, one blocked over-cap quote, one allowed cheaper call, empty HashScan/HCS/Uniswap tx slots) and inline SVG upside-down K mark + `public/favicon.svg`.
8. `package.json`, `index.html`, `src/` files so `npm install && npm run dev` works.
9. `.env.example` with placeholder RPC and faucet notes only.
