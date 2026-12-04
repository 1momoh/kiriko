# Kiriko — Build Status (Friday 6:00 PM WAT Checkpoint)

## Checkpoint summary
**Status: READY.** Room 1 and Room 2 are playable locally with the clumsy raccoon in an oversized trench coat, chase-and-hide cover mechanics, mid-chase paid escape, lobby donuts, paid smoke bombs, Room 1 real shortcut-door payment, Room 2 overspend block + HCS stamp + on-chain `FIRE` revoke, and automatic Practice mode fallback when offline or running without `.env`.

## What is real (live testnet, verified end-to-end)
Every link below was produced by the local payment backend (`server/index.mjs` + `server/chain.mjs`) against Ethereum Sepolia and Hedera Testnet (recorded in `docs/live/game-sessions.json`):

### Session `kiriko-07cdde59` (Shortcut door, Room 2 block, FIRE revoke)
- **Dedicated fixer registration ($5.00 cap on Hedera Spend-Gate `0.0.11720604`)**
  - Tx: `https://hashscan.io/testnet/transaction/0xa5b4e201d7ca4ae1b4372d3465c223f46a9e78712873d5f44c442ea75bf3b5e1`
  - Original 120 USDC job agents (`kirikoscout.eth`, `kirikoscribe.eth`) on `0.0.11720604` were not modified.
- **Room 1 — Paid shortcut door ($1.50 fair fee)**
  - Live Sepolia ENSv2 lookup (`kirikoscout.eth` on resolver `0x394D97E21E5aFb3f43cbA7b9C7DEa0a45919b00C`): `addr = 0x4A565457fC12Fd8742cD2095369587E5ae8ec60e`, `kiriko.payout = eip155:11155111/slip44:60` (ETH).
  - Hedera Spend-Gate `trySpend` (`Spent`): `https://hashscan.io/testnet/transaction/0xfe09353bf85f8e4f7386fbaf9fc8d8b348ff5f94246434d3f8567e9eabd06de2`
  - Sepolia Uniswap v3 `USDC -> WETH` swap (before door opens): `https://sepolia.etherscan.io/tx/0x869b2a53bd23dad6a3ae6ccb82899b874faf1be3ca70458866ba37681dfa38c0`
  - Sepolia ETH payout to `kirikoscout.eth`: `https://sepolia.etherscan.io/tx/0x9ea5c7cb0b27abee452072d0c4e41bc5e652fdfd86a82680861aef80fa68012b`
  - Hedera HCS door receipt (`0.0.11720140`, seq `5`): `https://hashscan.io/testnet/topic/0.0.11720140`
- **Room 2 — Fixer overcharge blocked ($6.50 > $3.50 remaining)**
  - Hedera Spend-Gate `trySpend` (`OverspendBlocked`): `https://hashscan.io/testnet/transaction/0x0fce7e84daae08b2fbeaab2fb8c67d75f86ff86fd08c9c7ef909acace75a0938`
  - Hedera HCS refusal stamp (`0.0.11720140`, seq `6`): `https://hashscan.io/testnet/topic/0.0.11720140`
- **Room 2 — FIRE (on-chain revoke)**
  - Hedera Spend-Gate `revoke` (`Revoked`): `https://hashscan.io/testnet/transaction/0xf4766f5df1e690ab870c541cb508f644382545879b0a849dee03ec0e02663227`
  - Hedera HCS revocation stamp (`0.0.11720140`, seq `7`): `https://hashscan.io/testnet/topic/0.0.11720140`

### Session `kiriko-31f457c8` (Paid smoke bomb from the AI fixer)
- **Fresh session registration ($5.00 cap):** `https://hashscan.io/testnet/transaction/0xec9a046dc2a0401e81eaa227e056943cf44a1f656ed26e9c7f0e4da89a9c2ae5`
- **Smoke bomb approved ($1.20):** `https://hashscan.io/testnet/transaction/0xa7f3e19cb7fb949938f1ec160b5e89e98dfa0cfdc0dc9490b63f4fc83cb8effc`
- **Sepolia Uniswap v3 `USDC -> WETH` swap:** `https://sepolia.etherscan.io/tx/0xde02a3f988144aaa42f06658ced584ed3c61e53e8d80b58c0903e9e37622552b`
- **Sepolia ETH payout to `kirikoscout.eth`:** `https://sepolia.etherscan.io/tx/0xe562eef1989efc47bbe5a8f7c0b78e9479d1f1bc632465b48889e70ec67de9f6`
- **Hedera HCS smoke bomb receipt (`0.0.11720140`, seq `8`):** `https://hashscan.io/testnet/topic/0.0.11720140`

## What is practice / local simulation
- **Practice mode fallback**: When the backend is not running or `.env` is absent, the UI automatically labels itself **Practice mode** and runs the full two-room loop (raccoon, chase/cover, donuts, smoke bomb, shortcut door, FIRE) locally while exposing all real recorded testnet receipts in **For judges**.
- **AI fixer policy**: `src/game/fixerAi.ts` is a deterministic local decision engine reading live game state (guard chase, alarm clock, remaining spend-gate cap, live Sepolia Uniswap quote). The Hedera spend-gate — not the AI — decides whether money moves.
- **Helper Town (3D)**: Archived under `archive/helper-town/` (`src/town`, `public/town`, `docs/town`).

## Blockers / next steps
- None for the Friday 6:00 PM WAT checkpoint.
- New sketchy raccoon/donut/smoke-bomb/cover sprites in `public/game/` are loaded automatically by `src/game/engine.ts` with clean canvas fallbacks until any missing PNGs appear.
