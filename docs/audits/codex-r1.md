**Overall 6/10. Ship rubric 19/32.** Rows 1–6 all scored above zero, but Kiriko falls seven points short of the 26-point threshold. The repo also says the required demo video has yet to be recorded. [Self-audit](/Users/a87/Projects/kiriko/docs/SELF-AUDIT.md)

| Area | Score | Judge’s assessment |
|---|---:|---|
| Fun and playability | 7/10 | Flashlight cones, cover, donut distractions, and a free stairs route give the 65-second run real choices. Two rooms limit replay value, and the documented 15–25 second live payment stalls the chase. Scored from code and screenshots. [Engine](/Users/a87/Projects/kiriko/src/game/engine.ts) |
| Grandma rule | 6/10 | “Grab the case and escape” lands immediately. “Live testnet,” ETH quotes, a wall of shortcuts, and a goal that points to the paid door make the first move and the stakes of spending harder to understand. [Title screen](/Users/a87/Projects/kiriko/docs/screenshots/kiriko-title.png) |
| Visual polish | 8/10 | The cream-and-ink HUD, chunky wordmark, and raccoon sprites give it a distinct arcade identity. The repetitive slate grid feels plain next to the illustrated UI, and the action panel is clipped in the chase screenshot. [Chase screen](/Users/a87/Projects/kiriko/docs/screenshots/kiriko-gameplay-chase.png) |
| Sponsor fit | 6/10 | **Hedera** gates paid actions and logs refusals, but operator-funded purchases show neither profitability nor an agent executing DeFi on Hedera. **ENS** determines the payout address and token via a configured resolver. Reputation and discovery are thin. **Uniswap** executes the ETH-denominated payout route in code, with recorded swap evidence. The supported USDC route pays directly. [Settlement code](/Users/a87/Projects/kiriko/server/chain.mjs) · [Official prize criteria](https://ethglobal.com/events/agenticmarkets/prizes) |
| ETHGlobal rules | 6/10 | The last 40 commits are mostly small and topical, with the earliest timestamp after the documented kickoff. Testnet use is fine, and the plan names three partners. README and `docs/ai` disclosures exist, but the file coverage is uneven after the pivot. The repo says the video is unrecorded. Actual prize selections remain unverified. [Rules notes](/Users/a87/Projects/kiriko/docs/RULES-NOTES.md) · [AI disclosures](/Users/a87/Projects/kiriko/docs/ai/README.md) · [Official event details](https://ethglobal.com/events/agenticmarkets/info/details) |

`npm run verify` exited successfully with **7/12 passed and five network checks skipped**. I inspected the screenshots and source. A fresh-clone run and interactive play remain unverified. The build would write files, so I skipped it under the review-only constraint. Explorer links received credit as recorded evidence, with settlement still awaiting independent confirmation.

| # | Score | Evidence |
|---:|---:|---|
| 1 | 1 | README gives a keyless setup path. Fresh-clone execution is unverified, and the Node version appears only in CI. |
| 2 | 2 | Practice mode and recorded receipts give judges a credible short path without a wallet, key, or account. |
| 3 | 1 | One verifier command works. The guide omits its expected output, and the self-audit still claims `15/15`. |
| 4 | 1 | Claims table links code and receipts. Most checks assert strings, file presence, or receipt fields. |
| 5 | 1 | Testnet contracts and transactions are linked. The repository provides no hosted game URL. |
| 6 | 1 | MIT licence and dated history are present. Disclosure coverage is uneven, and secret hygiene remains unverified. |
| 7 | 1 | The mechanism is clear. Evidence of a real customer or spending problem is missing. |
| 8 | 2 | All three sponsor integrations serve operational roles in the live ETH purchase route. |
| 9 | 1 | There is a claims table, but the judging criteria still describe the earlier crew settlement product. |
| 10 | 1 | Three partners are mapped. Hedera eligibility is unproven, and Uniswap feedback is still pending per `FEEDBACK.md`. |
| 11 | 1 | Server-side custody is explained. The guide omits signer roles, cap authority, and partial settlement behavior. |
| 12 | 2 | Linked overspend and revoke evidence includes HCS sequence references. |
| 13 | 2 | Practice, recorded testnet evidence, deterministic helper logic, and live latency are disclosed. |
| 14 | 1 | CI runs verification and build. Behavioral regression tests are missing. |
| 15 | 1 | `JUDGES.md` gives runnable commands. It lacks versioned setup metadata and retains stale Room 2 copy. |
| 16 | 0 | The self-audit says the demo is unrecorded. |

**Top five fixes**

1. **[README.md](/Users/a87/Projects/kiriko/README.md)** — Record and link a real-time, 2–4 minute demo in the builder’s own voice. Show a paid shortcut, an overspend refusal, and FIRE.
2. **[server/index.mjs](/Users/a87/Projects/kiriko/server/index.mjs) and [server/chain.mjs](/Users/a87/Projects/kiriko/server/chain.mjs)** — Enforce the advertised $5 cap server-side and price offers on the server. Make charge retries idempotent so a failure after Hedera approval can recover without consuming the budget twice.
3. **[JUDGES.md](/Users/a87/Projects/kiriko/JUDGES.md) and [scripts/verify.mjs](/Users/a87/Projects/kiriko/scripts/verify.mjs)** — Link a hosted keyless build, state Node 20 and the expected verifier output, and add behavioral checks for approval, refusal, and post-FIRE rejection.
4. **[README.md](/Users/a87/Projects/kiriko/README.md), [docs/RULES-NOTES.md](/Users/a87/Projects/kiriko/docs/RULES-NOTES.md), and [FEEDBACK.md](/Users/a87/Projects/kiriko/FEEDBACK.md)** — Map the current game to official prize criteria, document the Hedera eligibility gap, show what judges can discover through ENS, and submit the Uniswap feedback.
5. **[src/App.tsx](/Users/a87/Projects/kiriko/src/App.tsx) and [src/game/engine.ts](/Users/a87/Projects/kiriko/src/game/engine.ts)** — Lead with a safe movement prompt and two visibly equal route choices: free stairs or a $1.50 shortcut. Explain who funds the test money at the first offer.

```json
{"overall":6,"areas":{"fun":7,"grandma":6,"visual":8,"sponsor_fit":6,"ethglobal_rules":6},"rubric_total_of_32":19,"rubric_rows":{"1":1,"2":2,"3":1,"4":1,"5":1,"6":1,"7":1,"8":2,"9":1,"10":1,"11":1,"12":2,"13":2,"14":1,"15":1,"16":0},"top_issues":["README.md — Record and link a real-time 2–4 minute demo in the builder’s own voice showing payment, refusal, and FIRE.","server/index.mjs and server/chain.mjs — Enforce the $5 cap and offer prices on the server and make settlement retries idempotent.","JUDGES.md and scripts/verify.mjs — Link a hosted keyless build, document Node 20 and expected output, and test approval, refusal, and post-FIRE rejection.","README.md, docs/RULES-NOTES.md, and FEEDBACK.md — Map the game to official prize criteria, document the Hedera gap, show ENS discovery, and submit Uniswap feedback.","src/App.tsx and src/game/engine.ts — Teach movement safely, make the free stairs and paid shortcut equally visible, and explain who funds the test money."]}
```