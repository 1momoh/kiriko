# Kiriko

**Play a clumsy raccoon in an oversized trench coat and mask.** Duck behind cover, toss donuts to distract guards, grab the case, and reach the exit before the alarm runs out.

Your AI helper can unlock shortcuts, sell smoke bombs, or offer a paid escape mid-chase — under a strict on-chain spending limit you control, with a big **FIRE** button if it tries to overcharge you.

No wallet, no account, and no private keys in the browser.

![Kiriko title card](docs/screenshots/kiriko-title.png)

![A guard spots the raccoon: the flashlight cone turns red, the goal is top left, the sprint bar is bottom left](docs/screenshots/kiriko-gameplay-chase.png)

| Busted card | Win card | Guard patrol loop |
| --- | --- | --- |
| ![Busted card](docs/screenshots/kiriko-busted.png) | ![Win card](docs/screenshots/kiriko-win.png) | ![Guard patrol loop](docs/screenshots/kiriko-guard-patrol.png) |

---

## Quick start

```bash
npm install
npm run dev
```

- Opens the 2D **Kiriko** arcade game at `http://localhost:5173` and starts the local payment backend at `http://localhost:8787`.
- With `.env` on the server machine, shortcut doors, smoke bombs, and chase escapes run **live on Sepolia + Hedera Testnet**.
- Without `.env`, Kiriko automatically runs in clearly labelled **Practice mode** while displaying live recorded testnet receipts in **For judges**.

To verify the repository and live testnet contracts:

```bash
npm run verify
npm run build
```

See [JUDGES.md](JUDGES.md) for the 5-minute no-wallet judge walkthrough.

---

## Gameplay highlights

- **Goal line, always on screen:** The top-left box tells you the next step ("1. Reach the shortcut door", "2. Grab the loot", "3. Get to the exit") with the room and your score.
- **Guards walk a loop:** Each guard walks around the lobby past the crates, stops to look left and right, and changes the loop a little every lap. The flashlight cone turns the way the guard walks. It is a soft yellow wedge that turns red while the guard sees you, and crates block it. No guard walks near where you start.
- **Chase & hide (no instant restart):** Getting spotted starts a 6-second chase window. Duck behind crates to break line of sight and shake the guard (`"You got away."`), sprint away, or trigger a paid escape from your AI helper.
- **Sprint (`Shift`):** A small bar bottom-left drains while you sprint and refills when you walk.
- **Donuts (click or `F`):** Pick up donuts in the lobby and click where you want to throw one (or press `F` to throw ahead of you). A guard walks over and stops to eat it (`"The guard stopped for a donut."`).
- **Busted and win cards:** One big Retry button (or press `R`) shows your loot, money spent, and room reached.
- **Smoke bomb (`B` to buy, `G` to use):** Buy a smoke bomb from the AI helper through the same live ENS + Uniswap + Hedera spend-gate path. Deploy it to break chases or block guard vision cones.
- **Two rooms, one shared alarm timer:** Room 1 (Lobby) → Room 2 (Laser room). Grab the case and reach the exit before the clock hits zero.

---

## How the game uses all three sponsor rails

