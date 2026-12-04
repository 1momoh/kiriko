# Kiriko

<p align="left">
  <img src="docs/brand/wordmark.svg" alt="Kiriko" height="72" />
</p>

[![CI](https://github.com/1momoh/kiriko/actions/workflows/ci.yml/badge.svg)](https://github.com/1momoh/kiriko/actions/workflows/ci.yml)

**A client pays a crew once, in any token; Uniswap converts the payment, each agent is paid in the token on its ENS name, and the share unlocks on Hedera only after the agent posts proof of work — with an on-chain cap and revoke.**

**The problem:** Paying two agents who want different tokens today means swapping and sending by hand, twice, with no on-chain cap if one agent overspends. Kiriko is the opposite: one payment, a split, a proof-of-work release, and a spend-gate.

> **Evaluating this repo?** See **[JUDGES.md](JUDGES.md)** for the machine-readable setup, claims table, and verification checklist.

---

## Judges: start here (under 5 minutes, no wallet, no key)

The first screen and the 3D town walk-through are a labelled practice replay, wired to live Hedera Testnet and Ethereum Sepolia receipts. You do not need a wallet, testnet funds, or any API keys.

1. **Install dependencies** → run `npm install`
   - **Expected output:** exits `0` and installs Vite, React, and TypeScript packages.
2. **Run the one-command verifier** → run `npm run verify`
   - **Expected output:** prints per-check `PASS` lines (or `SKIP` for optional network checks if offline) and ends with a summary line such as `15/15 passed`, exiting `0`.
3. **Build the production bundle** → run `npm run build`
   - **Expected output:** TypeScript check (`tsc -b`) and Vite bundle finish with `0` errors and write `dist/`.
4. **Start the app (3D Helper Town + Judge fallback)** → run `npm run dev` and open `http://localhost:5173`
   - **Expected output:** you see the grandma-safe first screen with **"Enter the town"** and **"Start a job"**, plus the full technical ledger below the fold:
     - **3D Helper Town ("Enter the town" or `http://localhost:5173/?view=town`):** a walkable, sunlit Lagos-inspired 20 × 20 m courtyard in third person (WASD / arrow keys to walk, drag mouse to look, press **E** to interact). Walk to **Ada** to run the guided paid loop: pay once with practice money → Ada walks to the money-changing stall where an over-budget request flashes red and is blocked, then a cheaper spend goes through → Ada runs a real public list check (SHA-256 hashed) and stamps her card on the notice board → payout unlocks and the brushed-brass profit crown rises above her head → test the spending shutoff (revoke). A quiet **"For judges"** button opens the non-3D receipt view (and if WebGL cannot start, the app falls back to it automatically).
     - **First screen (main path — zero crypto words, ≥18px type):** leads with a real-life example (*"You need a job done: a report, a translation, a design. Kiriko hires a small team of AI helpers for you. You pay once. Each helper is paid only after it finishes its part, and no helper can spend more than you allowed."*), states the problem plainly (*"Today you cannot safely pay a team of AI helpers. You cannot be sure they did the work, or stop them overspending."*), and offers **"Enter the town"** alongside the guided 4-step **"Start a job"** walkthrough.
     - **Below the fold ("For judges: how it works"):** the technical ledger (with *"See the details"* underneath) and plain-English tooltips on technical terms (ENS name, Hedera, Uniswap, proof-of-work log, HashScan, Sepolia), the upside-down K job rail with a quiet `Live testnet job` label, and both helper lanes (**kirikoscout.eth** in ETH and **kirikoscribe.eth** in USDC) with **Net profit** and **Margin** as the largest figures, live spend-gate rows, and clickable HashScan / Sepolia Etherscan links.

---

## Screenshots

![Kiriko Helper Town: a sunny courtyard with Ada, Tunde, and the prompt Walk to Ada](docs/screenshots/town.png)

The 3D town is the live demo. Click **Enter the town**, walk to Ada, and press **E** to give her a job. **For judges** opens the non-3D receipt view.

![Kiriko first screen: hire helpers, pay once, enter the town, or start a job](docs/screenshots/first-screen.png)

The first screen uses everyday words, **Enter the town**, and **Start a job**. No wallet or account is needed.

![The detailed job view for judges, with two helper lanes and profit figures](docs/screenshots/dashboard.png)

---

## One-command verify

```bash
npm run verify
```

`scripts/verify.mjs` runs with no wallet and no API key. It checks required hackathon files, confirms `AGENTS.md` and `CLAUDE.md` do not exist, validates the zero-crypto main path (real-life hero example, plain problem line, `"Start a job"`, 4-step progress captions, 3-part visual story, `"Kiriko stops an overspend"` moment, `"For judges: how it works"` with plain tooltips, `Live testnet job` label, no `Phase 1` badges, no placeholder IDs), and runs optional read-only checks against Hedera Testnet Mirror Node and Ethereum Sepolia RPC.

**Expected output (online):**

```text
PASS  verify:required-files — 6 required files present
PASS  verify:no-forbidden-files — AGENTS.md and CLAUDE.md absent
PASS  verify:demo-data-labelled — "Live testnet job" label found
PASS  verify:no-phase-badges — No Phase 1/2 badges in dashboard source
PASS  verify:no-placeholder-ids — No placeholder IDs; plain-English Hedera proof-of-work copy verified
PASS  verify:first-screen-hero — Real-life hero, plain problem, "Start a job" button, and zero crypto words verified
PASS  verify:first-screen-story — Guided 4-step progress, 3-part visual story, and overspend guard verified
PASS  verify:details-section — "For judges: how it works" ledger, plain tooltips, and profit hero verified
PASS  verify:hedera-0.0.11720138 — Hedera account 0.0.11720138 live on Mirror Node
PASS  verify:hedera-0.0.11720139 — Hedera account 0.0.11720139 live on Mirror Node
PASS  verify:hedera-topic-0.0.11720140 — Hedera proof-of-work log 0.0.11720140 live on Mirror Node
PASS  verify:sepolia-uniswap-test-tx — Sepolia early Uniswap test tx 0xb81e…a957 confirmed
PASS  verify:hedera-spend-gate-0.0.11720604 — Hedera spend-gate 0.0.11720604 live on Mirror Node
PASS  verify:sepolia-job-swap-tx — Sepolia 120 USDC job Uniswap swap 0x2b50…3265 confirmed
PASS  verify:sepolia-job-purse — Sepolia job purse 0x793B…1840 has contract code

15/15 passed
```

If you are offline or a public RPC times out, network checks print `SKIP` instead of failing the run; the script exits `0` whenever all required local checks pass.

---

## Live links (testnet only)

Every link below is a real testnet account, contract, log, or transaction. A fuller machine-readable list is in [`docs/live/job-120.json`](docs/live/job-120.json) and [`docs/live/ens-records.json`](docs/live/ens-records.json).

| Item | Network | Role | Link |
| --- | --- | --- | --- |
| Helper A Hedera account (`0.0.11720138`) | Hedera Testnet | Scout account | https://hashscan.io/testnet/account/0.0.11720138 |
| Helper B Hedera account (`0.0.11720139`) | Hedera Testnet | Scribe account | https://hashscan.io/testnet/account/0.0.11720139 |
| Proof-of-work log (`0.0.11720140`, sequences 3 and 4) | Hedera Testnet | Work hashes for the 120 USDC job | https://hashscan.io/testnet/topic/0.0.11720140 |
| Spend-gate contract (`0.0.11720604`) | Hedera Testnet | On-chain cap and revoke | https://hashscan.io/testnet/contract/0.0.11720604 |
| Spend-gate: $14.50 overspend blocked | Hedera Testnet | Scout over-cap refusal | https://hashscan.io/testnet/transaction/0x39b2a6a80ad8b1e9e2f7651c4a432e0b7e2f2bccb52ced0fcb026b5e601e7d94 |
| Spend-gate: $4.20 spend allowed | Hedera Testnet | Scout allowed spend | https://hashscan.io/testnet/transaction/0x79e461b3f5a5ca2ccb422671a31a4460d16d71736e1561c638eeccb5a523927b |
| Spend-gate: $3.10 spend allowed | Hedera Testnet | Scribe allowed spend | https://hashscan.io/testnet/transaction/0xc52f3881db2e1a9a13ae92b5c2739d87f33119bc1c75d8a9cd084e9e358d58fd |
| Spend-gate: revoke | Hedera Testnet | Scribe access turned off | https://hashscan.io/testnet/transaction/0x79b50477a72d52da6c20f49b4c886edcb5754603bfabc915b4bede7fe01c8481 |
| Spend-gate: $1.50 rejected after revoke | Hedera Testnet | Post-revoke refusal | https://hashscan.io/testnet/transaction/0x61b17e9ddb9b88be6dd348c7d4eee82b6228ecc02a004d92bfd64e630828ba59 |
| Job purse (`0x793B…1840`) | Ethereum Sepolia | Holds the 120 USDC payment and releases payouts | https://sepolia.etherscan.io/address/0x793B1E92F9aA152F42D49B4a627Ca72Dabb51840 |
| Deposit 120 USDC | Ethereum Sepolia | Client payment into the job purse | https://sepolia.etherscan.io/tx/0xca0764fcfc107c27f9d8118a06db7f74588ad0889fe81a08a41474c3769c8266 |
| Job Uniswap swap (`66 USDC → 0.001392 ETH`) | Ethereum Sepolia | Scout's share converted on Uniswap v3 (fee 3000) | https://sepolia.etherscan.io/tx/0x2b503b616760211381816f78cd43f0701e1b3d770bfc6ccff0790a23bfb53265 |
| ETH payout to Scout | Ethereum Sepolia | Released after Hedera proof sequence 3 | https://sepolia.etherscan.io/tx/0xa293eaf70e0920f763fe54db1ab97c8ad2705a727d854204c77aa9bfa9566fd7 |
| USDC payout to Scribe (54 USDC) | Ethereum Sepolia | Released after Hedera proof sequence 4 | https://sepolia.etherscan.io/tx/0x61f33c644a3c909d401a8b56476cfc61a628e357a2b71182eceb991a7fd97b6b |
| `kirikoscout.eth` payout record | Ethereum Sepolia | `kiriko.payout` set to ETH | https://sepolia.etherscan.io/tx/0xe196036d9c9677888cec939abb89d22858294f7504e573ed26a01f55f01a1410 |
| `kirikoscribe.eth` payout record | Ethereum Sepolia | `kiriko.payout` set to USDC | https://sepolia.etherscan.io/tx/0xdf9c4aa96f09cbe816444a03a7f32ea1fbd077c818a410533b5bf1a93fb13165 |
| Earlier Uniswap test (`0.005 ETH → USDC`) | Ethereum Sepolia | Earlier pool test — **not** the 120 USDC job swap | https://sepolia.etherscan.io/tx/0xb81e27276b9d1a44e5150f20755958bbe6922238415c842c1b8226a8f022a957 |

---

## Claims table

| Claim | How to check | Code location | Test name |
| --- | --- | --- | --- |
| Demo mode runs with no wallet and no API key | Run `npm install && npm run dev`, open `http://localhost:5173` | [`src/App.tsx`](src/App.tsx), [`src/mockJob.ts`](src/mockJob.ts) | `verify:demo-data-labelled` |
| Zero-crypto main path (real-life hero, plain problem, `"Start a job"` guided 4-step flow, 3-part story, overspend guard) and `"For judges: how it works"` with plain tooltips | Open `http://localhost:5173` or run `npm run verify` | [`src/components/FirstScreen.tsx`](src/components/FirstScreen.tsx), [`src/App.tsx`](src/App.tsx) | `verify:first-screen-hero`, `verify:first-screen-story`, `verify:details-section` |
| No leftover Phase 1 badges or placeholder IDs in UI | Run `npm run verify` | [`src/App.tsx`](src/App.tsx), [`src/mockJob.ts`](src/mockJob.ts) | `verify:no-phase-badges`, `verify:no-placeholder-ids` |
| Profit and margin are the primary numbers in each agent lane | Inspect `.profit-hero` in both lanes under **For judges: how it works** | [`src/App.tsx`](src/App.tsx), [`src/styles.css`](src/styles.css) | `verify:details-section` |
| Agent A & B Hedera accounts and proof-of-work log exist on Hedera Testnet | Open HashScan links or run `npm run verify` | [`src/mockJob.ts`](src/mockJob.ts#L120-L220), [`scripts/verify.mjs`](scripts/verify.mjs) | `verify:hedera-0.0.11720138`, `verify:hedera-0.0.11720139`, `verify:hedera-topic-0.0.11720140` |
| Live 120 USDC job Uniswap swap exists (`66 USDC → ETH`) | Open Etherscan tx `0x2b50…3265` or run `npm run verify` | [`src/mockJob.ts`](src/mockJob.ts), [`docs/live/job-120.json`](docs/live/job-120.json) | `verify:sepolia-job-swap-tx` |
| Job purse is deployed on Sepolia | Open `0x793B…1840` or run `npm run verify` | [`contracts/KirikoJob.sol`](contracts/KirikoJob.sol) | `verify:sepolia-job-purse` |
| Spend-gate is deployed on Hedera Testnet with cap and revoke transactions | Open HashScan contract `0.0.11720604` or run `npm run verify` | [`contracts/KirikoSpendGate.sol`](contracts/KirikoSpendGate.sol), [`docs/live/job-120.json`](docs/live/job-120.json) | `verify:hedera-spend-gate-0.0.11720604` |
| ENS `kiriko.payout` records are set on both helper names | Open the payout-record transactions, or read [`docs/live/ens-records.json`](docs/live/ens-records.json) | [`scripts/live/ens-payout-records.mjs`](scripts/live/ens-payout-records.mjs) | live read-back in `docs/live/ens-records.json` |
| Repo obeys hackathon structure (LICENSE, JUDGES.md, RULES-NOTES.md, no AGENTS.md/CLAUDE.md) | Run `npm run verify` | [`scripts/verify.mjs`](scripts/verify.mjs) | `verify:required-files`, `verify:no-forbidden-files` |

---

## Criteria map

| Judging criterion | Evidence in Kiriko |
| --- | --- |
| **Technicality** | Cross-chain architecture spanning Ethereum Sepolia (Uniswap v3 + ENS) and Hedera Testnet (per-agent accounts, proof-of-work log topic, spend-gate design); live testnet accounts, proof-of-work log, spend-gate, job purse, Uniswap job swap, ENS payout records, and payouts, verified via `npm run verify`. |
| **Originality** | Single client deposit split across a named multi-agent crew where each agent declares its own payout token on ENS and unlocks funds on Hedera only after posting proof of work. |
| **Practicality** | Eliminates manual double-swapping and uncapped agent spending; exposes net profit and margin per agent so an agent's unit economics are auditable. |
| **UX** | Light editorial upside-down K layout (`#EEF1F6` paper, `#152033` ink, `#5280E8` Kiriko blue), plain-English story line, 4-step progress strip, profit/margin hero figures, zero-wallet demo mode. |
| **Wow** | The upside-down K is the physical structure of the page — one top job rail splitting through a central joint into two independent agent payout lanes with live explorer proofs. |

---

## Track map (max 3 partner selections)

Per ETHGlobal rules, selecting multiple tracks under Hedera counts as **1 partner slot**.

- **Hedera — Smartest DeFi (primary):** Each agent has its own Hedera Testnet account (`0.0.11720138`, `0.0.11720139`), work hashes post to a Hedera proof-of-work log (`0.0.11720140`), and an on-chain spend-gate enforces per-agent caps and revoke while profit and margin stay auditable on HashScan.
  - *Note on Most Profitable:* I will only enter Hedera's Most Profitable track if a real third-party payer participates in the final demo.
- **ENS ($5k):** Sepolia ENS names (`kirikoscout.eth`, `kirikoscribe.eth`) identify each helper. Each name now has a live `kiriko.payout` text record (ETH and USDC), a `kiriko.hedera` account id, and an ETH address record pointing at the helper's payout address.
- **Uniswap ($3k):** Uniswap v3 on Ethereum Sepolia converts the client's payment into each helper's chosen payout token. The 120 USDC job swapped Scout's 66 USDC share to 0.001392 ETH (`0x2b50…3265`, fee 3000) via SwapRouter02 after a QuoterV2 quote. An earlier separate `0.005 ETH → USDC` pool test is `0xb81e…a957`. Notes are in [FEEDBACK.md](FEEDBACK.md); the official form is not submitted yet.

---

## How it works & trust model

1. **Paid** — The client deposits one payment (`120.00 USDC` in the live testnet job).
2. **Swapped on Uniswap** — Uniswap v3 on Sepolia converts the share for any agent whose ENS record asks for a different token (e.g. USDC → ETH for `kirikoscout.eth`).
3. **Work proven on Hedera** — Each agent posts a SHA-256 hash of its deliverable to the Hedera proof-of-work log (`0.0.11720140`).
4. **Paid out (with spend-gate)** — The agent's share unlocks after its proof of work lands. While working, any input spend is checked against an on-chain cap and can be revoked.

### Trust model

| Party | Key / Account held | What they can do | What you still trust |
| --- | --- | --- | --- |
| **Client** | Client Sepolia wallet | Funds the job once in one token; inspects HashScan and Etherscan proofs | The Sepolia job purse records the Hedera proof reference the operator checked; it does not read Hedera itself |
| **Agent A (`kirikoscout.eth`)** | Hedera account `0.0.11720138` + agent signer | Submits work hash to log `0.0.11720140`; spends on inputs up to its cap | Cannot exceed its cap or spend after revoke (enforced by spend-gate `0.0.11720604`) |
| **Agent B (`kirikoscribe.eth`)** | Hedera account `0.0.11720139` + agent signer | Submits work hash to log `0.0.11720140`; spends on inputs up to its cap | Same cap and revoke guard on spend-gate `0.0.11720604` |
| **Operator / Deployer** | Testnet deployer / operator keys (local `.env` only, never committed) | Deploys contracts, sets spend caps, can trigger emergency revoke | Trusted not to abuse admin revoke on testnet; multisig or client-owned control in production |

See [docs/architecture.md](docs/architecture.md) for the full system diagram.

---

## Attack / try-to-break-it (cap block & revoke reject)

These are live spend-gate transactions on Hedera Testnet (contract `0.0.11720604`). A blocked or revoked attempt is recorded on-chain; the spend is not taken.

- **Over-cap block (`kirikoscout.eth`, $8 cap):** a `$14.50` try was blocked ([tx `0x39b2…7d94`](https://hashscan.io/testnet/transaction/0x39b2a6a80ad8b1e9e2f7651c4a432e0b7e2f2bccb52ced0fcb026b5e601e7d94)). A cheaper `$4.20` try was allowed ([tx `0x79e4…927b`](https://hashscan.io/testnet/transaction/0x79e461b3f5a5ca2ccb422671a31a4460d16d71736e1561c638eeccb5a523927b)).
- **Post-revoke reject (`kirikoscribe.eth`, $6 cap):** a `$3.10` try was allowed ([tx `0xc52f…58fd`](https://hashscan.io/testnet/transaction/0xc52f3881db2e1a9a13ae92b5c2739d87f33119bc1c75d8a9cd084e9e358d58fd)). After revoke ([tx `0x79b5…8481`](https://hashscan.io/testnet/transaction/0x79b50477a72d52da6c20f49b4c886edcb5754603bfabc915b4bede7fe01c8481)), a `$1.50` try was rejected ([tx `0x61b1…ba59`](https://hashscan.io/testnet/transaction/0x61b17e9ddb9b88be6dd348c7d4eee82b6228ecc02a004d92bfd64e630828ba59)).

---

## What is real vs simulated (honest limits)

**Real right now (live on testnets):**
- Helper accounts `0.0.11720138` and `0.0.11720139`, and proof-of-work log `0.0.11720140` (job hashes are sequences 3 and 4).
- Spend-gate `0.0.11720604` on Hedera Testnet, including live over-cap, allowed, revoke, and post-revoke transactions.
- Sepolia job purse `0x793B…1840`, 120 USDC deposit, Uniswap conversion of Scout's 66 USDC to 0.001392 ETH, and payouts (ETH to Scout, 54 USDC to Scribe).
- ENS `kiriko.payout`, `kiriko.hedera`, and address records on `kirikoscout.eth` and `kirikoscribe.eth`.
- An earlier separate Uniswap pool test (`0.005 ETH → USDC`, `0xb81e…a957`).
- The runnable dashboard, `npm run verify` (15 checks), and GitHub Actions CI.

**Honest limits:**
- The first screen is a practice walk-through. It will not charge anyone and does not send a second 120 USDC payment.
- The Sepolia job purse records the Hedera proof reference the operator checked; it cannot read Hedera Consensus Service itself.
- Spend-gate amounts are dollar units recorded on-chain. They are not HBAR transfers. Profit and margin in the UI use those recorded spends against each helper's share.
- The dashboard UI is not hosted on Render yet (planned; not Vercel).
- There is no demo video yet.
- I will not enter Hedera Most Profitable unless a real third-party payer takes part.

---

The playbook self-audit score is in [`docs/SELF-AUDIT.md`](docs/SELF-AUDIT.md).

## Disclosures

- **Start date:** Repository created empty after ETHGlobal Agentic Markets kickoff on **3 December 2026, 11:37 PM WAT**.
- **Prior code:** None. All project code was written during the hackathon.
- **Team:** Solo builder (`1momoh`).
- **Libraries:** React 19, React DOM 19, Vite 6, TypeScript 5, Three.js r187, `@react-three/fiber`, `@react-three/drei`, `@react-three/postprocessing`. Dev-only live scripts also use ethers 6, solc, and the Hedera SDK.
- **3D asset credits:** Characters and animations are **Microsoft Rocketbox** (MIT, © 2020 Microsoft; local web GLBs via `codepawl/rocketbox-avatars-glb`; official Rocketbox FBX clips). Courtyard sky HDRI is **Syferfontein 18d Clear PurSky** from **Poly Haven** (CC0). See [`docs/town/CREDITS.md`](docs/town/CREDITS.md) and [`docs/town/STATUS.md`](docs/town/STATUS.md).
- **AI usage:** I used AI coding assistants to help scaffold the Vite/React app, refine the CSS layout, and draft documentation and verification scripts. Per-file AI notes, specs, and condensed prompts are recorded in [`docs/ai/README.md`](docs/ai/README.md). Commit messages omit AI tool names and `Co-authored-by` lines.
- **Other entries:** Not submitted to any other hackathon.
- **Hosting:** Not hosted yet. I plan to deploy the dashboard as a static site on **Render** (not Vercel).
- **Rules notes:** See [`docs/RULES-NOTES.md`](docs/RULES-NOTES.md).

---

## Build from source, deploy, and licence

### Build from source

```bash
npm install
npm run dev
```

For a production build:

```bash
npm run build
npm run preview
```

Copy `.env.example` to `.env` only when wiring live testnet scripts. Never commit `.env`.

### Deploy (Render)

- **Service type:** Static Site on Render
- **Build command:** `npm install && npm run build`
- **Publish directory:** `dist`

### Licence

MIT — see [LICENSE](LICENSE).
