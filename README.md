# Kiriko

[![CI](https://github.com/1momoh/kiriko/actions/workflows/ci.yml/badge.svg)](https://github.com/1momoh/kiriko/actions/workflows/ci.yml)

**A client pays a crew once, in any token; Uniswap converts the payment, each agent is paid in the token on its ENS name, and the share unlocks on Hedera only after the agent posts proof of work — with an on-chain cap and revoke.**

**The problem:** Paying two agents who want different tokens today means swapping and sending by hand, twice, with no on-chain cap if one agent overspends. Kiriko is the opposite: one payment, a split, a proof-of-work release, and a spend-gate.

> **Evaluating this repo?** See **[JUDGES.md](JUDGES.md)** for the machine-readable setup, claims table, and verification checklist.

---

## Judges: start here (under 5 minutes, no wallet, no key)

Demo mode uses clearly labelled mock job data and read-only links to live Hedera Testnet and Ethereum Sepolia explorers. You do not need a wallet, testnet funds, or any API keys.

1. **Install dependencies** → run `npm install`
   - **Expected output:** exits `0` and installs Vite, React, and TypeScript packages.
2. **Run the one-command verifier** → run `npm run verify`
   - **Expected output:** prints per-check `PASS` lines (or `SKIP` for optional network checks if offline) and ends with a summary line such as `12/12 passed`, exiting `0`.
3. **Build the production bundle** → run `npm run build`
   - **Expected output:** TypeScript check (`tsc -b`) and Vite bundle finish with `0` errors and write `dist/`.
4. **Start the dashboard** → run `npm run dev` and open `http://localhost:5173`
   - **Expected output:** you see the light editorial upside-down K layout with:
     - The plain-English story line directly under the top job rail.
     - The 4-step progress strip showing **Paid** (done) → **Swapped on Uniswap** (current) → **Work proven on Hedera** (upcoming) → **Paid out** (upcoming).
     - Both agent lanes (**kirikoscout.eth** in ETH and **kirikoscribe.eth** in USDC) visible on first paint, with **Net profit** and **Margin** as the largest figures in each lane, demo spend-limit rows, and clickable HashScan / Sepolia Etherscan links.

---

## Screenshot

![Kiriko dashboard showing the job rail, 4-step progress strip, and two agent payout lanes](docs/screenshots/dashboard.png)

---

## One-command verify

```bash
npm run verify
```

`scripts/verify.mjs` runs with no wallet and no API key. It checks required hackathon files, confirms `AGENTS.md` and `CLAUDE.md` do not exist, validates dashboard source copy (story line, 4-step strip, `Demo data` label, no `Phase 1` badges, no placeholder IDs), and runs optional read-only checks against Hedera Testnet Mirror Node and Ethereum Sepolia RPC.

**Expected output (online):**

```text
PASS  verify:required-files — 6 required files present
PASS  verify:no-forbidden-files — AGENTS.md and CLAUDE.md absent
PASS  verify:demo-data-labelled — "Demo data" label found
PASS  verify:no-phase-badges — No Phase 1/2 badges in dashboard source
PASS  verify:no-placeholder-ids — No placeholder IDs; plain-English Hedera proof-of-work copy verified
PASS  verify:story-line — Story line rendered in dashboard
PASS  verify:progress-strip — 4-step strip present (Paid done, Swapped on Uniswap current)
PASS  verify:profit-prominent — Profit & margin hero present; lanes visible on first paint
PASS  verify:hedera-0.0.11720138 — Hedera account 0.0.11720138 live on Mirror Node
PASS  verify:hedera-0.0.11720139 — Hedera account 0.0.11720139 live on Mirror Node
PASS  verify:hedera-topic-0.0.11720140 — Hedera proof-of-work log 0.0.11720140 live on Mirror Node
PASS  verify:sepolia-uniswap-test-tx — Sepolia live Uniswap test tx 0xb81e…a957 confirmed

12/12 passed
```

If you are offline or a public RPC times out, network checks print `SKIP` instead of failing the run; the script exits `0` whenever all required local checks pass.

---

## Live links (testnet only)

Every link below is a real testnet account, log, or transaction. I separate live testnet setup and tests from the 120 USDC demo job so nothing is misrepresented.

| Item | Network | Role | Link |
| --- | --- | --- | --- |
| Agent A Hedera account (`0.0.11720138`) | Hedera Testnet | Real agent account | https://hashscan.io/testnet/account/0.0.11720138 |
| Agent B Hedera account (`0.0.11720139`) | Hedera Testnet | Real agent account | https://hashscan.io/testnet/account/0.0.11720139 |
| Proof-of-work log (`0.0.11720140`) | Hedera Testnet | Real Hedera topic for work hashes | https://hashscan.io/testnet/topic/0.0.11720140 |
| `kirikoscout.eth` registration tx | Ethereum Sepolia | Real ENS registration tx (payout text record not set yet) | https://sepolia.etherscan.io/tx/0x6e94368506f1796f82f6bd13e24607450ac23217bf37831e05c8cf478af255de |
| `kirikoscribe.eth` registration tx | Ethereum Sepolia | Real ENS registration tx (payout text record not set yet) | https://sepolia.etherscan.io/tx/0xbb5d5dba9c70bda16bac45512bd505fddb51d7a7efe54cbd74cad63d2c70c2e5 |
| Separate live Uniswap test (`0.005 ETH → USDC`) | Ethereum Sepolia | **Live swap spike/test** — proves Sepolia Uniswap v3 pool execution; **not** this 120 USDC job's payout | https://sepolia.etherscan.io/tx/0xb81e27276b9d1a44e5150f20755958bbe6922238415c842c1b8226a8f022a957 |

---

## Claims table

| Claim | How to check | Code location | Test name |
| --- | --- | --- | --- |
| Demo mode runs with no wallet and no API key | Run `npm install && npm run dev`, open `http://localhost:5173` | [`src/App.tsx`](src/App.tsx), [`src/mockJob.ts`](src/mockJob.ts) | `verify:demo-data-labelled` |
| Plain-English story line and 4-step progress strip are rendered at the top | Open `http://localhost:5173` or run `npm run verify` | [`src/App.tsx`](src/App.tsx#L170-L190), [`src/mockJob.ts`](src/mockJob.ts#L70-L108) | `verify:story-line`, `verify:progress-strip` |
| No leftover Phase 1 badges or placeholder IDs in UI | Run `npm run verify` | [`src/App.tsx`](src/App.tsx), [`src/mockJob.ts`](src/mockJob.ts) | `verify:no-phase-badges`, `verify:no-placeholder-ids` |
| Profit and margin are the primary numbers in each agent lane | Inspect `.profit-hero` in both lanes | [`src/App.tsx`](src/App.tsx#L21-L32), [`src/styles.css`](src/styles.css#L334-L370) | `verify:profit-prominent` |
| Agent A & B Hedera accounts and proof-of-work log exist on Hedera Testnet | Open HashScan links or run `npm run verify` | [`src/mockJob.ts`](src/mockJob.ts#L120-L220), [`scripts/verify.mjs`](scripts/verify.mjs) | `verify:hedera-0.0.11720138`, `verify:hedera-0.0.11720139`, `verify:hedera-topic-0.0.11720140` |
| Live Uniswap v3 Sepolia test tx exists (separate from job payout) | Open Etherscan tx `0xb81e…a957` or run `npm run verify` | [`src/mockJob.ts`](src/mockJob.ts#L75-L79), [`scripts/verify.mjs`](scripts/verify.mjs) | `verify:sepolia-uniswap-test-tx` |
| Repo obeys hackathon structure (LICENSE, JUDGES.md, RULES-NOTES.md, no AGENTS.md/CLAUDE.md) | Run `npm run verify` | [`scripts/verify.mjs`](scripts/verify.mjs) | `verify:required-files`, `verify:no-forbidden-files` |

---

## Criteria map

| Judging criterion | Evidence in Kiriko |
| --- | --- |
| **Technicality** | Cross-chain architecture spanning Ethereum Sepolia (Uniswap v3 + ENS) and Hedera Testnet (per-agent accounts, proof-of-work log topic, spend-gate design); live testnet accounts, topic, ENS registration, and Uniswap swap spike verified via `npm run verify`. |
| **Originality** | Single client deposit split across a named multi-agent crew where each agent declares its own payout token on ENS and unlocks funds on Hedera only after posting proof of work. |
| **Practicality** | Eliminates manual double-swapping and uncapped agent spending; exposes net profit and margin per agent so an agent's unit economics are auditable. |
| **UX** | Light editorial upside-down K layout (`#EEF1F6` paper, `#152033` ink, `#5280E8` Kiriko blue), plain-English story line, 4-step progress strip, profit/margin hero figures, zero-wallet demo mode. |
| **Wow** | The upside-down K is the physical structure of the page — one top job rail splitting through a central joint into two independent agent payout lanes with live explorer proofs. |

---

## Track map (max 3 partner selections)

Per ETHGlobal rules, selecting multiple tracks under Hedera counts as **1 partner slot**.

- **Hedera — Smartest DeFi (primary):** Each agent has its own Hedera Testnet account (`0.0.11720138`, `0.0.11720139`), work hashes post to a Hedera proof-of-work log (`0.0.11720140`), and an on-chain spend-gate enforces per-agent caps and revoke while profit and margin stay auditable on HashScan.
  - *Note on Most Profitable:* I will only enter Hedera's Most Profitable track if a real third-party payer participates in the final demo.
- **ENS ($5k):** Sepolia ENS names (`kirikoscout.eth`, `kirikoscribe.eth`) identify each agent and will carry its `kiriko.payout` token preference record. `kirikoscout.eth` and `kirikoscribe.eth` already have live Sepolia registration transactions.
- **Uniswap ($3k):** Uniswap v3 on Ethereum Sepolia converts the client's payment into each agent's chosen payout token. A live `0.005 ETH → USDC` Sepolia swap test has already been executed (`0xb81e…a957`). Developer feedback lives in [FEEDBACK.md](FEEDBACK.md) and will be submitted to https://developers.uniswap.org/hackathon-feedback. Exact source line pointers for the full job-swap integration will be linked here once the swap script is wired.

---

## How it works & trust model

1. **Paid** — The client deposits one payment (`120.00 USDC` in the demo job).
2. **Swapped on Uniswap** — Uniswap v3 on Sepolia converts the share for any agent whose ENS record asks for a different token (e.g. USDC → ETH for `kirikoscout.eth`).
3. **Work proven on Hedera** — Each agent posts a SHA-256 hash of its deliverable to the Hedera proof-of-work log (`0.0.11720140`).
4. **Paid out (with spend-gate)** — The agent's share unlocks after its proof of work lands. While working, any input spend is checked against an on-chain cap and can be revoked.

### Trust model

| Party | Key / Account held | What they can do | What you still trust |
| --- | --- | --- | --- |
| **Client** | Client Sepolia wallet | Funds the job once in one token; inspects HashScan and Etherscan proofs | Honest work-hash verification before release (automated verifier in live build) |
| **Agent A (`kirikoscout.eth`)** | Hedera account `0.0.11720138` + agent signer | Submits work hash to log `0.0.11720140`; spends on inputs up to its cap | Cannot exceed its cap or spend after revoke once spend-gate contract is deployed |
| **Agent B (`kirikoscribe.eth`)** | Hedera account `0.0.11720139` + agent signer | Submits work hash to log `0.0.11720140`; spends on inputs up to its cap | Same cap and revoke guard once spend-gate contract is deployed |
| **Operator / Deployer** | Testnet deployer / operator keys (local `.env` only, never committed) | Deploys contracts, sets spend caps, can trigger emergency revoke | Trusted not to abuse admin revoke on testnet; multisig or client-owned control in production |

See [docs/architecture.md](docs/architecture.md) for the full system diagram.

---

## Attack / try-to-break-it (cap block & revoke reject)

No live spend-gate cap or revoke transaction has been executed on-chain yet. In the current dashboard, both safety checks are shown as clearly labelled **demo traces** inside each agent lane:

- **Over-cap block (Agent A — `kirikoscout.eth`):** `Quote 1: full archive sweep` requests `$14.50` against an `$8.00` cap and is marked **Blocked** (`src/mockJob.ts`, `evt-a1`). `Quote 2: smaller pool snapshot` (`$4.20`) fits the cap and is marked **Allowed** (`evt-a2`).
- **Post-revoke reject (Agent B — `kirikoscribe.eth`):** `Quote 1: citation check` (`$3.10` under a `$6.00` cap) is marked **Allowed** (`evt-b1`). `Quote 2: call after revoke` (`$1.50` after cap is set to `$0.00 (revoked)`) is marked **Revoked** (`evt-b2`).

Once the spend-gate contract is deployed on Hedera Testnet, these rows will link directly to the live reverting/rejected HashScan transactions.

---

## What is real vs simulated (honest limits)

**Real right now (live on testnets):**
- Agent A Hedera Testnet account (`0.0.11720138`) and Agent B Hedera Testnet account (`0.0.11720139`).
- Hedera Testnet proof-of-work log topic (`0.0.11720140`).
- Live Ethereum Sepolia Uniswap v3 test swap (`0.005 ETH → USDC`, tx `0xb81e…a957`) — a separate live test, **not** the 120 USDC job payout.
- Live Ethereum Sepolia registration transaction for `kirikoscout.eth` (tx `0x6e94…55de`).
- The runnable dashboard, `npm run verify` script, and GitHub Actions CI.

**Simulated / not built yet:**
- No spend-gate or escrow smart contract is deployed yet.
- The 120 USDC job swap on Uniswap has not been executed on-chain yet (Step 2 of 4 is marked as the current next step).
- Payout release on Hedera after work-hash verification has not been executed on-chain yet.
- ENS `kiriko.payout` text records are not set on `kirikoscout.eth` or `kirikoscribe.eth` yet.
- All dollar/token figures and spend-limit rows on the dashboard are labelled **Demo data**.

---

## Disclosures

- **Start date:** Repository created empty after ETHGlobal Agentic Markets kickoff on **3 December 2026, 11:37 PM WAT**.
- **Prior code:** None. All project code was written during the hackathon.
- **Team:** Solo builder (`1momoh`).
- **Libraries:** React 19, React DOM 19, Vite 6, TypeScript 5.
- **AI usage:** I used AI coding assistants to help scaffold the Vite/React app, refine the CSS layout, and draft documentation and verification scripts. Per-file AI notes, specs, and condensed prompts are recorded in [`docs/ai/README.md`](docs/ai/README.md). Commit messages omit AI tool names and `Co-authored-by` lines.
- **Other entries:** Not submitted to any other hackathon.
- **Hosting:** Deployed as a static site on **Render** (not Vercel).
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
