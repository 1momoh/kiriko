# Uniswap hackathon feedback

Form: https://developers.uniswap.org/hackathon-feedback

I submitted the Uniswap hackathon feedback form on 6 Dec 2026 and received the confirmation “Thanks for sharing your feedback.”

## What I used on Ethereum Sepolia

- Factory: `0x0227628f3F023bb0B980b67D528571c95c6DaC1c`
- SwapRouter02: `0x3bFA4769FB09eefC5a80d6E87c3B9C650f7Ae48E`
- QuoterV2: `0xEd1f6473345F45b75F8179591dd5bA1888cf2FB3`
- WETH: `0xfFf9976782d46CC05630D1f6eBAb18b2324d6B14`
- Circle USDC: `0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238`

## What worked

- QuoterV2 `quoteExactInputSingle` via `staticCall` returned a quote for `USDC → WETH` at fee **3000** first. I did not need to fall back to 500, 10000, or 100 for this size (66 USDC).
- SwapRouter02 `exactInputSingle` (no deadline field, unlike the older SwapRouter) filled the job swap with 1% slippage: [0x2b50…3265](https://sepolia.etherscan.io/tx/0x2b503b616760211381816f78cd43f0701e1b3d770bfc6ccff0790a23bfb53265) — 66 USDC in, 0.001392130679067377 WETH out, then unwrapped to ETH for Scout.
- An earlier separate pool test (`0.005 ETH → USDC`, also fee 3000) is [0xb81e…a957](https://sepolia.etherscan.io/tx/0xb81e27276b9d1a44e5150f20755958bbe6922238415c842c1b8226a8f022a957). That test is not the 120 USDC job swap.

## Friction

- Sepolia gas use was much higher than a mainnet mental model for small contract deploys (the job purse deploy used about 4.52 million gas at 1 gwei). Approves and releases also needed higher limits than 80,000. This is a Sepolia/tooling issue more than a Uniswap issue, but it made a tight job script fail twice before payouts landed.
- I had to keep the earlier 0.005 ETH test clearly labelled so it was not mistaken for the job payout.

## In the Kiriko game (4 Dec 2026)

- Every paid action (shortcut door, smoke bomb, chase escape) quotes with QuoterV2 `quoteExactInputSingle` (`server/chain.mjs`, `quoteDoorFee`) and swaps with SwapRouter02 `exactInputSingle` (`server/chain.mjs`, inside `executeDoorCharge`) before the door opens.
- Live game swaps: [0xa161…6155](https://sepolia.etherscan.io/tx/0xa1615bcef38bad917ad14e3d6bce0ae9d8ce3698547701e502258e28e7896155) and [0xba9a…db50](https://sepolia.etherscan.io/tx/0xba9a240464d7e24d9b2ad5154bea4764d40785b4ee3a94ab337eb3297106db50) (1.50 USDC → about 0.0000317 WETH, fee 3000).
- Friction: a full paid door takes about 45–50 seconds on Sepolia, because the swap, the unwrap and the payout each wait for a block. For a game, a quote-then-settle-later flow would feel faster.

## Where the job swap lives in this repo

- Script: `scripts/live/job-120.mjs`
- Recorded result: `docs/live/job-120.json`
- Dashboard copy: `src/mockJob.ts` (`uniswapTestTx`)
