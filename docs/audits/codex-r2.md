**Kiriko scores 7/10 overall and 23/32 on the ship rubric.** Rows 1–6 all earned credit. The entry falls three points short of the ship threshold, and the required demo video is still unrecorded.

| Area | Score | Round 2 judgment |
|---|---:|---|
| Fun and playability | 7/10 | The engine gives players meaningful choices: break line of sight, throw a donut, spend on smoke, or take the stairs. Two rooms and one guard limit replay, and a 45–50 second live payment interrupts the chase. [Engine](/Users/a87/Projects/kiriko/src/game/engine.ts) · [Live runs](/Users/a87/Projects/kiriko/docs/live/live-test-2026-12-04.md) |
| Grandma rule | 7/10 | The goal, retry, and FIRE copy are clear. The title card gives beginners a dense key list and leads with “Live testnet.” The in-game goal still points to the paid door first and puts the free stairs in a smaller hint. [Title](/Users/a87/Projects/kiriko/docs/screenshots/kiriko-title.png) · [Engine](/Users/a87/Projects/kiriko/src/game/engine.ts) |
| Visual polish | 8/10 | The cream-and-ink panels, rough lettering, and character sprites give it a recognizable identity. The dark tile grid looks plainer than the interface. FIRE is fully visible in the reviewed chase screenshot, and the Busted card shows the corrected message. [Chase](/Users/a87/Projects/kiriko/docs/screenshots/kiriko-gameplay-chase.png) · [Busted](/Users/a87/Projects/kiriko/docs/screenshots/kiriko-busted.png) |
| Sponsor fit | 7/10 | Hedera governs approvals and revocation. The win card shows fees and refusals, while profitability remains unproven. ENS determines who gets paid and in which token. `kiriko.hedera` gives a trail to receipts, with weak in-game discovery. Uniswap supplies the ETH requested by the current ENS record, and the backend has a direct-USDC path if that preference changes. [Settlement code](/Users/a87/Projects/kiriko/server/chain.mjs) · [Prize criteria](https://ethglobal.com/events/agenticmarkets/prizes) |
| ETHGlobal rules | 6/10 | The latest 40 commits show frequent, focused changes. The documented three partners fit the limit, and the game uses testnets. The repo explicitly says the 2–4 minute builder-voiced video is unrecorded. Both AI disclosure tables still have a blank line that breaks the latest attribution rows. Actual prize selections remain unverified, and Uniswap feedback is marked pending. [Event rules](https://ethglobal.com/events/agenticmarkets/info/details) · [AI disclosures](/Users/a87/Projects/kiriko/docs/ai/README.md) · [Feedback](/Users/a87/Projects/kiriko/FEEDBACK.md) |

`npm run verify` returned **`7/12 passed (5 network skipped)`**, matching the documented offline output. I inspected source and screenshots. Fresh-clone play and live receipts remain independently unverified. I skipped the build because it writes files.

| # | /2 | Evidence |
|---:|---:|---|
| 1 | 1 | README now specifies Node 22.18+ and startup commands. Fresh-clone execution remains unverified. |
| 2 | 2 | Practice mode and recorded receipts provide a credible keyless five-minute path. |
| 3 | 2 | One command, explicit expected output, and a matching offline run. |
| 4 | 1 | Claims link to code and receipts. Tests miss the cap override and settlement failure cases. |
| 5 | 1 | Linked testnet contracts and transactions. Hosted game still pending. |
| 6 | 1 | MIT license and dated history support compliance. Disclosure formatting remains broken, and secret hygiene was only partially checked. |
| 7 | 2 | Clear spending mechanism and the linked Freysa incident. |
| 8 | 2 | Hedera, ENS, and Uniswap each perform a distinct job in the demonstrated ETH purchase path. |
| 9 | 2 | The README now maps judging criteria to concrete game features and evidence. |
| 10 | 1 | Three partner mappings exist. Hedera economics and track eligibility remain under-evidenced, and Uniswap feedback is pending. |
| 11 | 1 | Server custody is disclosed. The same private key signs on both chains, the browser chooses the registered cap, and partial settlement is undocumented. |
| 12 | 2 | Recorded refusal and revoke transactions with HCS sequence numbers. |
| 13 | 2 | Practice, deterministic helper logic, and live confirmation delays are disclosed. |
| 14 | 2 | CI runs verification, build, and seven declared unit tests. Contract and settlement coverage remain thin. |
| 15 | 1 | `JUDGES.md` gives commands, versions, and expected output in prose. Setup has no structured metadata. |
| 16 | 0 | Demo video is unrecorded. |

**Top five fixes**

1. Record and link a real-time, 2–4 minute demo in the builder’s own voice. Show the shortcut purchase, refusal, and FIRE. [README.md](/Users/a87/Projects/kiriko/README.md) · [JUDGES.md](/Users/a87/Projects/kiriko/JUDGES.md)
2. Set the cap to $5 on the server, derive prices from permitted offers, require an existing session, and make settlement retries resume without a second budget debit. Add regression tests for override, revoke, and partial settlement. [server/index.mjs](/Users/a87/Projects/kiriko/server/index.mjs:111) · [server/validate.mjs](/Users/a87/Projects/kiriko/server/validate.mjs) · [server/chain.mjs](/Users/a87/Projects/kiriko/server/chain.mjs:350)
3. Link a hosted, keyless judge build with Practice mode and the receipt drawer. [README.md](/Users/a87/Projects/kiriko/README.md) · [JUDGES.md](/Users/a87/Projects/kiriko/JUDGES.md)
4. Name the exact Hedera prize track and document its eligibility evidence. Show fee revenue and operating costs separately, make the ENS-to-HCS history clickable, and submit the required Uniswap feedback form. [docs/RULES-NOTES.md](/Users/a87/Projects/kiriko/docs/RULES-NOTES.md) · [src/components/JudgeDrawer.tsx](/Users/a87/Projects/kiriko/src/components/JudgeDrawer.tsx) · [FEEDBACK.md](/Users/a87/Projects/kiriko/FEEDBACK.md)
5. Teach arrow-key movement in the safe starting area, then show “Free stairs” and “$1.50 shortcut” as equal choices. Put “Kiriko pays” beside the first offer. [src/App.tsx](/Users/a87/Projects/kiriko/src/App.tsx) · [src/game/engine.ts](/Users/a87/Projects/kiriko/src/game/engine.ts:1371)

```json
{"overall":7,"areas":{"fun":7,"grandma":7,"visual":8,"sponsor_fit":7,"ethglobal_rules":6},"rubric_total_of_32":23,"rubric_rows":{"1":1,"2":2,"3":2,"4":1,"5":1,"6":1,"7":2,"8":2,"9":2,"10":1,"11":1,"12":2,"13":2,"14":2,"15":1,"16":0},"top_issues":["README.md and JUDGES.md — Record and link the real-time 2–4 minute builder-voiced demo.","server/index.mjs, server/validate.mjs and server/chain.mjs — Enforce the $5 cap and offer prices server-side, require an existing session, and test safe settlement retries and revocation.","README.md and JUDGES.md — Link a hosted keyless judge build with Practice mode and receipts.","docs/RULES-NOTES.md, src/components/JudgeDrawer.tsx and FEEDBACK.md — Document Hedera eligibility and costs, link ENS to its HCS history, and submit Uniswap feedback.","src/App.tsx and src/game/engine.ts — Teach movement in the safe starting area, give both routes equal visibility, and identify who pays beside the first offer."]}
```