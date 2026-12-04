**Kiriko scores 7/10 overall and 24/32 on the ship rubric.** Rows 1–6 all earned credit, but the entry is two points short of the 26-point threshold. The required demo video is still unrecorded.

| Area | Score | Judgment |
|---|---:|---|
| Fun and playability | 7/10 | Sprint, cover, donut throws, and smoke give the single guard encounter several solutions. Two rooms limit replay value, and run 4’s paid door froze play for about 59 seconds. |
| Grandma rule | 7/10 | The case, exit, countdown, and FIRE button read clearly. The title still leads with “Live testnet” and a wall of shortcuts, while the first goal steers players toward the paid door despite the free stairs. The clearest reassurance, “paid by Kiriko, not you,” appears after starting. |
| Visual polish | 8/10 | The sketchy raccoon, chunky ink borders, and cream cards give it a recognizable arcade identity. The slate playfield is comparatively plain. The full-height run 4 screenshot still shows the obsolete disabled “Buy $5.50” label in room 2. |
| Sponsor fit | 7/10 | Hedera’s approval determines whether the paid action proceeds, and revocation stops subsequent approvals. ENS supplies the recipient and payout preference, and the judge drawer now links the helper’s Hedera track record. Uniswap performs the conversion the current ETH payout requires. The helper shows fee revenue, but operator-funded runs and aggregate testnet costs do not establish a profitable business. |
| ETHGlobal rules | 6/10 | Both AI disclosure tables render as continuous tables in source. The latest 40 commits are frequent and focused, and the first visible commit follows the documented kickoff. The repo lists three intended partners and testnet-only activity. The builder-voiced video is unrecorded, and the Uniswap feedback form is marked unsubmitted. |

**Verification.** `npm run verify` exited 0 with `7/12 passed (5 network skipped)`. Source confirms the server-set $5 cap, unknown-run 404, session-start throttling, room 2 smoke-purchase restriction, post-run FIRE lockout, and five contract tests wired into CI. This was a source and screenshot review. The build writes artifacts, and launching the local server loads `.env`, so neither was run. Official rules and explorer pages were inaccessible during the audit. Chain credit rests on repository code and recorded receipts. [Run 4 evidence](/Users/a87/Projects/kiriko/docs/live/live-test-2026-12-04.md:62)

| # | Score | Evidence |
|---:|---:|---|
| 1 | 1 | README gives the Node version and setup commands. Fresh-clone startup remains unverified. |
| 2 | 2 | The local Practice path needs no credentials and is scoped to a short run plus recorded receipts. |
| 3 | 2 | One-command verifier documents both outputs. The offline output matched. |
| 4 | 1 | Claims map to code and receipts. Gameplay and settlement failure behavior lack automated coverage. |
| 5 | 1 | Testnet deployments and transaction links are documented. The game is unhosted. |
| 6 | 1 | MIT license, AI disclosures, and post-kickoff history are present. Secret exclusion was checked through tracked filenames and the limited browser-source verifier. |
| 7 | 2 | One-sentence mechanism and a sourced Freysa example. |
| 8 | 2 | Each sponsor rail changes a decision, destination, or conversion in the live paid path. |
| 9 | 2 | README maps judging criteria to gameplay, checks, and receipts. |
| 10 | 1 | All three prize fits are explained. Hedera profitability remains unproven, and Uniswap feedback is pending. |
| 11 | 2 | Operator-funded guest mode and server-held signing keys are documented. |
| 12 | 2 | Run 4 supplies an overspend refusal, revocation links, and HCS sequences. |
| 13 | 2 | Practice, deterministic helper policy, live settlement, and confirmation delays are disclosed. |
| 14 | 2 | Twelve test cases are present. Node 24 CI runs verify, tests, and build. |
| 15 | 1 | `JUDGES.md` has copyable commands and expected results. The workflow still relies on Markdown and manual browser steps. |
| 16 | 0 | Demo video is unrecorded. |

**Top five fixes**

1. Record a 2–4 minute screen capture in the builder’s own voice and link it prominently. [README.md](/Users/a87/Projects/kiriko/README.md:135) · [JUDGES.md](/Users/a87/Projects/kiriko/JUDGES.md)
2. Host the keyless Practice path with the receipt drawer and link it above local setup. [README.md](/Users/a87/Projects/kiriko/README.md:27) · [JUDGES.md](/Users/a87/Projects/kiriko/JUDGES.md)
3. Track each approved charge through settlement so a downstream failure can be resumed without booking another spend. Show pending settlement separately from a cap refusal. [server/chain.mjs](/Users/a87/Projects/kiriko/server/chain.mjs:349) · [src/App.tsx](/Users/a87/Projects/kiriko/src/App.tsx:226)
4. Put “test money, paid by Kiriko” on the title card, lead with arrow keys, and give stairs and the shortcut equal billing in the first goal. Refresh the blocked-room screenshot. [src/App.tsx](/Users/a87/Projects/kiriko/src/App.tsx:671) · [src/game/engine.ts](/Users/a87/Projects/kiriko/src/game/engine.ts:1375) · [kiriko-live-overspend-blocked.png](/Users/a87/Projects/kiriko/docs/screenshots/kiriko-live-overspend-blocked.png)
5. Reconcile one run’s payout and transaction fees at a common valuation. The README calls `0.0003` Sepolia ETH gas, while the live log says it includes the payout. Use the reconciled figures to state what the run demonstrates about profitability. [README.md](/Users/a87/Projects/kiriko/README.md:100) · [live-test-2026-12-04.md](/Users/a87/Projects/kiriko/docs/live/live-test-2026-12-04.md:86)

```json
{"overall": 7, "areas": {"fun": 7, "grandma": 7, "visual": 8, "sponsor_fit": 7, "ethglobal_rules": 6}, "rubric_total_of_32": 24, "rubric_rows": {"1":1,"2":2,"3":2,"4":1,"5":1,"6":1,"7":2,"8":2,"9":2,"10":1,"11":2,"12":2,"13":2,"14":2,"15":1,"16":0}, "top_issues": ["README.md and JUDGES.md: record and link a 2–4 minute demo narrated by the builder.", "README.md and JUDGES.md: link a hosted keyless Practice build with the receipt drawer.", "server/chain.mjs and src/App.tsx: make approved charges resumable and display pending settlement separately from refusals.", "src/App.tsx, src/game/engine.ts, and docs/screenshots/kiriko-live-overspend-blocked.png: clarify test money and the free route before play, then refresh the screenshot.", "README.md and docs/live/live-test-2026-12-04.md: reconcile payout and transaction fees to substantiate the Hedera economics."]}
```