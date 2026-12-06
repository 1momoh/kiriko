# Kiriko — Judge Guide (5-Minute Verification, No Wallet Needed)

**▶ Play it now: https://kiriko.onrender.com** (live testnet, no wallet; the first load after a quiet spell can take up to a minute)

Kiriko shows a helper agent that can earn money but can never spend past a $5 limit you set, with every spend and refusal on Hedera, a findable ENS name, and Uniswap swaps.

**Product name:** Kiriko  
**What it is:** A 2D stealth arcade game starring a clumsy raccoon in an oversized trench coat and mask. Duck behind cover, toss donuts to distract guards, buy a smoke bomb or unlock shortcuts from an AI helper under a live on-chain spending limit — and hit **FIRE** if it tries to overcharge you.

Judges do **not** need a wallet, testnet funds, private keys, or an account.

---

## 1. Run automated checks (30 seconds)

```bash
npm install
npm run verify
npm test
npm run build
```

Needs Node 22.18 or newer. The same setup in machine-readable form: [`docs/judge-setup.json`](docs/judge-setup.json).

`npm run verify` runs local structural, naming, and safety checks plus optional read-only network checks against Hedera Testnet Mirror Node and Ethereum Sepolia public RPC.

`npm run verify` reports `12/12 passed` when all checks succeed. If all five optional network checks are skipped, it reports `7/12 passed (5 network skipped)` and exits 0. `npm test` should report `pass 22` and `fail 0`. `npm run build` ends with `✓ built`.

---

## 2. Play Kiriko locally (2 minutes)

```bash
npm run dev
```

This starts both the local payment backend (`http://localhost:8787`) and the Vite app (`http://localhost:5173`).

