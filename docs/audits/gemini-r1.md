### Overall Score: **7 / 10**

Kiriko is a genuinely playable, charming 2D stealth game with real Sepolia + Hedera testnet execution and a cohesive non-slop aesthetic. It is **not yet ready to ship** (`20/32` on the self-audit rubric vs. the `26/32` bar) mainly due to the missing demo video, no live hosted URL, stale pre-pivot docs, a clipped `FIRE` button during chases, and no unit/contract tests.

---

### Area Scores (0–10)

1. **Fun and playability — 7/10**
   - [engine.ts](file:///Users/a87/Projects/kiriko/src/game/engine.ts) implements a real 60fps stealth loop: patrolling guard with look-around pauses, 6s chase-and-hide window behind crates, stamina sprint, click/`F` donut distractions, smoke bombs, Room 2 alternating lasers, pause, and Web Audio music/SFX.
   - Held back by short scope (2 small rooms, 1 guard, 0 guards in Room 2), 45–50s live testnet tx waits mid-heist ([live-test-2026-12-04.md](file:///Users/a87/Projects/kiriko/docs/live/live-test-2026-12-04.md#L369)), stale green `"You got away."` banner under the red `"Busted!"` card ([kiriko-busted.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-busted.png)), and Practice mode still saying `"Charge blocked. Take the stairs."` in Room 2 ([App.tsx](file:///Users/a87/Projects/kiriko/src/App.tsx#L763)).

2. **The grandma rule — 7/10**
   - Strong plain-English UX: persistent top-left goal box (`1. Reach the shortcut door` → `2. Grab the loot` → `3. Get to the exit`), sentence-style action pills with disabled explanations, and zero wallet popups.
   - Leaks crypto jargon onto the main screen (`kirikoscout.eth`, `(0.000032 ETH live quote)`, `registered on Hedera`), shows `"$5.00 limit registered"` before the player even starts ([kiriko-title.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-title.png)), and clips the `Fire` button during a chase ([kiriko-gameplay-chase.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-gameplay-chase.png)).

3. **Visual polish — 8/10**
   - Free of generic purple/glassmorphism AI slop. Cohesive warm cream/gold/ink borders, wobbly hand-drawn corners, readable Atkinson Hyperlegible type, custom sketchy sprites, and radial flashlight cones.
   - Loses points for bottom-right HUD clipping during chase ([kiriko-gameplay-chase.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-gameplay-chase.png)), plain dark-slate floor tiles, stale win/busted HUD states, and leftover unused 3D deps (`three`, `@react-three/*`) in [package.json](file:///Users/a87/Projects/kiriko/package.json#L15-L22).

4. **Sponsor fit — 7/10**
   - **Hedera:** [KirikoSpendGate.sol](file:///Users/a87/Projects/kiriko/contracts/KirikoSpendGate.sol) (`0.0.11720604`) + HCS (`0.0.11720140`) enforce the `$5` cap, block Room 2's `$6.50` overcharge (`OverspendBlocked`), and execute `revoke()` on FIRE. Gap: the game UI never surfaces Hedera's *"earns more than it costs / business"* P&L angle, and the contract is an operator-checked accounting gate rather than holding escrow funds.
   - **ENS:** [chain.mjs](file:///Users/a87/Projects/kiriko/server/chain.mjs#L199-L222) resolves `kirikoscout.eth` live (`addr`, `kiriko.payout`, `kiriko.hedera`) before every charge and routes payouts strictly to that record. Gap: hardcoded name only — no agent discovery or reputation record.
   - **Uniswap:** Real Sepolia `QuoterV2` + `SwapRouter02` (`USDC -> WETH -> ETH`) runs *before* doors open or smoke bombs deliver. Gap: [FEEDBACK.md](file:///Users/a87/Projects/kiriko/FEEDBACK.md#L5) is **not submitted yet** and points to deleted/old pre-pivot files (`src/mockJob.ts`), and [README.md](file:///Users/a87/Projects/kiriko/README.md) lacks Uniswap source line pointers.

5. **ETHGlobal rules — 6/10**
   - **Pass:** 40 small, clean commits with no AI trailers; 3 partner prizes max; MIT [LICENSE](file:///Users/a87/Projects/kiriko/LICENSE); testnet-only; no keys in browser.
   - **Gaps:** Demo video (2–4 min, builder's voice) is **not recorded yet**; [README.md](file:///Users/a87/Projects/kiriko/README.md#L117-L129) has a broken Markdown table in AI disclosure (blank line at L126 splits it); [docs/ai/README.md](file:///Users/a87/Projects/kiriko/docs/ai/README.md#L296-L305) is stale (still lists the old dashboard, missing `server/*` and `src/game/*`); [FEEDBACK.md](file:///Users/a87/Projects/kiriko/FEEDBACK.md) form not submitted.

---

### Hackathon Playbook Self-Audit Rubric (**20 / 32** — below 26 ship bar; rows 1–6 have no 0s)

| # | Criterion | Score | Evidence / Gap |
| --- | --- | :---: | --- |
| 1 | Fresh clone runs using only README | 2 | `npm install && npm run dev` works out of the box in Practice mode. |
| 2 | Judge path <5 min, no wallet/key/account | 2 | [JUDGES.md](file:///Users/a87/Projects/kiriko/JUDGES.md) is clear, keyless, and under 5 min. |
| 3 | One-command verify + stated expected output | 1 | `npm run verify` passes `12/12`, but expected output is not stated in README or JUDGES.md. |
| 4 | Every README claim maps to check, code & test | 1 | Claims table exists, but zero unit tests; README says `15–25s` vs. `45–50s` in live test log. |
| 5 | Live deployment with explorer/tx links | 1 | Public explorer/tx links verified, but no live hosted web URL (Render deploy not done). |
| 6 | Compliance (licence, disclosures, no secrets, window) | 1 | Licence/window/no-secrets pass; broken README AI table + stale `docs/ai/README.md`. |
| 7 | One-sentence mechanism + real problem w/ evidence | 1 | Clear game pitch, but no cited real-world agent-payment problem statement. |
| 8 | Sponsor tech is necessary | 2 | ENS, Uniswap v3, and Hedera Spend-Gate/HCS all execute in [chain.mjs](file:///Users/a87/Projects/kiriko/server/chain.mjs). |
| 9 | Judging criteria mapped to evidence | 0 | Only exists in [RULES-NOTES.md](file:///Users/a87/Projects/kiriko/docs/RULES-NOTES.md#L268-L274), which is stale (old upside-down K dashboard). |
| 10 | Track fit shown per track | 1 | README shows 3 rails, but track-specific requirements in `RULES-NOTES.md` are stale. |
| 11 | Trust model / who holds which key | 2 | Documented in [README.md](file:///Users/a87/Projects/kiriko/README.md#L102) and enforced in `server/chain.mjs`. |
| 12 | Adversarial evidence (refusals w/ tx links) | 2 | Multiple live `OverspendBlocked` + `Revoked` tx hashes and HCS seq proofs. |
| 13 | Real vs simulated + honest limits | 2 | Clearly separated in README, `STATUS.md`, and `live-test-2026-12-04.md`. |
| 14 | Tests + CI | 1 | CI runs `verify` + `build` ([ci.yml](file:///Users/a87/Projects/kiriko/.github/workflows/ci.yml)), but zero unit/contract tests exist. |
| 15 | Machine-readable setup (`JUDGES.md`) | 1 | Good commands/ports, but stale Room 2 copy ([JUDGES.md](file:///Users/a87/Projects/kiriko/JUDGES.md#L52)), no expected verify output, and [.env.example](file:///Users/a87/Projects/kiriko/.env.example) var names don't match `server/chain.mjs`. |
| 16 | Demo video | 0 | Not recorded yet. |

---

### Top 5 Issues to Fix

1. **Record the 2–4 min demo video (builder's own voice) and deploy a live Render URL** — Add both links to [README.md](file:///Users/a87/Projects/kiriko/README.md) and [JUDGES.md](file:///Users/a87/Projects/kiriko/JUDGES.md) (fixes rubric rows 5 & 16 and ETHGlobal rules).
2. **Fix bottom HUD clipping during chase & stale end-card states** — In [styles.css](file:///Users/a87/Projects/kiriko/src/styles.css), constrain `.canvas-frame` / `.hud-bottom` spacing so the `Fire` pill and limit line never clip in [kiriko-gameplay-chase.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-gameplay-chase.png); in [engine.ts](file:///Users/a87/Projects/kiriko/src/game/engine.ts#L2713-L2738), clear `bannerText` on `caught`/`laser_hit`/`timeout`; in [App.tsx](file:///Users/a87/Projects/kiriko/src/App.tsx#L763), fix Practice mode's Room 2 blocked message so it doesn't say `"Take the stairs."`
3. **Update stale pre-pivot docs & submit Uniswap feedback** — Rewrite Judging Criteria and Track Fit in [RULES-NOTES.md](file:///Users/a87/Projects/kiriko/docs/RULES-NOTES.md) (and copy a concise mapping into [README.md](file:///Users/a87/Projects/kiriko/README.md)); update [FEEDBACK.md](file:///Users/a87/Projects/kiriko/FEEDBACK.md) to point to [chain.mjs](file:///Users/a87/Projects/kiriko/server/chain.mjs#L224-L268) & L443–518 and submit the Uniswap form; fix the broken AI disclosure table in [README.md](file:///Users/a87/Projects/kiriko/README.md#L126), update [docs/ai/README.md](file:///Users/a87/Projects/kiriko/docs/ai/README.md), reconcile `45–50s` vs `15–25s` latency, and state expected `npm run verify` output (`12/12 passed`).
4. **Add automated unit/contract tests & fix `.env.example`** — Add tests for [fixerAi.ts](file:///Users/a87/Projects/kiriko/src/game/fixerAi.ts) and [KirikoSpendGate.sol](file:///Users/a87/Projects/kiriko/contracts/KirikoSpendGate.sol) wired into `npm test` and [ci.yml](file:///Users/a87/Projects/kiriko/.github/workflows/ci.yml); update [.env.example](file:///Users/a87/Projects/kiriko/.env.example) to match the actual env vars read by [chain.mjs](file:///Users/a87/Projects/kiriko/server/chain.mjs#L158-L169) (`HEDERA_PRIVATE_KEY`, `HEDERA_ACCOUNT_ID`, `SEPOLIA_RPC_URL`).
5. **Tighten grandma clarity & Hedera "business" framing** — In [App.tsx](file:///Users/a87/Projects/kiriko/src/App.tsx#L1370-L1412), don't show `"$5.00 limit registered"` before a session starts on the title screen, move raw `ETH live quote` / `Hedera` jargon into `For judges`, and show helper revenue vs. spend-cap/cost summary on the Win card / Judge drawer to directly hit Hedera's *"earns more than it costs"* theme.

```json
{"overall": 7, "areas": {"fun": 7, "grandma": 7, "visual": 8, "sponsor_fit": 7, "ethglobal_rules": 6}, "rubric_total_of_32": 20, "rubric_rows": {"1":2,"2":2,"3":1,"4":1,"5":1,"6":1,"7":1,"8":2,"9":0,"10":1,"11":2,"12":2,"13":2,"14":1,"15":1,"16":0}, "top_issues": ["README.md & JUDGES.md: Record the 2-4 min builder-voiced demo video and deploy a live Render URL, then add both links.", "src/styles.css, src/game/engine.ts & src/App.tsx: Fix bottom-right HUD clipping of the Fire button during chases, clear bannerText on Busted/timeout, and fix Practice mode's Room 2 blocked message (line 763).", "docs/RULES-NOTES.md, FEEDBACK.md, docs/ai/README.md & README.md: Replace stale pre-pivot dashboard docs with Kiriko game judging/track mappings, submit Uniswap feedback pointing to server/chain.mjs, fix the broken README AI disclosure table (line 126), reconcile 45-50s vs 15-25s latency, and state expected npm run verify output.", "package.json, .github/workflows/ci.yml & .env.example: Add unit/contract tests for src/game/fixerAi.ts and contracts/KirikoSpendGate.sol in CI, and align .env.example variable names with server/chain.mjs.", "src/App.tsx & src/components/JudgeDrawer.tsx: Hide pre-session limit text on the title screen, move raw ETH/Hedera jargon out of the main HUD for grandma clarity, and surface helper revenue vs. cost/cap to match Hedera's business theme."]}
```
