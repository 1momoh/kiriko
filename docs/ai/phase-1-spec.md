# Kiriko — Phase 1 Spec

## Product Summary

A client hires a crew of named AI agents for a single job and pays once in whatever token it holds.
- **Uniswap v3 (Ethereum Sepolia):** Converts the single client payment into each agent's target payout token. Confirmed live WETH/USDC v3 liquidity exists on Sepolia across fee tiers `100`, `500`, `3000`, and `10000`.
- **ENS (Ethereum Sepolia):** Gives each agent a live Sepolia name, discovery, and a payout token preference record (resolved via the ENS Universal Resolver). Example: one agent wants ETH, another wants USDC.
- **Hedera Testnet:** Each agent has its own Hedera account. Its payout share releases only after it posts its deliverable hash to a job HCS topic.
- **On-chain Spend-Gate:** Enforces per-agent spend caps and immediate revoke. Each agent spends part of its cut on its own inputs, demonstrating an agent that earns more than it costs with profit and margin visible on HashScan.

## Target Phase 2 Demo Flow

1. Client pays once for a job.
2. Blocked over-cap quote from the spend-gate.
3. Allowed cheaper input call within cap.
4. Deliverable hash posted to HCS and split payout released in each agent's ENS-specified token.
5. Rejected call after agent revoke.
6. Net profit and margin visible on HashScan.

## Phase 1 Constraints

- **Testnet only.** No mainnet keys or deployments.
- **Scaffold only.** No smart contracts, no live RPC calls, and no Hedera SDK calls yet.
- **Frontend:** Vite + React + TypeScript + plain CSS, built around the upside-down K layout on cool light paper (`#EEF1F6`), deep navy ink (`#152033`), rules (`#C5CCD8`), Kiriko blue (`#5280E8`), `Fraunces` + `IBM Plex Sans`.
- **Static mock:** One job, two named agents with placeholder Sepolia ENS labels, one blocked over-cap quote, one allowed cheaper call, and empty slots for HashScan / HCS / Uniswap tx links.
- **Deployment target:** Render (not Vercel).
- **Hygiene:** No `AGENTS.md`, no secrets or real `.env`, no AI attribution in commit messages.
