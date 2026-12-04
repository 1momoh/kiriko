# Kiriko — Judge & Reviewer Guide

This file is the machine-readable and human-readable entry point for evaluating **Kiriko** (ETHGlobal Agentic Markets, Classic track). No wallet, no testnet funds, and no API keys are required to run demo mode or verify the repository.

## 5-Minute Verification Path (No Wallet, No API Key)

Run these commands from the repository root:

```bash
npm install
npm run verify
npm run build
npm run dev
```

### Expected Output

1. **`npm run verify`** runs `node scripts/verify.mjs`.
   - Checks required files (`LICENSE`, `JUDGES.md`, `docs/RULES-NOTES.md`, `.env.example`, `README.md`, `FEEDBACK.md`).
   - Confirms `AGENTS.md` and `CLAUDE.md` do not exist.
   - Checks dashboard source (`src/components/FirstScreen.tsx`, `src/App.tsx`, `src/mockJob.ts`) for the real-life hero example, plain problem line, `"Start a job"` button, 4-step everyday progress captions, 3-part visual story, `"Kiriko stops an overspend"` moment, zero crypto words on the main path, `"For judges: how it works"` below-the-fold ledger with plain tooltips, `Demo data` labelling, absence of `Phase 1` badges, and absence of placeholder IDs like `0.0.pending-a`.
   - Runs optional read-only checks against Hedera Testnet Mirror Node for accounts `0.0.11720138`, `0.0.11720139`, and proof-of-work log `0.0.11720140`, plus Sepolia RPC for the job purse, job Uniswap swap, earlier pool test, and the spend-gate contract (network failures are reported as `SKIP` and do not fail offline runs).
   - Prints a summary line such as `15/15 passed` (or `8/8 required passed (7 network skipped)` if offline) and exits with code `0`.
2. **`npm run build`** runs `tsc -b && vite build` and exits `0`, writing the static bundle to `dist/`.
3. **`npm run dev`** starts Vite on `http://localhost:5173`. Opening it shows:
   - **3D Helper Town ("Enter the town" or `http://localhost:5173/?view=town`):** walkable Lagos-inspired 20 × 20 m courtyard with Microsoft Rocketbox avatars (Ada, Tunde, and the player). Walk to Ada (WASD / arrow keys) and press **E** to step through the full paid loop (practice replay wired to the live testnet receipts, plus a real browser SHA-256 list check, and an optional operator script `scripts/live/town-job.mjs`). Click **"For judges"** in the top-right corner at any time for the non-3D receipt view (also shown automatically if WebGL is unavailable).
   - **Above the fold (main path — zero crypto words, ≥18px readable type):** the real-life example (*"You need a job done: a report, a translation, a design. Kiriko hires a small team of AI helpers for you. You pay once. Each helper is paid only after it finishes its part, and no helper can spend more than you allowed."*), the plain problem line (*"Today you cannot safely pay a team of AI helpers. You cannot be sure they did the work, or stop them overspending."*), **"Enter the town"**, and **"Start a job"** (guided 4-step flow, 3-part visual story, and **"Kiriko stops an overspend"** moment, with no wallet or key required).
   - **Below the fold under "For judges: how it works" ("See the details"):** the technical ledger with plain-English tooltips on every technical term (ENS name, Hedera, Uniswap, proof-of-work log, HashScan, Sepolia), the upside-down K job rail (`JOB-001 · Sepolia pool depth report`, `120.00 USDC`, quiet `Live testnet job` label, 4-step progress strip), and two helper lanes (**kirikoscout.eth** in ETH, **kirikoscribe.eth** in USDC) with **Net profit** and **Margin** as the largest figures, live spend-gate rows, and clickable read-only links to live HashScan and Sepolia Etherscan records.

## Environment Variables

**None are required for demo mode or `npm run verify`.**

All variables in `.env.example` are optional and are only needed to re-run live testnet scripts. Demo mode and `npm run verify` need none of them:

| Variable | Default / Required for Demo | Purpose |
| --- | --- | --- |
| `VITE_SEPOLIA_RPC_URL` | Not required | Ethereum Sepolia RPC endpoint for live Uniswap/ENS reads |
| `SEPOLIA_DEPLOYER_PRIVATE_KEY` | Not required | Testnet-only signer for Sepolia scripts (never commit) |
| `VITE_ENS_UNIVERSAL_RESOLVER_SEPOLIA` | Not required | Sepolia ENS Universal Resolver address |
| `VITE_UNISWAP_V3_SWAP_ROUTER_SEPOLIA` | Not required | Sepolia Uniswap v3 SwapRouter address |
| `HEDERA_NETWORK` | `testnet` (default) | Hedera network name |
| `HEDERA_OPERATOR_ID` | Not required | Hedera Testnet operator account ID |
| `HEDERA_OPERATOR_KEY` | Not required | Hedera Testnet operator private key (never commit) |
| `HEDERA_HCS_TOPIC_ID` | `0.0.11720140` | Live proof-of-work log topic on Hedera Testnet |
| `VITE_HASHSCAN_BASE_URL` | `https://hashscan.io/testnet` | HashScan explorer base URL |

## Claims Table

| Claim | Status | How to Check | Code / Evidence |
| --- | --- | --- | --- |
| Dashboard runs with no wallet and no API key (zero-crypto main path + guided 4-step job flow) | Live | `npm install && npm run dev`, open `http://localhost:5173`, click **Start a job** | `src/components/FirstScreen.tsx`, `src/App.tsx`, `src/mockJob.ts` |
| Walkable 3D Helper Town + non-3D Judge fallback (Microsoft Rocketbox MIT, Poly Haven CC0) | Live (practice replay + real list check + operator script) | Click **Enter the town** (or open `/?view=town`), walk to Ada, press **E**; click **For judges** for non-3D links | `src/town/`, `scripts/live/town-job.mjs`, `docs/town/STATUS.md`, `docs/town/CREDITS.md` |
| Profit and margin are the primary numbers per agent | Live (demo figures) | Inspect `.profit-hero` in both lanes on `http://localhost:5173` | `src/App.tsx`, `src/styles.css` |
| Agent A & B Hedera Testnet accounts exist | Live on testnet | Open HashScan links or run `npm run verify` | `0.0.11720138`, `0.0.11720139` |
| Hedera proof-of-work log topic exists | Live on testnet | Open HashScan topic `0.0.11720140` or run `npm run verify` | `0.0.11720140` |
| 120 USDC job Uniswap swap executed on Sepolia | Live on testnet | Open Sepolia Etherscan tx `0x2b50…3265` (66 USDC → 0.001392 ETH) | `src/mockJob.ts`, `docs/live/job-120.json`, `verify:sepolia-job-swap-tx` |
| Spend-gate cap, allow, revoke, and post-revoke reject | Live on Hedera Testnet | Open HashScan contract `0.0.11720604` and the linked spend txs | `contracts/KirikoSpendGate.sol`, `docs/live/job-120.json` |
| ENS `kiriko.payout` records on both helper names | Live on Sepolia | Open the payout-record txs or `docs/live/ens-records.json` | `scripts/live/ens-payout-records.mjs` |

## What Success Looks Like

- `npm run verify` passes all required checks and exits `0`.
- `npm run build` compiles TypeScript and builds `dist/` with zero errors.
- A judge opening `http://localhost:5173` understands Kiriko in under 10 seconds, sees which items are demo data vs live testnet links, and can inspect live Hedera and Sepolia explorer records in one click.