- **With `.env` configured (operator machine / hosted backend):** The top badge shows **Live testnet**. Shortcut door payments, smoke bomb buys, paid chase escapes, overcharge blocks, HCS stamps, and **FIRE** revokes execute on real Sepolia + Hedera testnets.
- **Without `.env` (clean clone on a judge's laptop):** The top badge automatically shows **Practice mode**. The full two-room game is immediately playable, and **For judges** shows the live recorded testnet receipts.

### Controls
- **WASD / Arrow keys** — Move
- **E / Space** — Pay & open shortcut door or take stairs
- **Shift** — Sprint (small bar bottom-left drains, then refills)
- **Mouse click** — Throw a donut where you click (**F** throws ahead of you). It distracts a patrolling or chasing guard
- **B** — Buy a smoke bomb from the helper (`$1.20`, real on-chain charge)
- **G** — Use smoke bomb (breaks chases and blocks guard vision cones)
- **X** (or Alarm Red **FIRE** button) — Fire the helper (on-chain `revoke`)
- **R** — Retry (also the big Retry button on the Busted card)
- **P / Esc** — Pause and resume (freezes the alarm, guards and chase timer) · **M** — Music on / off (sound effects have their own Effects pill)

### What to watch in the two-room loop
1. **Room 1 (Lobby):**
   - **Chase & hide:** If the guard spots the raccoon, a 6-second chase starts (`"A guard is chasing you. Hide!"`). Duck behind crates or counters to break line of sight (`"You got away."`), or use the fixer's mid-chase **paid escape**.
   - **Donuts:** Grab a donut in the lobby, then click where to throw it (or press **F**) (`"Toss a donut"`). The guard walks over and pauses to eat it (`"The guard stopped for a donut."`).
   - **Smoke bomb:** Press **B** (or click **Buy smoke**) to buy a smoke bomb through the live ENS + Uniswap + Hedera spend-gate path; press **G** (`"Use smoke"`) to pop a smoke cloud that breaks chases and blocks vision cones.
   - **Shortcut door:** Approach the **SHORTCUT** door and press **E** (or click **Pay $1.50 & open shortcut**). The backend reads `kirikoscout.eth` live on Sepolia ENS, approves `$1.50` on Hedera Spend-Gate `0.0.11720604`, swaps `USDC -> ETH` on Sepolia Uniswap v3 *before* opening the door, pays the ENS address, stamps HCS `0.0.11720140`, and opens the door with a clickable receipt link.
2. **Room 2 (Laser room):**
   - The shared alarm timer keeps running. The helper sees the laser grid and demands an overcharge (`$6.50`, exceeding your remaining limit).
   - Trying the bypass triggers Hedera Spend-Gate `OverspendBlocked` + an HCS refusal stamp. No Uniswap swap occurs. The HUD says **"Charge blocked: over your limit. Fire the helper and grab the case yourself."**
   - Hit **FIRE** (`X` or the Alarm Red button) -> Hedera Spend-Gate `revoke()` turns off the helper's spend access on-chain + stamps HCS.
   - Weave through the alternating laser gaps, grab the **Case**, and reach the **EXIT** before the alarm runs out.

---

## Claims and proof

Run the [automated checks](#1-run-automated-checks-30-seconds) to verify the checkout.

| Prize claim | Status | Implementation | Public proof |
| --- | --- | --- | --- |
| Hedera Most Profitable Agent | **Real** testnet fees, $5 cap, refusals, and revocation. **Demo** economics with operator-funded testnet balances. | [Spend-gate operator, cap, spend, and FIRE](contracts/KirikoSpendGate.sol#L28-L64), [HCS and registration](server/chain.mjs#L298-L359), [approval and refusal](server/chain.mjs#L379-L466), [paid receipt](server/chain.mjs#L586-L618), [FIRE receipt](server/chain.mjs#L654-L695), [books calculation](src/game/budget.ts#L78-L101) and [display](src/App.tsx#L1012-L1038) | [Spend-gate](https://hashscan.io/testnet/contract/0.0.11720604), [HCS log](https://hashscan.io/testnet/topic/0.0.11720140), [run costs and balances](docs/live/live-test-2026-12-04.md#costs-and-balances), and the cap, approval, refusal, and FIRE receipts below. |
| ENS | **Real** Sepolia records and payouts for `kirikoscout.eth`. | [Read `addr`, `kiriko.payout`, and `kiriko.hedera`](server/chain.mjs#L211-L234), [resolve at charge time](server/chain.mjs#L374-L377), [pay the resolved address](server/chain.mjs#L525-L576) | [ENSv2 resolver](https://sepolia.etherscan.io/address/0x394D97E21E5aFb3f43cbA7b9C7DEa0a45919b00C), [ENS record receipts](docs/live/ens-records.json), and the ETH payouts below. |
| Uniswap | **Real** Sepolia v3 USDC → WETH swaps, followed by unwrapping and ETH payout. | [QuoterV2](server/chain.mjs#L236-L280), [SwapRouter02, unwrap, and payout](server/chain.mjs#L468-L557) | Shortcut and smoke bomb swap and payout receipts below. |
| Hedera and ENS agent identity | **Real** HCS-14 UAID, Hedera Testnet attestation, and Sepolia ENS `agent-id` text record. | [UAID, profile, and attestation](scripts/agent-identity.mjs#L224-L322), [ENS text record](scripts/agent-identity.mjs#L134-L200), [save public record](scripts/agent-identity.mjs#L327-L362) | [Profile, attestation, ENS transaction, and saved record](#4-agent-identity). |

### 3. Verify live testnet receipts (2 minutes)

Players pay `kirikoscout.eth` for shortcuts, smoke bombs, and chase escapes. The helper earns its fees from player purchases. For the demo, I fund a testnet wallet that pays on behalf of judges. In real play, each player would pay from their own wallet. HCS topic `0.0.11720140` records each fee as both helper revenue and a player cost.

All transactions below are public testnet proofs (also saved in `docs/live/game-sessions.json` and `docs/live/job-120.json`):

| Step | Network | Public Explorer Link |
| --- | --- | --- |
| Session 1 fixer registered (`$5.00` cap) | Hedera Testnet | https://hashscan.io/testnet/transaction/0xa5b4e201d7ca4ae1b4372d3465c223f46a9e78712873d5f44c442ea75bf3b5e1 |
| Room 1 shortcut approved (`$1.50`) | Hedera Testnet | https://hashscan.io/testnet/transaction/0xfe09353bf85f8e4f7386fbaf9fc8d8b348ff5f94246434d3f8567e9eabd06de2 |
| Room 1 shortcut Uniswap swap | Ethereum Sepolia | https://sepolia.etherscan.io/tx/0x869b2a53bd23dad6a3ae6ccb82899b874faf1be3ca70458866ba37681dfa38c0 |
| Room 1 shortcut ETH payout | Ethereum Sepolia | https://sepolia.etherscan.io/tx/0x9ea5c7cb0b27abee452072d0c4e41bc5e652fdfd86a82680861aef80fa68012b |
| Room 2 overcharge blocked (`$6.50`) | Hedera Testnet | https://hashscan.io/testnet/transaction/0x0fce7e84daae08b2fbeaab2fb8c67d75f86ff86fd08c9c7ef909acace75a0938 |
| Room 2 helper FIRED (`revoke`) | Hedera Testnet | https://hashscan.io/testnet/transaction/0xf4766f5df1e690ab870c541cb508f644382545879b0a849dee03ec0e02663227 |
| Session 2 smoke bomb approved (`$1.20`) | Hedera Testnet | https://hashscan.io/testnet/transaction/0xa7f3e19cb7fb949938f1ec160b5e89e98dfa0cfdc0dc9490b63f4fc83cb8effc |
| Session 2 smoke bomb Uniswap swap | Ethereum Sepolia | https://sepolia.etherscan.io/tx/0xde02a3f988144aaa42f06658ced584ed3c61e53e8d80b58c0903e9e37622552b |
| Session 2 smoke bomb ETH payout | Ethereum Sepolia | https://sepolia.etherscan.io/tx/0xe562eef1989efc47bbe5a8f7c0b78e9479d1f1bc632465b48889e70ec67de9f6 |
| HCS receipts (seq 5, 6, 7, 8) | Hedera Testnet | https://hashscan.io/testnet/topic/0.0.11720140 |

Preserved 120 USDC baseline job receipts remain intact in `docs/live/job-120.json` and `docs/live/ens-records.json`.

I submitted the Uniswap hackathon feedback form on 6 Dec 2026 and received the confirmation “Thanks for sharing your feedback.” [Feedback notes](FEEDBACK.md)

---

### 4. Agent identity

Hedera **HCS-14** (Universal Agent ID) gives an agent one portable, verifiable on-chain identifier (UAID) that links its account, profile, and public history across chains and registries.

- **Helper UAID (HCS-14):** `uaid:aid:71MYM4NB2xwyVoTtp7pkJYHiVQ58TzhWNcDp1kv6caYZgJ7h18xueLLbAjyFZ5whjG;uid=0.0.11720140@0.0.11720138;registry=hol;proto=hcs-10;nativeId=hedera:testnet:0.0.11720138;domain=kirikoscout.eth`
- **HCS-11 profile topic (Hedera Testnet):** https://hashscan.io/testnet/topic/0.0.11764058
- **Ledger attestation (`0.0.11720140`, seq 35):** https://hashscan.io/testnet/transaction/0.0.11702749-1796568894-918631909
- **Helper Hedera account:** https://hashscan.io/testnet/account/0.0.11720138
- **Sepolia ENS `agent-id` text record (`kirikoscout.eth`):** https://sepolia.etherscan.io/tx/0x3d7a2ecca9b6de092a5f20a7ab4e71b17fc01a928229470b50c381d627c56d64
- **Public record & idempotent script:** `docs/live/agent-identity.json` (`npm run identity` / `scripts/agent-identity.mjs` via `@hashgraphonline/standards-sdk`). Also shown in the **For judges** drawer.


### Known limits

- Live payments use Sepolia and Hedera Testnet only. The fees and costs demonstrate the payment flow using testnet funds.
- Practice mode simulates payments, refusals, and FIRE locally. The **For judges** drawer shows recorded live testnet receipts.
- Pending payments are held in server memory. A restart can drop an in-flight payment. [Pending payment handling](server/index.mjs#L276-L310)
