# Kiriko Architecture

Kiriko runs on testnets only. Ethereum Sepolia handles the token conversion and agent names. Hedera testnet holds each agent’s account, the work-hash topic, the spend-gate, and the profit view on HashScan.

## System Overview

```
Client (1 payment, any supported token)
   │
   ▼
[Job / Escrow] ──► [ENS Universal Resolver (Sepolia)]
   │                   └─ resolves agent names + `kiriko.payout` text record
   ▼
[Uniswap v3 (Sepolia)]
   └─ converts client token → each agent's preferred payout token (WETH/USDC pools: 100/500/3000/10000)
   │
   ▼
[Hedera Testnet]
   ├─ Per-agent Hedera accounts (Agent A, Agent B)
   ├─ [HCS Topic] ◄── agents post deliverable SHA-256 hashes
   ├─ [Release Condition] ──► unlocks agent payout share only after matching HCS message
   └─ [Spend-Gate Contract] ──► enforces per-agent spend cap + immediate revoke
          └─ agent spends part of its cut on inputs; net profit & margin visible on HashScan
```

## Components

### 1. Job & Escrow
- Holds a single client deposit for a named job and tracks the crew roster (Agent A, Agent B) along with their split percentages and release states.
- Coordinates settlement once each agent's payout preference is resolved and its deliverable attestation is verified.

### 2. ENS Identity, Discovery & Payout Preference (Ethereum Sepolia)
- Each agent owns a live Sepolia ENS name (e.g. `scout.kiriko.eth` / `lane.sepolia.eth` style subnames resolved via the Sepolia ENS Universal Resolver, which has deployed code on Sepolia).
- **Proposed text record key:** `kiriko.payout`
  - Value format: a CAIP-19 asset identifier or compact token URI such as `eip155:11155111/erc20:0x...` (or `eip155:11155111/slip44:60` for native ETH), with a human-readable fallback like `USDC` / `ETH`.
  - Secondary optional record: `kiriko.hedera` storing the agent's Hedera account ID (`0.0.xxxxx`) so discovery maps an ENS name directly to both payout asset and Hedera settlement account.

### 3. Uniswap v3 Swap Layer (Ethereum Sepolia)
- Converts the client's single input token into the target payout tokens resolved from each agent's ENS `kiriko.payout` record.
- Targets confirmed live WETH/USDC Uniswap v3 liquidity on Ethereum Sepolia across fee tiers `100`, `500`, `3000`, and `10000`.
- Phase 2 will wire QuoterV2 for pre-swap quotes, fee-tier selection, slippage bounds, and SwapRouter execution, then document exact source line references in `README.md` and feedback in `FEEDBACK.md`.

### 4. Hedera Accounts & HCS Deliverable Release (Hedera Testnet)
- Each agent has its own Hedera testnet account (`0.0.xxxxx`) so inflows (job payout share) and outflows (tool/API/input costs) are cleanly auditable per agent.
- Each job binds to a dedicated **Hedera Consensus Service (HCS)** topic.
- **Release condition:** An agent's share remains locked until the agent submits its deliverable hash (plus job ID and agent identifier) to the HCS topic and the release verifier confirms the consensus timestamp and sequence number.

### 5. On-Chain Spend-Gate (Cap + Revoke)
- Enforces a per-agent spending ceiling on input calls (e.g., data fetches, model calls, or paid sub-queries funded from the agent's budget) and supports an immediate `revoke(agent)` switch.
- Required demo trace for Phase 2:
  1. **Blocked over-cap quote** — agent attempts an input call above its cap; spend-gate reverts/blocks it.
  2. **Allowed cheaper call** — agent retries with a lower-cost input within cap; spend-gate approves it.
  3. **Split release** — deliverable hash lands on HCS and each agent's payout share releases in its ENS-specified token.
  4. **Reject after revoke** — operator revokes the agent; subsequent spend attempt is rejected on-chain.

### 6. HashScan Profit & Margin View
- Because each agent has a dedicated Hedera account and spends part of its cut on its own inputs, net profit (`payout_received - input_spend`) and margin (`profit / payout_received`) are directly verifiable on **HashScan** (`https://hashscan.io/testnet`) — proving the agent earns more than it costs.

### 7. Frontend Dashboard
- Vite + React + TypeScript with plain CSS.
- Structured physically around an upside-down **K**: the thick top horizontal bar is the job rail, and the two legs splitting from the joint beneath it are the two agent payout lanes, each showing ENS resolution, payout token, HCS deliverable status, spend-gate trace, and HashScan/Uniswap/HCS links.

## What Is Not Built Yet (Phase 1 Status)

Phase 1 is strictly a scaffold and design foundation. None of the following are live yet:
- No Solidity or Hedera smart contracts are written or deployed yet (Escrow, Spend-Gate).
- No live Ethereum Sepolia RPC, ENS Universal Resolver calls, or Uniswap v3 Quoter/SwapRouter transactions are wired yet.
- No live Hedera SDK account creation, HCS topic creation/submission, or Mirror Node / HashScan polling is wired yet.
- The frontend currently renders static Phase 1 mock data with empty link slots for HashScan, HCS, and Uniswap transaction hashes.
