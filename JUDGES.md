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
   - Checks dashboard source (`src/App.tsx`, `src/mockJob.ts`) for the plain-English story line, 4-step progress strip, `Demo data` labelling, absence of `Phase 1` badges, and absence of placeholder IDs like `0.0.pending-a`.
   - Runs optional read-only checks against Hedera Testnet Mirror Node for accounts `0.0.11720138`, `0.0.11720139`, and proof-of-work log `0.0.11720140`, plus Sepolia RPC for the live Uniswap test transaction (network failures are reported as `SKIP` and do not fail offline runs).
   - Prints a summary line such as `12/12 passed` (or `8/8 required passed (4 network skipped)` if offline) and exits with code `0`.
2. **`npm run build`** runs `tsc -b && vite build` and exits `0`, writing the static bundle to `dist/`.
3. **`npm run dev`** starts Vite on `http://localhost:5173`. Opening it shows:
   - The top job rail (`JOB-001 · Sepolia pool depth report`, `120.00 USDC`, quiet `Demo data` label).
   - The one-sentence plain-English story line directly under the rail.
   - The 4-step progress strip: **Paid** (done) → **Swapped on Uniswap** (current) → **Work proven on Hedera** (upcoming) → **Paid out** (upcoming).
   - Two agent lanes (**kirikoscout.eth** in ETH, **kirikoscribe.eth** in USDC) visible immediately on first paint, with **Net profit** and **Margin** as the largest figures in each lane, demo spend-limit rows (blocked over-cap, allowed within-cap, rejected after revoke), and clickable read-only links to live HashScan and Sepolia Etherscan records.

## Environment Variables

**None are required for demo mode or `npm run verify`.**

All variables in `.env.example` are optional testnet placeholders for upcoming live contract/swap wiring:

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
| Dashboard runs with no wallet and no API key | Live | `npm install && npm run dev`, open `http://localhost:5173` | `src/App.tsx`, `src/mockJob.ts` |
| Profit and margin are the primary numbers per agent | Live (demo figures) | Inspect `.profit-hero` in both lanes on `http://localhost:5173` | `src/App.tsx`, `src/styles.css` |
| Agent A & B Hedera Testnet accounts exist | Live on testnet | Open HashScan links or run `npm run verify` | `0.0.11720138`, `0.0.11720139` |
| Hedera proof-of-work log topic exists | Live on testnet | Open HashScan topic `0.0.11720140` or run `npm run verify` | `0.0.11720140` |
| Separate live Uniswap v3 swap test executed on Sepolia | Live test (not job payout) | Open Sepolia Etherscan tx `0xb81e…a957` (0.005 ETH → USDC) | `src/mockJob.ts` (`uniswapTestTx`), `README.md` |
| `kirikoscout.eth` registration tx exists on Sepolia | Live on testnet | Open Sepolia Etherscan tx `0x6e94…55de` | `src/mockJob.ts` (`liveLinks`), `README.md` |
| 120 USDC job swap, ENS payout record resolution, work-hash release, and on-chain spend-gate cap/revoke | Simulated in demo data | Clearly marked as `Demo data` and `Step 2 of 4` in UI; not yet executed on-chain | `src/mockJob.ts`, `README.md` (Honest limits) |

## What Success Looks Like

- `npm run verify` passes all required checks and exits `0`.
- `npm run build` compiles TypeScript and builds `dist/` with zero errors.
- A judge opening `http://localhost:5173` understands Kiriko in under 10 seconds, sees which items are demo data vs live testnet links, and can inspect live Hedera and Sepolia explorer records in one click.
