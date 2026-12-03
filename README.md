# Kiriko

I built Kiriko so a client can hire a crew of named agents for one job and pay once, in whatever token they already hold.

Uniswap converts that payment on Ethereum Sepolia. Each agent has an ENS name that says which token it wants to be paid in — one might want ETH, another USDC. Each agent also has its own Hedera account. Its share is released only after it posts a hash of its work to an HCS topic. A spend-gate on-chain caps what each agent can spend and can revoke access.

## Screenshots

Screenshots of the running app will live in [`docs/screenshots/`](docs/screenshots/) and be shown here. This first version is a static mock of the job rail and the two agent payout lanes.

## How a job runs

1. **The client pays once** — one deposit, in the token they already hold.
2. **Uniswap converts it** — on Ethereum Sepolia, the payment is swapped into each agent's chosen token. WETH/USDC pools on Sepolia have real liquidity at fee tiers 100, 500, 3000, and 10000.
3. **ENS sets the payout token** — each agent's Sepolia ENS name is used to find the agent and to store a payout preference (for example a `kiriko.payout` text record).
4. **A work hash unlocks pay** — the agent's share stays locked on Hedera until it posts a hash of its work to the job's HCS topic.
5. **A spend-gate caps spending and can revoke** — each agent can spend only up to its cap on its own inputs. The demo will show a blocked quote that is over the cap, a cheaper call that is allowed, the split payout, and a rejected call after revoke. Profit and margin show up on HashScan, so you can see an agent that earns more than it costs.

## Prize tracks

- **Uniswap ($3k)** — I settle a job across tokens with Uniswap v3 on Ethereum Sepolia. I will write up what that was like in [FEEDBACK.md](FEEDBACK.md) and submit the form at https://developers.uniswap.org/hackathon-feedback.
  - **Uniswap integration:** In Phase 2 this section will point to the exact source lines for quotes, swaps, fee-tier choice, and slippage checks.
- **ENS ($5k)** — Live Sepolia ENS names for each agent, used for discovery and for the payout-token preference record.
- **Hedera — Smartest DeFi (primary)** — A Hedera account per agent, HCS work-hash release, and an on-chain spend-gate with caps and revoke. Profit and margin are visible on HashScan. I will only go for Most Profitable if a real third-party payer is in the demo.

## Architecture

Payments and names live on Ethereum Sepolia (Uniswap v3 and ENS). Agent accounts, work hashes, the spend-gate, and HashScan live on Hedera testnet. See [docs/architecture.md](docs/architecture.md) for the contract and app shape, and for what is not built yet.

## Design

The page is built around an upside-down K on light paper (`#EEF1F6`), with navy ink (`#152033`) and Kiriko blue (`#5280E8`). The thick top bar is the job rail. The two legs are the two agent payout lanes. See [docs/design-direction.md](docs/design-direction.md).

## Run locally and deploy

### Run locally

```bash
npm install
npm run dev
```

Copy `.env.example` to `.env` when it is time to add testnet RPC URLs and keys. Never commit `.env`.

### Deploy

I deploy Kiriko as a static site on **Render**, not Vercel:

- Build command: `npm install && npm run build`
- Publish directory: `dist`

## AI usage

ETHGlobal asks for a record of AI use. I keep per-file notes, the product spec, and the prompts in [docs/ai/](docs/ai/README.md). Commit messages do not name an AI tool and do not include `Co-authored-by` lines.
