# Kiriko

### ▶ Play it now: **https://kiriko.onrender.com**

[![CI](https://github.com/1momoh/kiriko/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/1momoh/kiriko/actions)

Kiriko shows a helper agent that can earn money but can never spend past a $5 limit you set, with every spend and refusal on Hedera, a findable ENS name, and Uniswap swaps.

Live on Sepolia and Hedera testnet, no wallet and no sign-up. (It runs on a free host: the first load after a quiet spell can take up to a minute. A ping every 10 minutes keeps it awake.) Prefer to run it yourself? See [Quick start](#quick-start).

**Play a clumsy raccoon in an oversized trench coat and mask.** Duck behind cover, toss donuts to distract guards, grab the case, and reach the exit before the alarm runs out.

Your AI helper can unlock shortcuts, sell smoke bombs, or offer a paid escape mid-chase — under a strict on-chain spending limit you control, with a big **FIRE** button if it tries to overcharge you.

No wallet, no account, and no private keys in the browser.

**The one mechanism:** the helper can only *ask* for money. A Hedera contract with a $5 limit decides, and the money can only go to the address in the helper's ENS name.

**Why it matters:** an agent with a wallet and no hard limit can be talked out of its money. In November 2024 a player tricked the agent Freysa into sending its whole $47,000 prize pool with one clever message ([The Block](https://www.theblock.co/news/business/2024-11-29-human-player-outwits-freysa-ai-agent-in-47000-crypto-challenge-328747), [Cointelegraph](https://cointelegraph.com/news/crypto-user-convinced-ai-bot-transfer-47k)). In Kiriko, no message can do that: the limit lives in a contract, not in the prompt, and you can fire the helper at any time.

![Kiriko title card](docs/screenshots/kiriko-title.png)

![Kiriko on a phone: the playfield fills the width, a one-row top bar, a move pad, and Sprint, Toss and Open buttons](docs/screenshots/kiriko-mobile.png)

![A guard spots the raccoon: the flashlight cone turns red, the goal is top left, the sprint bar is bottom left](docs/screenshots/kiriko-gameplay-chase.png)

| Busted card | Win card | Paused card |
| --- | --- | --- |
| ![Busted card](docs/screenshots/kiriko-busted.png) | ![Win card](docs/screenshots/kiriko-win.png) | ![Paused card](docs/screenshots/kiriko-paused.png) |

| Live: shortcut paid | Live: $6.50 grab refused | Guard patrol loop |
| --- | --- | --- |
| ![Live testnet: door paid](docs/screenshots/kiriko-live-door-paid.png) | ![Live testnet: overspend blocked](docs/screenshots/kiriko-live-overspend-blocked.png) | ![Guard patrol loop](docs/screenshots/kiriko-guard-patrol.png) |

---

## Quick start

```bash
npm install
npm run dev
```

- Opens the 2D **Kiriko** arcade game at `http://localhost:5173` and starts the local payment backend at `http://localhost:8787`.
- With `.env` on the server machine, shortcut doors, smoke bombs, and chase escapes run **live on Sepolia + Hedera Testnet**.
- Without `.env`, Kiriko automatically runs in clearly labelled **Practice mode** while displaying live recorded testnet receipts in **For judges**.

Needs Node 22.18 or newer (CI uses Node 24).

To verify the repository and live testnet contracts:

```bash
npm run verify   # expected last line: 12/12 passed (offline, the 5 network checks show SKIP: "7/12 passed (5 network skipped)")
npm test         # expected: pass 22, fail 0 (spend-gate contract, helper prices, budget/books math, charge input checks, music and effects prefs)
npm run build    # expected: "✓ built"
```

See [JUDGES.md](JUDGES.md) for the 5-minute no-wallet judge walkthrough.

---

## Gameplay highlights

- **Goal line, always on screen:** The top-left box tells you the next step ("1. Reach the shortcut door", "2. Grab the loot", "3. Get to the exit") with the room and your score.
- **Guards walk a loop:** Each guard walks around the lobby past the crates, stops to look left and right, and changes the loop a little every lap. The flashlight cone turns the way the guard walks. It is a soft yellow wedge that turns red while the guard sees you, and crates block it. No guard walks near where you start.
- **Chase & hide (no instant restart):** Getting spotted starts a 6-second chase window. Duck behind crates to break line of sight and shake the guard (`"You got away."`), sprint away, or trigger a paid escape from your helper.
- **Sprint (`Shift`):** A small bar bottom-left drains while you sprint and refills when you walk.
- **Donuts (click or `F`):** Pick up donuts in the lobby and click where you want to throw one (or press `F` to throw ahead of you). A guard walks over and stops to eat it (`"The guard stopped for a donut."`).
- **Pause (`P`, `Esc`, or the Pause pill):** Freezes the alarm clock, the guards, and the chase timer. A cream "Paused" card offers Resume and Restart. The game also pauses if you switch tabs.
- **Background music:** A quiet, looping "tiptoe" heist tune. It starts after your first click (browser rule) and pauses with the game. The Music pill (or `M`) turns it off; sound effects have their own Effects pill. Add `?music=off` to the URL to start with music off (handy for a screen recording). See "Music source and licence" below.
- **Helper name and budget:** The `kirikoscout.eth` name tag floats above the helper. The live budget meter shows `$X left of $5.00`, with the amount left updating as you spend.
- **Action pills:** Every action at the bottom reads like a plain sentence: a verb chip, then the rest of the sentence, then its key. Actions you can't use yet stay faded and say why ("No donuts yet. Pick one up off the floor"). The helper talks in a speech bubble from `kirikoscout.eth`, and its paid offer sits inside the bubble.
- **Busted and win cards:** One big Retry button (or press `R`) shows your loot, money spent, and room reached.
- **Smoke bomb (`B` to buy, `G` to use):** Buy a smoke bomb from the helper through the same live ENS + Uniswap + Hedera spend-gate path. Deploy it to break chases or block guard vision cones.
- **Two rooms, one shared alarm timer:** Room 1 (Lobby) → Room 2 (Laser room). Grab the case and reach the exit before the clock hits zero.

---

## Who pays the helper

Players pay `kirikoscout.eth` for shortcuts, smoke bombs, and chase escapes. The helper earns its fees from player purchases. For the demo, I fund a testnet wallet that pays on behalf of judges. In real play, each player would pay from their own wallet.

HCS topic `0.0.11720140` records each fee as both helper revenue and a player cost. [View the topic on HashScan](https://hashscan.io/testnet/topic/0.0.11720140). I recorded network fees in the [live run notes](docs/live/live-test-2026-12-04.md#costs-and-balances).

---

## Live testnet run (4 Dec 2026)

I played two full runs in **Live testnet** mode in Chrome (Playwright on my Mac), with the backend on `:8787` in live mode. Each run paid the room 1 shortcut, swapped on Uniswap and paid `kirikoscout.eth`, tried the room 2 bypass (blocked as an overspend), and fired the helper. Every step wrote to HCS topic `0.0.11720140`. The browser console showed no errors. All receipts are in [docs/live/live-test-2026-12-04.md](docs/live/live-test-2026-12-04.md).

| Step (run 2, session `kiriko-64742ce5`) | Receipt |
| --- | --- |
| $5.00 spend limit registered (Hedera) | [0xa4de…bef9](https://hashscan.io/testnet/transaction/0xa4de10a09ab9b39dc0cea199099c7bd0201f4b30b902f9c9ec6547729e4fbef9) |
| Room 1 shortcut: $1.50 approved by spend-gate (`Spent`) | [0x35bf…0481](https://hashscan.io/testnet/transaction/0x35bfd0caa148a5fdf45a6f698635b68efc6f6700e046929640b8d6311e370481) |
| Uniswap v3 swap USDC → ETH (Sepolia) | [0xba9a…db50](https://sepolia.etherscan.io/tx/0xba9a240464d7e24d9b2ad5154bea4764d40785b4ee3a94ab337eb3297106db50) |
| ETH payout to `kirikoscout.eth` (Sepolia) | [0x431e…50be](https://sepolia.etherscan.io/tx/0x431e95b33b8de4644c630f95cf2ab096578d6b9b781eaf6106047cc0e57e50be) |
| HCS stamp: shortcut paid | [seq 15](https://hashscan.io/testnet/topic/0.0.11720140) |
| Room 2 $6.50 bypass blocked (`OverspendBlocked`) | [0xc108…185b](https://hashscan.io/testnet/transaction/0xc10894dc8bc5bd86bb1864ae6f3723da729d372209f4bd9b752e65faf0c2185b) |
| HCS stamp: refusal | [seq 16](https://hashscan.io/testnet/topic/0.0.11720140) |
| FIRE: helper revoked on-chain | [0x954d…9ce4](https://hashscan.io/testnet/transaction/0x954dbb45696db3df6404be3c70a497f136b6716446f327394fd76b4096399ce4) |
| HCS stamp: helper fired | [seq 17](https://hashscan.io/testnet/topic/0.0.11720140) |

---

## Judging criteria → evidence

See the [judge guide](JUDGES.md#claims-and-proof) for claim-by-claim implementation and on-chain proof.

| Criterion | Evidence |
| --- | --- |
| Technicality | Two live testnet runs on 4 Dec, with Hedera spend-gate, HCS, ENS lookup, Uniswap swap and payout ([docs/live/live-test-2026-12-04.md](docs/live/live-test-2026-12-04.md)); `npm run verify`, `npm test`, CI |
| Originality | The paid helper is a character in a stealth game. Its greed (the room 2 overcharge) is a game moment, and the chain refuses it |
| Practicality | The same pattern (agent asks, contract decides, owner can fire) works for any agent that spends money. See the Freysa example above |
| UX | Goal line always on screen, sentence-style action pills, Busted/Paused/win cards, no wallet, Practice mode with no setup |
| Wow | A red flashlight cone, a $6.50 grab refused on Hedera in the middle of a heist, and a FIRE button that revokes on-chain |

## Prize tracks (3 partners)

| Partner | What in Kiriko fits the brief |
| --- | --- |
| **Hedera** ("an agent that earns more than it costs is a business") | The helper earns testnet fees ($1.50 shortcut, $1.20 smoke) under a $5 cap on spend-gate `0.0.11720604`. Its greedy $6.50 ask is refused on-chain, and FIRE revokes it. Every paid, refused and fired event goes to HCS `0.0.11720140`, so its books are public. The win card shows the helper's books (earned vs refused). Costs: one live run cost about 0.35 test HBAR plus about 0.0003 Sepolia ETH (gas and the 0.0000317 ETH payout together), and booked $1.50 in fees. On testnet these numbers show the flow, not a real profit ([live log](docs/live/live-test-2026-12-04.md#costs-and-balances)) |
| **ENS** ("a name, a reputation, and a place to be found") | Name: `kirikoscout.eth`. Place to be found: its `addr` and `kiriko.payout` records are read live before every charge, and money can only go there. Reputation: its `kiriko.hedera` record points to its Hedera account, where its HCS history of paid and refused charges lives |
| **Uniswap** | Every paid action swaps USDC → ETH on Sepolia v3 (QuoterV2 + SwapRouter02) *before* the door opens. The player's budget stays in a stable coin (USDC), so a $5 limit means $5. The helper says in its ENS record which token it wants paid in (`kiriko.payout`, now ETH). Uniswap is what lets the two differ: the payer keeps dollars, the agent gets its own token. Change the record to USDC and the swap is skipped. I submitted the Uniswap hackathon feedback form on 6 Dec 2026 and received the confirmation “Thanks for sharing your feedback.” [Feedback notes](FEEDBACK.md) |

## How the game uses all three sponsor rails

| Sponsor rail | Why it is necessary in gameplay (not decoration) | Live contract / proof |
| --- | --- | --- |
| **ENS (Sepolia ENSv2)** | Shortcut doors, smoke bombs, and paid chase escapes pay **only** the address and token read live from `kirikoscout.eth` (`kiriko.payout = eip155:11155111/slip44:60` -> ETH to `0x4A565457fC12Fd8742cD2095369587E5ae8ec60e`). | [ENSv2 Resolver](https://sepolia.etherscan.io/address/0x394D97E21E5aFb3f43cbA7b9C7DEa0a45919b00C) |
| **Uniswap v3 (Sepolia)** | Converts the pre-funded guest session's USDC into ETH **before** opening the shortcut door, delivering a smoke bomb, or resolving a paid chase escape. The live `QuoterV2` quote sets the rate. | [Door Swap `0x869b…38c0`](https://sepolia.etherscan.io/tx/0x869b2a53bd23dad6a3ae6ccb82899b874faf1be3ca70458866ba37681dfa38c0) · [Smoke Swap `0xde02…552b`](https://sepolia.etherscan.io/tx/0xde02a3f988144aaa42f06658ced584ed3c61e53e8d80b58c0903e9e37622552b) |
| **Hedera Spend-Gate + HCS** | Approves fair fees (`$1.50` door, `$1.20` smoke bomb), **blocks** Room 2's `$6.50` overcharge (`OverspendBlocked`), stamps receipts & refusals on HCS, and honors **FIRE** via on-chain `revoke()`. | [Spend-Gate `0.0.11720604`](https://hashscan.io/testnet/contract/0.0.11720604) · [HCS `0.0.11720140`](https://hashscan.io/testnet/topic/0.0.11720140) |

---

## Agent identity

Hedera **HCS-14** (Universal Agent ID) gives an agent one portable, verifiable on-chain identifier (UAID) that links its account, profile, and public history across chains and registries.

- **Helper UAID (HCS-14):** `uaid:aid:71MYM4NB2xwyVoTtp7pkJYHiVQ58TzhWNcDp1kv6caYZgJ7h18xueLLbAjyFZ5whjG;uid=0.0.11720140@0.0.11720138;registry=hol;proto=hcs-10;nativeId=hedera:testnet:0.0.11720138;domain=kirikoscout.eth`
- **HCS-11 profile topic (Hedera Testnet):** [0.0.11764058](https://hashscan.io/testnet/topic/0.0.11764058) ([create tx](https://hashscan.io/testnet/transaction/0.0.11702749-1796568889-356558875) · [profile tx](https://hashscan.io/testnet/transaction/0.0.11702749-1796568893-876014793))
- **Ledger attestation on `0.0.11720140` (seq 35):** [HashScan tx](https://hashscan.io/testnet/transaction/0.0.11702749-1796568894-918631909)
- **Helper Hedera account:** [0.0.11720138](https://hashscan.io/testnet/account/0.0.11720138)
- **Sepolia ENS `agent-id` text record on `kirikoscout.eth`:** [Etherscan tx `0x3d7a…6d64`](https://sepolia.etherscan.io/tx/0x3d7a2ecca9b6de092a5f20a7ab4e71b17fc01a928229470b50c381d627c56d64)
- **Script & saved record:** `npm run identity` (`scripts/agent-identity.mjs` using `@hashgraphonline/standards-sdk` → [`docs/live/agent-identity.json`](docs/live/agent-identity.json))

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

- **Trust model:** Guest mode uses an operator-funded testnet backend (`server/index.mjs`) so judges never connect a wallet or risk personal keys. In production, the player's own smart account or session key would act as the `KirikoSpendGate` operator. The server sets the $5 limit itself (the browser cannot pick it), refuses charges for an unknown run (404), checks every charge's room, purpose and amount (`server/validate.mjs`), and limits new runs per visitor. The spend-gate contract enforces the limit on-chain either way.
- **Real vs simulated:**
  - **Real:** Hedera `KirikoSpendGate` (`0.0.11720604`), Hedera HCS topic (`0.0.11720140`), Sepolia ENSv2 resolver (`0x394D97E21E5aFb3f43cbA7b9C7DEa0a45919b00C`), Sepolia Uniswap v3 `QuoterV2` + `SwapRouter02`, and ETH payouts to `kirikoscout.eth`.
  - **Simulated / local:** The helper rules (`src/game/fixerAi.ts`) is a deterministic local rule engine (no external LLM latency during 60fps gameplay), and **Practice mode** simulates spend-gate responses locally if the backend is offline.
- **Honest limits:** Testnet only (Sepolia + Hedera Testnet). A live paid door takes about 45–60 seconds while Hedera, Uniswap, the payout and HCS confirm; a refusal or FIRE takes about 10 seconds. The game freezes the alarm clock and guards while it waits. The spend-gate contract is unit-tested in an in-memory EVM (`tests/spendGate.test.mjs`: allow, block overspend, refuse after revoke, operator only) and was also checked by the live runs above. The game is hosted on Render's free plan (one service serves the game and the payment backend; the operator key lives only in that service's environment and never reaches the browser). Free hosting can sleep, so the first load may take up to a minute. A payment that fails after the limit is charged is finished on the next try and is never charged twice. Pending payments live in memory, so a server restart can drop a payment that's still in flight. The demo video is not recorded yet. Helper Town (the earlier 3D prototype) is archived under `archive/helper-town/`.

---

## Music source and licence

The background music is self-made. There is no audio file and no sample: `HeistMusic` in `src/game/sound.ts` plays every note live with the browser's Web Audio API (a walking bass line in D minor, a few high plucks, and a soft hi-hat). It is covered by this repo's MIT licence, so there is nothing else to credit or license. It was written for Kiriko during the hackathon (see the tool disclosure below).

---

## Tool disclosure (per file)

| Files | Tool | Role |
| --- | --- | --- |
| `docs/game/ART-DIRECTION.md`, `public/game/*.png` | Codex | 2D art direction (raccoon in trench coat, sketchy ink style), tile layouts, palette, 1×/2× sprites, Kiriko title PNG |
| `server/chain.mjs`, `server/index.mjs`, `scripts/dev.mjs` | Gemini 4 Neon | Local testnet payment backend (Hedera Spend-Gate, HCS, Sepolia ENS, Uniswap v3 for doors, smoke bombs, chase escapes) |
| `src/game/engine.ts`, `src/game/fixerAi.ts`, `src/game/api.ts`, `src/game/sound.ts`, `src/game/types.ts` | Gemini 4 Neon | 2D canvas arcade engine (chase/cover, donuts, smoke bombs, lasers, vision cones, helper rules, Web Audio) |
| `src/App.tsx`, `src/styles.css`, `src/components/JudgeDrawer.tsx`, `index.html` | Gemini 4 Neon | Game-first React shell, plain-English HUD, fixed FIRE control, For judges drawer |
| `docs/game/STATUS.md`, `JUDGES.md`, `README.md`, `scripts/verify.mjs`, `docs/ai/game-pivot-and-backend-pass.md` | Gemini 4 Neon | Playbook documentation, status report, automated verification checks |
| `contracts/KirikoSpendGate.sol`, `contracts/KirikoJob.sol`, `scripts/live/job-120.mjs`, `scripts/live/ens-payout-records.mjs`, `docs/brand/` | Earlier project passes (documented in `docs/ai/`) | Solidity contracts, 120 USDC live job scripts, Logo B brand assets |
| `src/game/engine.ts` (guard patrol loops, sprint, click-to-throw, red cones, goal line, pause), `src/game/sound.ts` (`HeistMusic`), `src/App.tsx`, `src/components/ActionPill.tsx`, `src/styles.css`, `index.html`, `server/chain.mjs` (room 2 blocked message), `server/validate.mjs`, `tests/*` | Grok Bot | Gameplay and UI pass on 4 Dec: cream look, action pills, Busted/win/Paused cards, music, live testnet test runs. Notes in `docs/ai/ui-pass-2026-12-04.md` |
| `docs/audits/*` | Codex, Gemini, DeepSeek | Review only. Scores and reasons from each auditor, kept as written |

See `docs/ai/` for full pass notes.

---

## License

MIT — see [LICENSE](LICENSE).