| Sponsor rail | Why it is necessary in gameplay (not decoration) | Live contract / proof |
| --- | --- | --- |
| **ENS (Sepolia ENSv2)** | Shortcut doors, smoke bombs, and paid chase escapes pay **only** the address and token read live from `kirikoscout.eth` (`kiriko.payout = eip155:11155111/slip44:60` -> ETH to `0x4A565457fC12Fd8742cD2095369587E5ae8ec60e`). | [ENSv2 Resolver](https://sepolia.etherscan.io/address/0x394D97E21E5aFb3f43cbA7b9C7DEa0a45919b00C) |
| **Uniswap v3 (Sepolia)** | Converts the pre-funded guest session's USDC into ETH **before** opening the shortcut door, delivering a smoke bomb, or resolving a paid chase escape. The live `QuoterV2` quote sets the rate. | [Door Swap `0x869b…38c0`](https://sepolia.etherscan.io/tx/0x869b2a53bd23dad6a3ae6ccb82899b874faf1be3ca70458866ba37681dfa38c0) · [Smoke Swap `0xde02…552b`](https://sepolia.etherscan.io/tx/0xde02a3f988144aaa42f06658ced584ed3c61e53e8d80b58c0903e9e37622552b) |
| **Hedera Spend-Gate + HCS** | Approves fair fees (`$1.50` door, `$1.20` smoke bomb), **blocks** Room 2's `$6.50` overcharge (`OverspendBlocked`), stamps receipts & refusals on HCS, and honors **FIRE** via on-chain `revoke()`. | [Spend-Gate `0.0.11720604`](https://hashscan.io/testnet/contract/0.0.11720604) · [HCS `0.0.11720140`](https://hashscan.io/testnet/topic/0.0.11720140) |

---

## Claims table & live verification

| Claim | Status | Verification |
| --- | --- | --- |
| Two-room 2D stealth arcade game with raccoon, chase/cover, donuts, and smoke bomb | **Real** | Play via `npm run dev` (`src/game/engine.ts`) |
| Payments go only to live Sepolia ENS `kirikoscout.eth` record | **Real** | `server/chain.mjs` reads `resolver.addr` + `resolver.text("kiriko.payout")` live before every charge |
| Uniswap v3 converts USDC -> ETH before Room 1 door opens | **Real (Sepolia)** | [Swap `0x869b…38c0`](https://sepolia.etherscan.io/tx/0x869b2a53bd23dad6a3ae6ccb82899b874faf1be3ca70458866ba37681dfa38c0) + [ETH payout `0x9ea5…012b`](https://sepolia.etherscan.io/tx/0x9ea5c7cb0b27abee452072d0c4e41bc5e652fdfd86a82680861aef80fa68012b) |
| Paid smoke bomb via ENS + Uniswap + Hedera spend-gate + HCS | **Real (Sepolia + Hedera)** | [Swap `0xde02…552b`](https://sepolia.etherscan.io/tx/0xde02a3f988144aaa42f06658ced584ed3c61e53e8d80b58c0903e9e37622552b) + [ETH payout `0xe562…e9f6`](https://sepolia.etherscan.io/tx/0xe562eef1989efc47bbe5a8f7c0b78e9479d1f1bc632465b48889e70ec67de9f6) + HCS seq `8` |
| Hedera spend-gate blocks Room 2 overcharge & stamps HCS | **Real (Hedera Testnet)** | [OverspendBlocked `0x0fce…0938`](https://hashscan.io/testnet/transaction/0x0fce7e84daae08b2fbeaab2fb8c67d75f86ff86fd08c9c7ef909acace75a0938) + HCS seq `6` |
| FIRE revokes helper on-chain & stamps HCS | **Real (Hedera Testnet)** | [Revoked `0xf476…3227`](https://hashscan.io/testnet/transaction/0xf4766f5df1e690ab870c541cb508f644382545879b0a849dee03ec0e02663227) + HCS seq `7` |
| No keys in the browser | **Real** | All signing stays in `server/chain.mjs`; browser calls `/api/*` only |
| Preserved 120 USDC job evidence | **Real** | `docs/live/job-120.json` & `docs/live/ens-records.json` untouched |

---

## Trust model, real vs simulated, and honest limits

- **Trust model:** Guest mode uses an operator-funded testnet backend (`server/index.mjs`) so judges never connect a wallet or risk personal keys. In production, the player's own smart account or session key would act as the `KirikoSpendGate` operator.
- **Real vs simulated:**
  - **Real:** Hedera `KirikoSpendGate` (`0.0.11720604`), Hedera HCS topic (`0.0.11720140`), Sepolia ENSv2 resolver (`0x394D97E21E5aFb3f43cbA7b9C7DEa0a45919b00C`), Sepolia Uniswap v3 `QuoterV2` + `SwapRouter02`, and ETH payouts to `kirikoscout.eth`.
  - **Simulated / local:** The AI fixer policy (`src/game/fixerAi.ts`) is a deterministic local rule engine (no external LLM latency during 60fps gameplay), and **Practice mode** simulates spend-gate responses locally if the backend is offline.
- **Honest limits:** Testnet only (Sepolia + Hedera Testnet). Live on-chain charges take ~15–25 seconds while Sepolia and Hedera confirm transactions (the game pauses the chase timer while a live charge confirms). Helper Town (the earlier 3D prototype) is archived under `archive/helper-town/`.

---

## AI disclosure (per file)

| Files | AI assistant / tool | Role |
| --- | --- | --- |
| `docs/game/ART-DIRECTION.md`, `public/game/*.png` | Codex | 2D art direction (raccoon in trench coat, sketchy ink style), tile layouts, palette, 1×/2× sprites, Kiriko title PNG |
| `server/chain.mjs`, `server/index.mjs`, `scripts/dev.mjs` | Gemini 4 Neon | Local testnet payment backend (Hedera Spend-Gate, HCS, Sepolia ENS, Uniswap v3 for doors, smoke bombs, chase escapes) |
| `src/game/engine.ts`, `src/game/fixerAi.ts`, `src/game/api.ts`, `src/game/sound.ts`, `src/game/types.ts` | Gemini 4 Neon | 2D canvas arcade engine (chase/cover, donuts, smoke bombs, lasers, vision cones, AI fixer policy, Web Audio) |
| `src/App.tsx`, `src/styles.css`, `src/components/JudgeDrawer.tsx`, `index.html` | Gemini 4 Neon | Game-first React shell, plain-English HUD, fixed FIRE control, For judges drawer |
| `docs/game/STATUS.md`, `JUDGES.md`, `README.md`, `scripts/verify.mjs`, `docs/ai/game-pivot-and-backend-pass.md` | Gemini 4 Neon | Playbook documentation, status report, automated verification checks |
| `contracts/KirikoSpendGate.sol`, `contracts/KirikoJob.sol`, `scripts/live/job-120.mjs`, `scripts/live/ens-payout-records.mjs`, `docs/brand/` | Earlier project passes (documented in `docs/ai/`) | Solidity contracts, 120 USDC live job scripts, Logo B brand assets |

See `docs/ai/` for full pass notes.

---

## License

MIT — see [LICENSE](LICENSE).
