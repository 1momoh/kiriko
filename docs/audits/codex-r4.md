**Round 4: 7.5/10 overall. Rubric: 25/32.** Rows 1–6 all score at least 1. Kiriko is one point short of its ship threshold, and the required demo video is still unrecorded.

| Area | Score | Judgment |
|---|---:|---|
| Fun and playability | 7/10 | Patrols, cover, donuts, sprint, and timed lasers give players real choices. Two rooms and one guard limit replay value. A 45–60 second payment freeze breaks the pace of a short heist. |
| Grandma rule | 7/10 | The title explains the heist and who pays. The first goal still points to the paid door while the hint offers free stairs. Dense key prompts and “Live testnet” make a cold start harder than it needs to be. |
| Visual polish | 8.5/10 | The retaken screenshots show warmer brown tiles, cream cards, heavy ink outlines, and distinctive sprites. It feels cohesive and specific to Kiriko. The floor grid and lasers remain visually plain beside the illustrated sprites. |
| Sponsor fit | 7/10 | Hedera decides whether a charge proceeds. ENS determines who gets paid and in what token, with a link to the helper’s track record. Uniswap is necessary for the current USDC-to-ETH path. The Hedera business pitch lacks independent revenue and evidence that the helper pays for its own inputs. The rules notes explicitly disclaim Most Profitable Agent. [Official partner criteria](https://ethglobal.com/events/agenticmarkets/prizes) |
| ETHGlobal rules | 6/10 | The latest 40 commits are small and frequent, and the first visible commit follows the documented kickoff. Both AI disclosure inventories are present. The repo lists three intended partners and testnet use. The builder-voiced video is missing, and the Uniswap feedback form is pending. [Submission rules](https://ethglobal.com/events/agenticmarkets/info/details) · [Partner criteria](https://ethglobal.com/events/agenticmarkets/prizes) |

**Round-three fixes checked.** The warmer palette is visible in the chase and refusal screenshots. Run 5 documents one $1.50 spend across two calls after an injected pre-payout failure, and the code skips completed steps on that retry. The README’s “never charged twice” promise goes further than the evidence. Pending state lives in memory, and transaction hashes are recorded after confirmation, so a restart or an ambiguous confirmation can defeat recovery. Run 6 earned hosting credit through its screenshot and linked receipts. Its shortcut and refusal were submitted from the page directly to the backend, so it leaves the full hosted gameplay path unverified. [Settlement code](/Users/a87/Projects/kiriko/server/chain.mjs:459) · [Live runs 5–7](/Users/a87/Projects/kiriko/docs/live/live-test-2026-12-04.md:80)

`npm run verify` returned `7/12 passed (5 network skipped)`. My environment could not reach Render or independently confirm the explorer evidence. I inspected the engine and screenshots without playing a run. I skipped the build because it writes artifacts, and fresh-clone startup remains unverified.

| Row | Score | Evidence |
|---|---:|---|
| 1. Fresh clone | 1 | README gives Node and startup commands. Clean-clone execution unverified. |
| 2. Keyless judge path | 2 | Practice plus recorded receipts gives a credible under-five-minute path. |
| 3. One-command verify | 2 | Expected online and offline outputs documented. Offline output matched. |
| 4. Claim coverage | 1 | Code and receipts cover core claims. Automated gameplay and settlement-recovery coverage is missing. |
| 5. Deployment | 2 | Render config, hosted screenshot, and linked Run 6 transactions. |
| 6. Compliance | 1 | MIT, disclosures, and dated history. Secret checks were limited to tracked filenames and the browser-source verifier. |
| 7. Mechanism and problem | 2 | One-sentence mechanism and sourced Freysa example. |
| 8. Sponsor necessity | 2 | The paid ETH path depends on the gate, resolver, and swap. |
| 9. Criteria mapping | 2 | README maps judging criteria to evidence. |
| 10. Track fit | 1 | All three partners mapped. The Hedera business case and Uniswap form remain incomplete. |
| 11. Trust model | 2 | Operator funding and server-held signing keys are documented. |
| 12. Adversarial evidence | 2 | Linked on-chain overspend refusal and revocation. |
| 13. Real vs. simulated | 2 | Practice, deterministic helper logic, testnets, and waits are disclosed. |
| 14. Tests and CI | 2 | Twelve test cases in source, including five contract cases. CI runs verify, tests, and build. |
| 15. Machine-readable setup | 1 | `JUDGES.md` has copyable commands and expected results. The browser walkthrough is manual. |
| 16. Video | 0 | Unrecorded. The script has a clear arc, but its timing is tight with live waits and it treats the rule-based helper disclosure as optional. |

**Top five fixes**

1. `docs/DEMO-SCRIPT.md`, `README.md`, `JUDGES.md` — Record and link a 2–4 minute builder-voiced demo. Trim confirmation waits with visible cuts and describe the rule-based helper in the main narration.
2. `server/chain.mjs`, `server/index.mjs`, `README.md` — Persist charge IDs and submitted transaction hashes, reconcile receipts before retrying, and qualify the recovery promise until those cases are tested.
3. `JUDGES.md`, `docs/live/live-test-2026-12-04.md` — Document a timed hosted run using normal controls through purchase, refusal, FIRE, and exit, with matching receipts.
4. `FEEDBACK.md` — Submit the required Uniswap form with the file link and update its status. [Official Uniswap requirements](https://ethglobal.com/events/agenticmarkets/prizes)
5. `README.md`, `docs/RULES-NOTES.md` — Name the exact Hedera prize sought and map its qualification criteria to evidence. The operator-funded fee demo currently supports the spend-control story.

```json
{"overall": 7.5, "areas": {"fun": 7, "grandma": 7, "visual": 8.5, "sponsor_fit": 7, "ethglobal_rules": 6}, "rubric_total_of_32": 25, "rubric_rows": {"1":1,"2":2,"3":2,"4":1,"5":2,"6":1,"7":2,"8":2,"9":2,"10":1,"11":2,"12":2,"13":2,"14":2,"15":1,"16":0}, "top_issues": ["docs/DEMO-SCRIPT.md, README.md, JUDGES.md: record and link a 2–4 minute builder-voiced demo with trimmed waits and the rule-based helper disclosure.", "server/chain.mjs, server/index.mjs, README.md: persist charge IDs and transaction hashes, reconcile receipts before retrying, and qualify the recovery promise.", "JUDGES.md, docs/live/live-test-2026-12-04.md: document a timed hosted run using normal controls through purchase, refusal, FIRE, and exit.", "FEEDBACK.md: submit the required Uniswap feedback form with the file link and update its status.", "README.md, docs/RULES-NOTES.md: name the exact Hedera prize sought and map its qualification criteria to evidence."]}
```