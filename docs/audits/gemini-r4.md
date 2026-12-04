### Audit Round 4 — Kiriko

**Overall: 8/10** · **Playbook Rubric: 29/32** (clears ≥26 with no 0 in rows 1–6; ready to ship as soon as the demo video is recorded and the Uniswap form is submitted).

I verified the Round 3 fixes directly in code, `bundle.txt`, and all screenshots: Render hosting (`https://kiriko.onrender.com`), resumable settlement (`resume`/`pending`), the warm playfield palette, retaken screenshots, and [DEMO-SCRIPT.md](file:///Users/a87/Projects/kiriko/docs/DEMO-SCRIPT.md) are all genuinely in place.

---

### Area Scores (0–10)

1. **Fun and playability — 8/10**
   - [engine.ts](file:///Users/a87/Projects/kiriko/src/game/engine.ts) delivers a responsive 2-room stealth loop: jittered guard patrol with look-around pauses, raycasted vision cones blocked by crates and smoke, 6s chase-and-hide window, sprint bar, click-to-throw/`F` donuts, smoke bombs, alternating laser rows, pause (`P`/`Esc`), and Web Audio SFX + music.
   - Resumable settlement ([chain.mjs](file:///Users/a87/Projects/kiriko/server/chain.mjs#L361-L608), [index.mjs](file:///Users/a87/Projects/kiriko/server/index.mjs#L238-L268), [App.tsx](file:///Users/a87/Projects/kiriko/src/App.tsx#L158-L172)) prevents lost payments or double-charging if a Sepolia swap/payout fails mid-run (verified in live run 5, [live-test-2026-12-04.md](file:///Users/a87/Projects/kiriko/docs/live/live-test-2026-12-04.md#L80-L94)).
   - Limits: two small rooms / one guard cap replayability, and live payments still pause gameplay for ~45–60s (alarm freezes while waiting).

2. **The grandma rule — 8/10**
   - Plain English throughout: 3-step goal box, `"Free: take the stairs (-5s). Fast: pay the helper"`, sentence-style action pills, plain-dollar offers, and the title card now states `"No wallet needed: it is test money, paid by Kiriko."` ([kiriko-title.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-title.png), [App.tsx](file:///Users/a87/Projects/kiriko/src/App.tsx#L698)).
   - Minor deductions: primary CTA still uses `"Live testnet"` jargon, and the title card carries an 8-item key legend.

3. **Visual polish — 9/10**
   - Big step up from Round 3: the warm espresso/taupe playfield ([engine.ts](file:///Users/a87/Projects/kiriko/src/game/engine.ts#L13-L28)) now harmonizes with the cream/ink/gold comic-card HUD — cohesive, crisp 2× pixel sprites, zero generic dark-neon AI slop.
   - All stale Round 3 practice screenshots ([kiriko-busted.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-busted.png), [kiriko-win.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-win.png), [kiriko-live-overspend-blocked.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-live-overspend-blocked.png)) were retaken cleanly.
   - Only minor flaw: [kiriko-live-door-paid.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-live-door-paid.png) still clips the bottom-right receipt line (`Last: ... view`) at the viewport edge.

4. **Sponsor fit — 8/10**
   - **Hedera:** Spend-gate `0.0.11720604` enforces the `$5` cap, blocks `$6.50` (`OverspendBlocked`), revokes on `FIRE`, logs all events to HCS `0.0.11720140`, and has 5 real-Solidity EVM unit tests ([spendGate.test.mjs](file:///Users/a87/Projects/kiriko/tests/spendGate.test.mjs)). Operating cost vs. fees is disclosed in [README.md](file:///Users/a87/Projects/kiriko/README.md#L104), though the in-game Win card (`Helper's books`) still shows earned/refused without gas cost.
   - **ENS:** `kirikoscout.eth` (`addr`, `kiriko.payout`, `kiriko.hedera`) is read live before every charge; [JudgeDrawer.tsx](file:///Users/a87/Projects/kiriko/src/components/JudgeDrawer.tsx#L79-L95) renders and links the `kiriko.hedera` reputation account + HCS topic.
   - **Uniswap:** Necessary and well-motivated — player budget stays in USDC while the helper's ENS record specifies ETH; [chain.mjs](file:///Users/a87/Projects/kiriko/server/chain.mjs#L468-L566) swaps USDC → WETH → ETH on Sepolia v3 before unlocking (falling back to direct USDC if ENS changes). Feedback form in [FEEDBACK.md](file:///Users/a87/Projects/kiriko/FEEDBACK.md#L5) is still unsubmitted.

5. **ETHGlobal rules — 6/10**
   - Small, frequent commits in the hackathon window (40+ commits in [bundle.txt](file:///Users/a87/kv3-shots/bundle.txt#L5068-L5108), no AI trailers), MIT [LICENSE](file:///Users/a87/Projects/kiriko/LICENSE), 3 partner tracks, testnet-only, no secrets, clean per-file AI disclosures in [README.md](file:///Users/a87/Projects/kiriko/README.md#L149-L162) and [docs/ai/README.md](file:///Users/a87/Projects/kiriko/docs/ai/README.md).
   - [DEMO-SCRIPT.md](file:///Users/a87/Projects/kiriko/docs/DEMO-SCRIPT.md) is strong preparation (~3 min, real-time, builder's own voice, Freysa hook, live flow, receipts, honest limits), **but the mandatory 2–4 min demo video is still unrecorded**, and the Uniswap feedback form is still pending.

---

### Hackathon Playbook Self-Audit Rubric (29 / 32)

| # | Check | Score | Verification |
|---:|---|---:|---|
| 1 | Runs from fresh clone using only README | **2** | `npm install && npm run dev` works in Practice mode with no `.env`; Node `>=22.18` stated in [README.md](file:///Users/a87/Projects/kiriko/README.md#L33-L42). |
| 2 | Judge path < 5 min, no wallet/key/account | **2** | Hosted URL + Practice mode + `For judges` drawer + [JUDGES.md](file:///Users/a87/Projects/kiriko/JUDGES.md) require nothing. |
| 3 | One-command verify with stated expected output | **2** | `npm run verify` → `12/12 passed` ([bundle.txt](file:///Users/a87/kv3-shots/bundle.txt#L5109-L5127)); offline output also stated. |
| 4 | Every README claim → check + code + test | **2** | Claims map to code, 7 live runs, and `npm test` (`pass 12, fail 0`, [bundle.txt](file:///Users/a87/kv3-shots/bundle.txt#L5128-L5138)). |
| 5 | Live deployment with explorer/tx links | **2** | Hosted at `https://kiriko.onrender.com` ([render.yaml](file:///Users/a87/Projects/kiriko/render.yaml)), verified live (`/healthz` + `/api/status` in [bundle.txt](file:///Users/a87/kv3-shots/bundle.txt#L5139-L5140) and Run 6 in [live-test-2026-12-04.md](file:///Users/a87/Projects/kiriko/docs/live/live-test-2026-12-04.md#L96-L116)). |
| 6 | Compliance (licence, disclosures, no secrets, window) | **2** | MIT licence, per-file AI tables, zero browser keys, clean commit window. |
| 7 | One-sentence mechanism + real problem w/ evidence | **2** | Clear mechanism + linked Freysa `$47,000` incident in [README.md](file:///Users/a87/Projects/kiriko/README.md#L13-L15). |
| 8 | Sponsor tech is necessary | **2** | Hedera spend-gate, live ENS payout lookup, and Uniswap swap are all on the critical path. |
| 9 | Judging criteria mapped to evidence | **2** | Tables in [README.md](file:///Users/a87/Projects/kiriko/README.md#L90-L98) and [RULES-NOTES.md](file:///Users/a87/Projects/kiriko/docs/RULES-NOTES.md). |
| 10 | Track fit shown per track | **2** | Hedera, ENS, and Uniswap mapped in partner terms in [README.md](file:///Users/a87/Projects/kiriko/README.md#L100-L106). |
| 11 | Trust model / who holds which key | **2** | Server-only keys, server-enforced `$5` cap, `404` on unknown runs, rate limit (note Render proxy IP bug below). |
| 12 | Adversarial evidence (refusals w/ tx links) | **2** | Live `OverspendBlocked` + `Revoked` txs + HCS seqs across 7 runs + contract & input validation tests. |
| 13 | Real vs simulated + honest limits | **2** | Practice mode, deterministic [fixerAi.ts](file:///Users/a87/Projects/kiriko/src/game/fixerAi.ts), 45–60s latency, Render free-tier sleep, resumable settlement, and unrecorded video all disclosed in [README.md](file:///Users/a87/Projects/kiriko/README.md#L133-L139). |
| 14 | Tests + CI | **2** | [ci.yml](file:///Users/a87/Projects/kiriko/.github/workflows/ci.yml) runs `verify`, `npm test` (12 tests including 5 EVM contract tests), and `build` on Node 24. |
| 15 | Machine-readable setup (`JUDGES.md`) | **1** | [JUDGES.md](file:///Users/a87/Projects/kiriko/JUDGES.md#L12-L39) gives exact commands, Node version, and expected output, though it is human-oriented Markdown rather than structured metadata. |
| 16 | Demo video | **0** | Not recorded yet ([DEMO-SCRIPT.md](file:///Users/a87/Projects/kiriko/docs/DEMO-SCRIPT.md) is ready). |

---

### Top 5 Issues to Raise the Score

1. **Record and link the 2–4 min demo video (builder's own voice, no AI voice)** — [README.md](file:///Users/a87/Projects/kiriko/README.md) & [JUDGES.md](file:///Users/a87/Projects/kiriko/JUDGES.md): follow [DEMO-SCRIPT.md](file:///Users/a87/Projects/kiriko/docs/DEMO-SCRIPT.md) on `https://kiriko.onrender.com` and add the video link. *(Moves row 16 from 0 → 2 and lifts ETHGlobal rules.)*
2. **Fix the shared rate-limit bug behind Render's proxy** — [server/index.mjs](file:///Users/a87/Projects/kiriko/server/index.mjs#L155): `req.socket.remoteAddress` is Render's load balancer IP, so all judges share one 6-runs/10-min bucket and can hit HTTP 429 during judging. Parse the client IP from `req.headers["x-forwarded-for"]` (first entry) with `req.socket.remoteAddress` as fallback.
3. **Submit the Uniswap hackathon feedback form** — [FEEDBACK.md](file:///Users/a87/Projects/kiriko/FEEDBACK.md#L3-L5): submit the drafted notes at `https://developers.uniswap.org/hackathon-feedback` and update the status line.
4. **Update stale pre-hosting notes & fix one clipped screenshot** — [docs/SELF-AUDIT.md](file:///Users/a87/Projects/kiriko/docs/SELF-AUDIT.md) (row 13 still says `"no hosting"`), [docs/RULES-NOTES.md](file:///Users/a87/Projects/kiriko/docs/RULES-NOTES.md) (still says `"Static site deployed later to Render"` instead of the live Node service), and [kiriko-live-door-paid.png](file:///Users/a87/Projects/kiriko/docs/screenshots/kiriko-live-door-paid.png) (recapture with slightly taller height so the bottom receipt line is not clipped).
5. **Show operating cost on the Win card & unit-test resume logic** — [src/App.tsx](file:///Users/a87/Projects/kiriko/src/App.tsx) (`Helper's books` tile on the Win card: include per-run testnet gas cost alongside earned/refused for Hedera's brief) and `tests/` (add a unit test for the `resume`/`pending` non-double-spend path in [server/index.mjs](file:///Users/a87/Projects/kiriko/server/index.mjs#L238-L268)).

```json
{"overall": 8, "areas": {"fun": 8, "grandma": 8, "visual": 9, "sponsor_fit": 8, "ethglobal_rules": 6}, "rubric_total_of_32": 29, "rubric_rows": {"1":2,"2":2,"3":2,"4":2,"5":2,"6":2,"7":2,"8":2,"9":2,"10":2,"11":2,"12":2,"13":2,"14":2,"15":1,"16":0}, "top_issues": ["README.md and JUDGES.md: Record the 2-4 min real-time demo video in the builder's own voice (using docs/DEMO-SCRIPT.md) and link it.", "server/index.mjs (line 155): Read client IP from x-forwarded-for before req.socket.remoteAddress so all Render visitors do not share one 6-runs/10-min rate-limit bucket.", "FEEDBACK.md (lines 3-5): Submit the Uniswap hackathon feedback form and update the status line.", "docs/SELF-AUDIT.md, docs/RULES-NOTES.md, and docs/screenshots/kiriko-live-door-paid.png: Remove stale pre-hosting text ('no hosting', 'Static site deployed later') and recapture kiriko-live-door-paid.png without clipping the bottom receipt line.", "src/App.tsx and tests/: Show helper testnet gas cost alongside revenue in the Win card's Helper's books tile, and add a unit test covering the resume/pending settlement path."]}
```
