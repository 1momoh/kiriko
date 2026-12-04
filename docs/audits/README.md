# Outside audits

Three AI reviewers read the repo, the docs, the live receipts and the screenshots. Each gave a score out of 10. They only reviewed and never committed. Their full answers are in this folder, word for word.

Each one checked: fun, the grandma rule (plain words), visual polish, sponsor fit (Hedera, ENS, Uniswap), ETHGlobal rules, and the hackathon self-audit rubric (16 rows, scored 0–2).

| Round | Date (WAT) | Codex (gpt-6.2-sol) | Gemini (agy) | DeepSeek (deepseek-reasoner) |
| --- | --- | --- | --- | --- |
| 1 | 4 Dec 2026, afternoon | 6/10, rubric 19/32 | 7/10, rubric 20/32 | 6/10, rubric 22/32 |

## Round 1: top complaints and what I did

| Complaint | Status |
| --- | --- |
| No demo video | Open. I need to record it in my own voice (2–4 min). |
| No hosted build | Open. Render deploy is planned. |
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
