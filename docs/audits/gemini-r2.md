### Audit Round 2 — Kiriko

**Overall: 7/10** · **Playbook Rubric: 26/32** (passes ≥26 with no 0 in rows 1–6; ready to ship once the demo video and hosted deploy land).

Round 1 fixes were mostly verified in code and screenshots, and the jump in clarity, gameplay feel, and documentation is real. A few claimed fixes are still incomplete or subtly broken, and the two biggest submission blockers (demo video, hosted build) remain open.

---

### Area Scores (0–10)

1. **Fun and playability — 8/10**
   - [engine.ts](file:///Users/a87/Projects/kiriko/src/game/engine.ts) delivers a real, responsive 2-room stealth loop: randomized guard patrol loops with look-around pauses, raycasted vision cones blocked by crates/smoke, 6s chase-and-hide window, sprint bar, click-to-throw/`F` donut distraction, smoke bombs, alternating laser grid, pause (`P`/`Esc`), and Web Audio SFX + music.
   - Deductions: Room 2 is short with no guard, yet [App.tsx](file:///Users/a87/Projects/kiriko/src/App.tsx#L553-L573) still enables `Buy $5.50/$6.50 smoke bomb` in Room 2 where smoke does nothing; live testnet payments stall play for 45–50s (honestly disclosed, still breaks arcade flow); `Fire` stays enabled on Busted/Win screens ([App.tsx](file:///Users/a87/Projects/kiriko/src/App.tsx#L904)).

2. **The grandma rule — 8/10**
   - Strong plain-English UX: title card states the 3-step goal, the top-left goal box explains `Free: take the stairs (-5s). Fast: pay the helper`, action pills read like sentences, helper offers use plain dollars (no wei/ETH jargon), and the quiet line clarifies `"Test money only, paid by Kiriko, not you."`
   - Deductions: offering a `$5.50`/`$6.50` smoke bomb in a guard-free room is confusing; on [kiriko-busted.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-busted.png), `"They caught you. Try again."` renders in green because [engine.ts](file:///Users/a87/Projects/kiriko/src/game/engine.ts#L1441-L1443) clears `bannerText` on fail without resetting `bannerTone`.

3. **Visual polish — 8/10**
   - Cohesive cream/ink/gold comic-card framing with crisp 2× pixel sprites and raycasted yellow→red flashlight cones — completely free of generic dark-neon AI slop.
   - Deductions: [kiriko-live-door-paid.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-live-door-paid.png) and [kiriko-live-overspend-blocked.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-live-overspend-blocked.png) are clipped at the bottom bar, and [kiriko-live-win.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-live-win.png) is stale (missing the new "Helper's books" tile and updated quiet-line text).

4. **Sponsor fit — 7/10**
   - **Uniswap:** Necessary — [chain.mjs](file:///Users/a87/Projects/kiriko/server/chain.mjs#L443-L518) quotes (`QuoterV2`) and swaps USDC → WETH → ETH (`SwapRouter02`) on Sepolia *before* unlocking the door/smoke bomb, with confirmed txs. ([FEEDBACK.md](file:///Users/a87/Projects/kiriko/FEEDBACK.md) is drafted, form not submitted yet.)
   - **Hedera:** [KirikoSpendGate.sol](file:///Users/a87/Projects/kiriko/contracts/KirikoSpendGate.sol) (`0.0.11720604`) genuinely enforces the $5 cap, blocks `$6.50`, revokes on `FIRE`, and logs to HCS (`0.0.11720140`). However, the brief (*"earns more than it costs"*) is only half-shown: the win card's "Helper's books" shows earned vs refused, not revenue vs operating/gas costs.
   - **ENS:** `kirikoscout.eth` is read live before every charge (`addr`, `kiriko.payout`, `kiriko.hedera`). However, the claimed reputation link (`kiriko.hedera`) is fetched in [chain.mjs](file:///Users/a87/Projects/kiriko/server/chain.mjs#L205-L220) and **never displayed** in [JudgeDrawer.tsx](file:///Users/a87/Projects/kiriko/src/components/JudgeDrawer.tsx) or [App.tsx](file:///Users/a87/Projects/kiriko/src/App.tsx).

5. **ETHGlobal rules — 6/10**
   - Clean, small, frequent commits in the hackathon window (40 commits in `bundle.txt`, no AI trailers), MIT licence, testnet-only, 3 partner tracks (Hedera, ENS, Uniswap), no secrets in repo.
   - Deductions: **no 2–4 min demo video in the builder's own voice yet**; the per-file AI disclosure table is still broken by a stray blank line in both [README.md](file:///Users/a87/Projects/kiriko/README.md#L154-L157) and [docs/ai/README.md](file:///Users/a87/Projects/kiriko/docs/ai/README.md) (despite [docs/audits/README.md](file:///Users/a87/Projects/kiriko/docs/audits/README.md#L29) marking it fixed); Uniswap feedback form not yet submitted.

---

### Hackathon Playbook Self-Audit Rubric (26 / 32)

| # | Check | Score | Verification |
|---|---|---|---|
| 1 | Runs from fresh clone using only README | **2** | `npm install` + `npm run dev` runs Practice mode with no setup; Node `>=22.18` stated. |
| 2 | Judge path < 5 min, no wallet/key/account | **2** | Practice mode + `For judges` drawer + [JUDGES.md](file:///Users/a87/Projects/kiriko/JUDGES.md) require nothing. |
| 3 | One-command verify with stated expected output | **2** | `npm run verify` → `12/12 passed` (verified in `bundle.txt`), online & offline outputs stated. |
| 4 | Every README claim → check + code + test | **1** | Claims map to code & live receipts; `npm test` has 7 passing tests, but no contract or engine tests. |
| 5 | Live deployment with explorer/tx links | **1** | Contracts and 3 live runs linked and verified, but the web app is not hosted yet. |
| 6 | Compliance (licence, disclosures, no secrets, window) | **2** | MIT [LICENSE](file:///Users/a87/Projects/kiriko/LICENSE), no keys in browser, clean commit window, per-file AI docs present (table formatting glitch noted). |
| 7 | One-sentence mechanism + real problem w/ evidence | **2** | Clear mechanism + cited Freysa $47,000 incident with links in [README.md](file:///Users/a87/Projects/kiriko/README.md#L9-L11). |
| 8 | Sponsor tech is necessary | **2** | Hedera gate, ENS live payout lookup, and Uniswap swap are all on the critical path. |
| 9 | Judging criteria mapped to evidence | **2** | Explicit tables in [README.md](file:///Users/a87/Projects/kiriko/README.md#L86-L94) and [docs/RULES-NOTES.md](file:///Users/a87/Projects/kiriko/docs/RULES-NOTES.md). |
| 10 | Track fit shown per track | **2** | Hedera, ENS, and Uniswap mapped in [README.md](file:///Users/a87/Projects/kiriko/README.md#L96-L102). |
| 11 | Trust model / who holds which key | **2** | Clearly explained in [README.md](file:///Users/a87/Projects/kiriko/README.md#L131). |
| 12 | Adversarial evidence (refusals w/ tx links) | **2** | Live `OverspendBlocked` + `Revoked` txs + HCS seqs + [validate.test.mjs](file:///Users/a87/Projects/kiriko/tests/validate.test.mjs). |
| 13 | Real vs simulated + honest limits | **2** | Honest about deterministic `fixerAi.ts`, Practice mode, 45–50s latency, no hosting, no video. |
| 14 | Tests + CI | **1** | [ci.yml](file:///Users/a87/Projects/kiriko/.github/workflows/ci.yml) runs `verify`, `test` (7 tests), and `build`, but `KirikoSpendGate.sol` has no unit tests. |
| 15 | Machine-readable setup (`JUDGES.md`) | **1** | [JUDGES.md](file:///Users/a87/Projects/kiriko/JUDGES.md#L12-L22) mentions `npm test` in expected output but omits `npm test` from the commands block. |
| 16 | Demo video | **0** | Not recorded yet. |

---

### Top 5 Issues to Raise the Score

1. **Record the 2–4 min demo video (builder's own voice, no AI voice)** — add the link to [README.md](file:///Users/a87/Projects/kiriko/README.md) and [JUDGES.md](file:///Users/a87/Projects/kiriko/JUDGES.md). *(Moves rubric row 16 from 0 → 2 and lifts ETHGlobal rules.)*
2. **Host a live build (Render) and submit the Uniswap feedback form** — add the live URL to [README.md](file:///Users/a87/Projects/kiriko/README.md) and [JUDGES.md](file:///Users/a87/Projects/kiriko/JUDGES.md), and update [FEEDBACK.md](file:///Users/a87/Projects/kiriko/FEEDBACK.md) once submitted. *(Moves rubric row 5 from 1 → 2.)*
3. **Surface ENS reputation (`kiriko.hedera`) and Hedera helper costs in the UI** — render `ens.hederaAccount` + `ens.hederaAccountHref` (already fetched in [chain.mjs](file:///Users/a87/Projects/kiriko/server/chain.mjs#L219-L220)) inside [JudgeDrawer.tsx](file:///Users/a87/Projects/kiriko/src/components/JudgeDrawer.tsx), and add helper cost vs revenue to the "Helper's books" tile in [App.tsx](file:///Users/a87/Projects/kiriko/src/App.tsx#L816-L821).
4. **Fix remaining HUD/gameplay edge cases and retake clipped/stale live screenshots** — disable `smokePill` in Room 2 (`hud.room !== 1`) and disable `Fire` when `runOver` is true in [App.tsx](file:///Users/a87/Projects/kiriko/src/App.tsx#L564-L573) & [App.tsx](file:///Users/a87/Projects/kiriko/src/App.tsx#L904); reset `bannerTone` to `"danger"` on `caught`/`laser_hit`/`timeout` in [engine.ts](file:///Users/a87/Projects/kiriko/src/game/engine.ts#L1441-L1443); retake [kiriko-live-door-paid.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-live-door-paid.png), [kiriko-live-overspend-blocked.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-live-overspend-blocked.png), and [kiriko-live-win.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-live-win.png) at full height.
5. **Fix broken AI disclosure tables, `JUDGES.md` command block, and add contract tests** — delete the blank line splitting the AI table in [README.md](file:///Users/a87/Projects/kiriko/README.md#L155) and [docs/ai/README.md](file:///Users/a87/Projects/kiriko/docs/ai/README.md), add `npm test` to the command block in [JUDGES.md](file:///Users/a87/Projects/kiriko/JUDGES.md#L12-L16), and add unit tests for [KirikoSpendGate.sol](file:///Users/a87/Projects/kiriko/contracts/KirikoSpendGate.sol) (register, approve, overspend block, revoke, reject-after-revoke).

```json
{"overall": 7, "areas": {"fun": 8, "grandma": 8, "visual": 8, "sponsor_fit": 7, "ethglobal_rules": 6}, "rubric_total_of_32": 26, "rubric_rows": {"1":2,"2":2,"3":2,"4":1,"5":1,"6":2,"7":2,"8":2,"9":2,"10":2,"11":2,"12":2,"13":2,"14":1,"15":1,"16":0}, "top_issues": ["Record the 2-4 min demo video in builder's own voice and link it in README.md and JUDGES.md", "Deploy hosted build on Render, link it in README.md and JUDGES.md, and submit the Uniswap form in FEEDBACK.md", "Render ens.hederaAccount/hederaAccountHref in src/components/JudgeDrawer.tsx and show helper cost vs revenue in src/App.tsx", "Disable Room 2 smoke-bomb pill and post-run Fire button in src/App.tsx, reset bannerTone on fail in src/game/engine.ts, and retake clipped/stale docs/screenshots/kiriko-live-*.png", "Remove blank line breaking the AI disclosure table in README.md and docs/ai/README.md, add npm test to JUDGES.md commands, and add unit tests for contracts/KirikoSpendGate.sol"]}
```
