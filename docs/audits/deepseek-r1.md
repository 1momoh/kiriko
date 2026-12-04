<!-- model: deepseek-reasoner -->
Overall: **6/10**. Strong playable arcade with unusually good live testnet evidence, but not submission-ready: the demo video is missing and the rubric total is below the stated 26/32 ship threshold.

**Area scores**
- Fun/playability: **7/10** — real stealth loop, chase/hide, donuts, sprint, smoke, lasers, pause; live chain confirmation pauses the game for ~45–50s and hurts arcade flow.
- Grandma rule: **7/10** — plain-English goal box, sentence pills, big Play/Retry/FIRE controls; the why-it-matters on-chain safety story is less obvious.
- Visual polish: **8/10** — cohesive cream/ink/gold hand-drawn style, custom sprites, clear cards; not obviously generic AI slop.
- Sponsor fit: **7/10** — all three rails appear necessary, but Hedera “business/profit” and ENS “reputation” are under-evidenced.
- ETHGlobal rules: **5/10** — AI disclosure, commits, 3 partners, testnet fine; required demo video is absent.

**Rubric rows**: 2,2,1,1,1,2,1,2,1,1,2,2,2,1,1,0 = **22/32**. No zero in rows 1–6, but total is below 26 and row 16 is 0.

**Top 5 issues**
1. **README.md / JUDGES.md** — Record the 2–4 minute demo video in the builder’s own voice, no AI voice, and link it prominently. This is the biggest missing submission requirement.
2. **JUDGES.md** — State the expected `npm run verify` output: “12/12 passed, exit 0; optional network checks may SKIP offline.” The command exists but the expected result is not documented.
3. **scripts/verify.mjs, package.json, .github/workflows/ci.yml** — Add real automated tests for fixer policy, spend-gate refusal/revoke, and engine chase/pause state; run them in CI. Current verify is mostly structural/string checks.
4. **README.md / JUDGES.md** — Add a hosted live application URL. The judge path is localhost-only; explorer/tx links exist, but the app deployment is not shown.
5. **README.md / docs/RULES-NOTES.md** — Add an explicit judging-criteria-to-evidence table and per-track fit table, including Hedera profit/margin evidence and ENS reputation evidence, not just payout lookup.

```json
{"overall": 6, "areas": {"fun": 7, "grandma": 7, "visual": 8, "sponsor_fit": 7, "ethglobal_rules": 5}, "rubric_total_of_32": 22, "rubric_rows": {"1":2,"2":2,"3":1,"4":1,"5":1,"6":2,"7":1,"8":2,"9":1,"10":1,"11":2,"12":2,"13":2,"14":1,"15":1,"16":0}, "top_issues": ["README.md / JUDGES.md: record and prominently link the 2–4 minute demo video in the builder's own voice, with no AI voice.", "JUDGES.md: state the expected npm run verify output, including 12/12 passed and offline SKIP behavior.", "scripts/verify.mjs + package.json + .github/workflows/ci.yml: add real automated tests for fixer policy, spend-gate refusal/revoke, and engine state, and run them in CI.", "README.md / JUDGES.md: add a hosted live application URL, not only localhost and explorer links.", "README.md / docs/RULES-NOTES.md: add explicit judging-criteria and per-track evidence tables, plus Hedera profit/margin and ENS reputation proof."]}
```