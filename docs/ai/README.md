# AI Usage, Specs & Prompts

This directory holds Kiriko's product specifications, prompt records, and per-file AI-usage disclosure in accordance with ETHGlobal's AI transparency guidelines. Commit messages intentionally omit AI attribution and `Co-authored-by` trailers.

## Index

| Document | Purpose |
| --- | --- |
| [phase-1-spec.md](phase-1-spec.md) | Product summary, target chains, prize tracks, and Phase 1 scaffold boundaries |
| [phase-1-scaffold-prompt.md](phase-1-scaffold-prompt.md) | Condensed copy of the Phase 1 scaffold instructions (no secrets) |

## Per-File Disclosure (Phase 1)

| Path | Phase | Notes |
| --- | --- | --- |
| `.gitignore`, `.env.example` | Phase 1 | Generated during initial scaffold; placeholder env names only |
| `README.md`, `FEEDBACK.md` | Phase 1 | Drafted from Phase 1 spec; solo builder voice |
| `docs/architecture.md`, `docs/design-direction.md` | Phase 1 | Drafted from Phase 1 architecture & design constraints |
| `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `public/favicon.svg`, `src/*` | Phase 1 | Vite + React + TypeScript + plain CSS scaffold with static mock data |
