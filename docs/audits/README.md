# Outside audits

Three AI reviewers read the repo, the docs, the live receipts and the screenshots. Each gave a score out of 10. They only reviewed and never committed. Their full answers are in this folder, word for word.

Each one checked: fun, the grandma rule (plain words), visual polish, sponsor fit (Hedera, ENS, Uniswap), ETHGlobal rules, and the hackathon self-audit rubric (16 rows, scored 0–2).

| Round | Date (WAT) | Codex (gpt-6.2-sol) | Gemini (agy) | DeepSeek (deepseek-reasoner) |
| --- | --- | --- | --- | --- |
| 1 | 4 Dec 2026, ~13:10 | 6/10, rubric 19/32 | 7/10, rubric 20/32 | 6/10, rubric 22/32 |
| 2 | 4 Dec 2026, ~13:48 | 7/10, rubric 23/32 | 7/10, rubric 26/32 | 6/10, rubric 26/32 |
| 3 | 4 Dec 2026, ~13:59 | 7/10, rubric 24/32 | 8/10, rubric 28/32 | 7/10, rubric 28/32 (deepseek-chat; the reasoner ran out of room) |
| 4 | 4 Dec 2026, ~14:20 | 7.5/10, rubric 25/32 | 8/10, rubric 29/32 | 8/10, rubric 28/32 |

## Round 1: top complaints and what I did

| Complaint | Status |
| --- | --- |
| No demo video | Open. I need to record it in my own voice (2–4 min). |
| No hosted build | Fixed in round 4: https://kiriko.onrender.com on Render. |
| No expected verify output or Node version in JUDGES | Fixed: `12/12 passed`, the offline result, `npm test` pass 7, Node 22.18+. |
| No behaviour tests in CI | Fixed: `npm test` (helper prices, charge input checks) runs in CI on Node 24. |
| Server trusted the browser's charge input | Fixed: `server/validate.mjs` rejects a bad room, purpose or amount with a 400. The Hedera spend-gate still enforces the $5 cap on-chain. |
| No criteria or track mapping for the game | Fixed: tables in the README and `docs/RULES-NOTES.md`. |
| No real problem evidence | Fixed: the Freysa $47,000 example, linked. |
| ENS "reputation" was unclear | Fixed: `kiriko.hedera` points to the helper's Hedera account and HCS history. |
| Hedera "earns more than it costs" was unclear | Fixed: the win card shows the helper's books (earned, refused). |
| Practice room 2 said "Take the stairs" | Fixed. |
| "You got away." banner showed under Busted | Fixed: the banner is cleared on Busted, laser and time-up. |
| "$5.00 limit registered" showed on the title screen | Fixed: it is hidden until the run starts, and it now says the test money is paid by Kiriko, not you. |
| ETH quote jargon in the helper's offer | Fixed: plain dollars on screen; the quote stays in For judges. |
| Free stairs vs paid shortcut was not equally clear | Fixed: the goal hint says "Free: take the stairs (-5s). Fast: pay the helper". |
| Broken AI table in the README, stale docs/ai, FEEDBACK, RULES-NOTES, SELF-AUDIT | Fixed. |
| README said 15–25 s; real runs took 45–50 s | Fixed. |
| `.env.example` names did not match the server | Fixed (names only). |
| Unused three.js packages | Removed. |
| No contract unit tests | Open. The live runs prove approve, refuse and revoke. |
| Uniswap feedback form not sent | Open. I send it myself. |

## Round 2: top complaints and what I did

| Complaint | Status |
| --- | --- |
| No demo video; no hosted build | Open (same as round 1). |
| Browser could pick the $5 cap; charge auto-made a new helper for an unknown run | Fixed: the server sets the cap, an unknown run gets 404, and new runs are rate-limited per visitor. Checked live in run 4. |
| No unit tests for the spend-gate contract | Fixed: `tests/spendGate.test.mjs` compiles the real `.sol` file and tests allow, block, revoke and operator-only in an in-memory EVM. `npm test` now runs 12 tests. |
| AI disclosure table still split by a blank line | Fixed in the README and `docs/ai/README.md`. |
| `npm test` missing from the JUDGES command block | Fixed. |
| ENS reputation link (`kiriko.hedera`) fetched but never shown | Fixed: the For judges drawer links the helper's Hedera account and its HCS topic. |
| Helper costs vs revenue not shown | Partly fixed: the README Hedera row gives the gas cost per run against the fees. |
| Uniswap looked contrived | Explained: the budget stays in USDC so a $5 limit means $5; the helper picks its own payout token in ENS; Uniswap bridges the two. |
| Smoke for sale in room 2 (no guard); Fire enabled after the run ended | Fixed. |
| "They caught you" showed in green | Fixed: fail lines are red, the win line is green. |
| Live screenshots clipped and stale | Retaken at full height in live run 4. |
| Only two rooms and one guard | Open. More rooms are out of scope before the deadline. |
| Uniswap feedback form | Open. I send it myself. |

## Round 3: what is still keeping it below 10

All three put the same two items first: **no demo video** (rubric row 16 is 0) and **no hosted build** (row 5 is 1). Neither can be fixed in code. Other notes:

| Complaint | Status |
| --- | --- |
| Uniswap feedback form not sent | Open. I send it myself. |
| Practice screenshots older than the last UI fix; README typo; cost numbers mixed gas and payout | Fixed after round 3. |
| Title card did not say who pays | Fixed: "No wallet needed: it is test money, paid by Kiriko." |
| A failed swap or payout after an approved spend cannot be resumed (Codex) | Open. A retry would book a second spend; the $5 cap still holds. |
| Run one session with a USDC payout record to show the swap being skipped (DeepSeek) | Open. |
| Dark playfield vs cream interface; only two rooms (DeepSeek, Codex) | Open. Out of scope before the deadline. |

These were three rounds, the most planned. No reviewer gave 10/10.

## Round 4 (hosted game, resume after a failed payment, warm playfield)

I told the reviewers that the demo video is still to be recorded by the builder (script ready in `docs/DEMO-SCRIPT.md`). Row 16 stays 0 until it is recorded.

| Complaint | Status |
| --- | --- |
| Demo video | Open. The builder records it; the script is ready. |
| Rate limit counted every Render visitor as one (all share the proxy address) (Gemini) | Fixed: the visitor address Render forwards is used. |
| Stale "not hosted" text in the self-audit, rules notes, audit list (Gemini, Codex) | Fixed. |
| Live screenshot clipped at the bottom (Gemini) | Fixed: retaken full page. |
| Machine-readable setup (DeepSeek, Codex) | Added `docs/judge-setup.json`, linked from JUDGES.md. |
| Unfinished payments live only in the server's memory; a restart loses them (DeepSeek, Codex) | Open, and stated as a limit. The approved spend and every finished step are on-chain; only the in-memory retry would be lost. |
| No tests for game feel (chase, donut, lasers) (DeepSeek) | Open. Shown in screenshots and live runs. |
| Uniswap feedback form not sent; exact Hedera prize track not named | Open. I send the form myself. |
| Helper's gas cost not on the win card (Gemini) | Open. Costs are in the README and live log. |
