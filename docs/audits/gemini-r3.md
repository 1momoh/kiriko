### Audit Round 3 — Kiriko

**Overall: 8/10** · **Playbook Rubric: 28/32** (clears ≥26 with no 0 in rows 1–6; ready to ship once the demo video and hosted build land).

I verified the Round 2 fixes directly in source, tests, `bundle.txt`, and screenshots. Every major engineering, security, testing, and documentation fix claimed in [docs/audits/README.md](file:///Users/a87/Projects/kiriko/docs/audits/README.md) is genuinely in place; only the demo video, hosted URL, Uniswap form submission, and a few stale/clipped screenshots remain.

---

### Area Scores (0–10)

1. **Fun and playability — 8/10**
   - [engine.ts](file:///Users/a87/Projects/kiriko/src/game/engine.ts) delivers a tight 2-room stealth loop: jittered guard patrol loops with look-around pauses, raycasted vision cones blocked by crates and smoke, 6s chase-and-hide window, sprint bar, click-to-throw/`F` donuts, smoke bombs, alternating laser rows, pause (`P`/`Esc`), and Web Audio SFX + music.
   - Verified R2 fixes: Room 2 smoke bomb and post-run `Fire` are now disabled in [App.tsx](file:///Users/a87/Projects/kiriko/src/App.tsx#L565-L576) and [App.tsx](file:///Users/a87/Projects/kiriko/src/App.tsx#L902-L911).
   - Remaining limits: two small rooms and one guard limit replayability, and a 45–60s live testnet confirmation pauses arcade pacing (honestly disclosed; alarm freezes while waiting).

2. **The grandma rule — 8/10**
   - Clear plain-English UI: 3-step goal box always visible, `"Free: take the stairs (-5s). Fast: pay the helper"`, sentence-style action pills, plain dollars in offers, and `"Test money only, paid by Kiriko, not you."`
   - Verified R2 fix: fail banners now force `"danger"` (red) tone in [engine.ts](file:///Users/a87/Projects/kiriko/src/game/engine.ts#L1445-L1452).
   - Remaining deductions: the title card ([kiriko-title.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-title.png)) still leads with `"Play Kiriko (Live testnet)"` and a dense 8-item key legend, and the Room 1 goal box headlines the paid door above the free stairs.

3. **Visual polish — 8/10**
   - Cohesive cream/ink/gold comic-card framing, crisp 2× pixel sprites, and yellow→red flashlight cones — completely free of generic dark-neon AI slop.
   - Deductions from inspecting the PNGs: [kiriko-busted.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-busted.png) and [kiriko-win.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-win.png) were not retaken after commit `af8fb97` (they still show green fail text, enabled post-run `Fire`, and `Buy $6.50`), [kiriko-live-overspend-blocked.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-live-overspend-blocked.png) still shows `Buy $5.50` on the disabled Room 2 smoke pill, and [kiriko-live-door-paid.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-live-door-paid.png) clips the last receipt line at the bottom edge.

4. **Sponsor fit — 8/10**
   - **Hedera:** [KirikoSpendGate.sol](file:///Users/a87/Projects/kiriko/contracts/KirikoSpendGate.sol) (`0.0.11720604`) enforces the `$5` cap, blocks `$6.50` (`OverspendBlocked`), revokes on `FIRE`, logs to HCS (`0.0.11720140`), and is now unit-tested in an in-memory EVM ([spendGate.test.mjs](file:///Users/a87/Projects/kiriko/tests/spendGate.test.mjs)). [README.md](file:///Users/a87/Projects/kiriko/README.md#L100) now cites per-run gas costs (`~0.35 HBAR + 0.0003 ETH`) against `$1.50–$2.70` in fees, though the in-game Win card (`Helper's books`) still omits operating cost.
   - **ENS:** `kirikoscout.eth` is read live before every charge (`addr`, `kiriko.payout`, `kiriko.hedera`), and [JudgeDrawer.tsx](file:///Users/a87/Projects/kiriko/src/components/JudgeDrawer.tsx#L82-L95) now renders and links the `kiriko.hedera` reputation account + HCS topic.
   - **Uniswap:** Necessary and well-justified — the player's `$5` cap stays in USDC while the helper chooses ETH in its ENS `kiriko.payout` record; [chain.mjs](file:///Users/a87/Projects/kiriko/server/chain.mjs#L456-L537) swaps USDC → WETH → ETH on Sepolia v3 before unlocking (and falls back to direct USDC transfer if the ENS record changes). The feedback form in [FEEDBACK.md](file:///Users/a87/Projects/kiriko/FEEDBACK.md) is still unsubmitted.

5. **ETHGlobal rules — 6/10**
   - Small, frequent commits in the hackathon window (40+ commits in [bundle.txt](file:///Users/a87/kv3-shots/bundle.txt#L4857-L4897), no AI trailers), MIT [LICENSE](file:///Users/a87/Projects/kiriko/LICENSE), 3 partner tracks (Hedera, ENS, Uniswap), testnet-only, no secrets, and both per-file AI disclosure tables ([README.md](file:///Users/a87/Projects/kiriko/README.md#L145-L157) and [docs/ai/README.md](file:///Users/a87/Projects/kiriko/docs/ai/README.md)) are now fixed.
   - Major deduction: **the required 2–4 min builder-voiced demo video is still unrecorded**, and the Uniswap feedback form is still pending.

---

### Hackathon Playbook Self-Audit Rubric (28 / 32)

| # | Check | Score | Verification |
|---:|---|---:|---|
| 1 | Runs from fresh clone using only README | **2** | `npm install && npm run dev` starts Practice mode with no `.env`; Node `>=22.18` stated in [README.md](file:///Users/a87/Projects/kiriko/README.md#L27-L38). |
| 2 | Judge path < 5 min, no wallet/key/account | **2** | Practice mode + `For judges` drawer + [JUDGES.md](file:///Users/a87/Projects/kiriko/JUDGES.md) require nothing. |
| 3 | One-command verify with stated expected output | **2** | `npm run verify` → `12/12 passed` (verified in [bundle.txt](file:///Users/a87/kv3-shots/bundle.txt#L4898-L4916)); offline output also stated. |
| 4 | Every README claim → check + code + test | **2** | Claims map to code, 4 live runs, and 12 passing tests (`npm test`: 5 real-Solidity EVM tests + fixer policy + server validation). |
| 5 | Live deployment with explorer/tx links | **1** | Contracts and 4 live testnet runs are linked and verified, but the web app is not hosted yet. |
| 6 | Compliance (licence, disclosures, no secrets, window) | **2** | MIT licence, fixed per-file AI tables, zero browser keys, clean commit window. |
| 7 | One-sentence mechanism + real problem w/ evidence | **2** | Clear mechanism + linked Freysa `$47,000` incident in [README.md](file:///Users/a87/Projects/kiriko/README.md#L9-L11). |
| 8 | Sponsor tech is necessary | **2** | Hedera spend-gate, live ENS payout lookup, and Uniswap swap are all on the critical path. |
| 9 | Judging criteria mapped to evidence | **2** | Tables in [README.md](file:///Users/a87/Projects/kiriko/README.md#L86-L94) and [docs/RULES-NOTES.md](file:///Users/a87/Projects/kiriko/docs/RULES-NOTES.md). |
| 10 | Track fit shown per track | **2** | Hedera, ENS, and Uniswap mapped in partner terms in [README.md](file:///Users/a87/Projects/kiriko/README.md#L96-L103). |
| 11 | Trust model / who holds which key | **2** | Clear server custody model; [server/index.mjs](file:///Users/a87/Projects/kiriko/server/index.mjs#L114-L197) now enforces the `$5` cap server-side, returns `404` on unknown runs, and rate-limits new sessions. |
| 12 | Adversarial evidence (refusals w/ tx links) | **2** | Live `OverspendBlocked` + `Revoked` txs + HCS seqs across 4 runs + contract & validation tests. |
| 13 | Real vs simulated + honest limits | **2** | Practice mode, deterministic [fixerAi.ts](file:///Users/a87/Projects/kiriko/src/game/fixerAi.ts), 45–60s live latency, no hosting, and no video all disclosed. |
| 14 | Tests + CI | **2** | CI ([ci.yml](file:///Users/a87/Projects/kiriko/.github/workflows/ci.yml)) runs `verify`, `npm test` (12 tests including 5 EVM contract tests), and `build` on Node 24. |
| 15 | Machine-readable setup (`JUDGES.md`) | **1** | [JUDGES.md](file:///Users/a87/Projects/kiriko/JUDGES.md#L10-L24) now includes all 4 commands (`verify`, `test`, `build`, `dev`), Node version, and exact expected output, though it remains prose Markdown rather than structured metadata. |
| 16 | Demo video | **0** | Not recorded yet. |

---

### Top 5 Issues to Raise the Score

1. **Record and link the 2–4 min demo video (builder's own voice, no AI voice)** — [README.md](file:///Users/a87/Projects/kiriko/README.md) & [JUDGES.md](file:///Users/a87/Projects/kiriko/JUDGES.md): capture real-time gameplay showing Room 1 shortcut payment, Room 2 `$6.50` refusal, and `FIRE` revoke, then link it. *(Moves rubric row 16 from 0 → 2 and lifts ETHGlobal rules.)*
2. **Deploy a hosted build on Render and link it** — [README.md](file:///Users/a87/Projects/kiriko/README.md) & [JUDGES.md](file:///Users/a87/Projects/kiriko/JUDGES.md): host the keyless build so judges can play in one click without cloning. *(Moves rubric row 5 from 1 → 2.)*
3. **Submit the Uniswap hackathon feedback form** — [FEEDBACK.md](file:///Users/a87/Projects/kiriko/FEEDBACK.md#L3-L5): submit the drafted notes at `https://developers.uniswap.org/hackathon-feedback` and update the status line (also fix the minor `, The player's budget` typo in [README.md](file:///Users/a87/Projects/kiriko/README.md#L102)).
4. **Refresh stale/clipped screenshots** — [kiriko-busted.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-busted.png), [kiriko-win.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-win.png), [kiriko-live-overspend-blocked.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-live-overspend-blocked.png), and [kiriko-live-door-paid.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-live-door-paid.png): retake the practice cards to reflect commit `af8fb97` (red fail text, disabled post-run `Fire`, `Buy smoke` in Room 2) and recapture `kiriko-live-door-paid.png` without clipping the bottom receipt line.
5. **Show helper operating cost vs. fees on the Win card** — [src/App.tsx](file:///Users/a87/Projects/kiriko/src/App.tsx#L820-L825): include the per-run testnet gas cost (`~0.35 HBAR + 0.0003 ETH`) inside `"Helper's books"` so Hedera's *"earns more than it costs"* pitch is visible in-game, not only in the README.

```json
{"overall": 8, "areas": {"fun": 8, "grandma": 8, "visual": 8, "sponsor_fit": 8, "ethglobal_rules": 6}, "rubric_total_of_32": 28, "rubric_rows": {"1":2,"2":2,"3":2,"4":2,"5":1,"6":2,"7":2,"8":2,"9":2,"10":2,"11":2,"12":2,"13":2,"14":2,"15":1,"16":0}, "top_issues": ["README.md and JUDGES.md: Record and link the real-time 2-4 min demo video in the builder's own voice (no AI voice).", "README.md and JUDGES.md: Deploy the hosted keyless build on Render and link the live URL.", "FEEDBACK.md: Submit the Uniswap hackathon feedback form and update the status line (and fix the minor typo in README.md line 102).", "docs/screenshots/kiriko-busted.png, kiriko-win.png, kiriko-live-overspend-blocked.png, kiriko-live-door-paid.png: Retake stale practice shots after commit af8fb97 and fix bottom-line clipping in kiriko-live-door-paid.png.", "src/App.tsx (lines 820-825): Add helper operating/gas cost alongside revenue in the Win card's Helper's books tile."]}
```
