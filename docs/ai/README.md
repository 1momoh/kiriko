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

## Per-File Disclosure

| Path | Pass | Notes |
| --- | --- | --- |
| `.gitignore`, `.env.example` | Initial scaffold + playbook pass | Placeholder env names and safe public defaults only; no secrets |
| `README.md`, `FEEDBACK.md` | Initial scaffold + playbook pass | Solo builder voice; updated with judge quickstart, claims table, live testnet links, and honest limits |
| `JUDGES.md`, `docs/RULES-NOTES.md`, `LICENSE` | Playbook pass | Judge guide (replacing `AGENTS.md`/`CLAUDE.md`), ETHGlobal rules notes, and MIT licence |
| `scripts/verify.mjs`, `.github/workflows/ci.yml` | Playbook pass | Zero-wallet verification script and GitHub Actions CI workflow |
| `docs/architecture.md`, `docs/design-direction.md` | Initial scaffold | Architecture diagram and upside-down K light editorial design spec |
| `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `public/favicon.svg`, `src/*` | Initial scaffold + dashboard pass | Vite + React + TypeScript + plain CSS dashboard with demo job data, plain-English story line, 4-step progress strip, prominent profit/margin figures, and read-only testnet links |
