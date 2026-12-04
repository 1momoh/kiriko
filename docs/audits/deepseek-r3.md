<!-- model: deepseek-chat -->
## Audit round 3 — Kiriko

**Overall: 7/10.** The game, the sponsor wiring, the receipts and the honesty are real. Two things keep it at 7 and no higher: **there is no demo video** (row 16 = 0, and ETHGlobal will not accept a submission without it) and **the game is not hosted** (row 5 = 1). Every other round-1/2 complaint is genuinely fixed — I checked each against the files, not the changelog.

**What I actually verified (not trusting docs/audits/README.md):**
- Server now sets the $5 cap itself, unknown sessions get 404, and 6 runs / 10 min / IP is enforced (`server/index.mjs`). Confirmed in code.
- `validateChargeInput` rejects bad rooms, purposes and amounts before any chain call (`server/validate.mjs` + tests).
- Spend-gate has 5 real unit tests in an in-memory EVM (`tests/spendGate.test.mjs`), CI runs verify + test + build (`.github/workflows/ci.yml`).
- `npm run verify` prints 12/12; offline path prints "7/12 passed (5 network skipped)" exactly as stated.
- `npm test` prints pass 12, fail 0, as stated.
- Room 2 message now says "Charge blocked: over your limit. Fire the helper and grab the case yourself." in both live and practice paths (`src/App.tsx`, `server/chain.mjs`).
- FIRE pill is disabled on run-over and after revoke; smoke pill says "No guards in this room" in room 2. Confirmed.
- The ETH quote is gone from the helper bubble; the title screen hides the "$5 limit registered" line.
- Both audit-round fixes I can check (browser picking cap, no unit test for the contract) are real fixes, not cosmetic doc edits.

**Where it still leaks points:** the demo video (row 16), no hosted build (row 5), Uniswap feedback form not sent (partner requirement, not the game), and the ETHGlobal submission would also need a hosting story because `npm run dev` will not run on a judge's laptop in under 5 minutes if `npm ci` pulls `solc` and `@ethereumjs/evm` on a slow connection (small, but real). Also, `JUDGES.md` step 2 says "Live testnet" if `.env` is present — that will never be true on a judge's machine, so the sentence is technically honest but confusing in the judge flow.

**Areas:**

1. **Fun and playability — 7/10.** Genuinely a game now: chase+hide, donuts, sprint bar, smoke, two rooms, race against a shared alarm. Guard patrol loop with per-lap wobble (`buildGuardLap`) is the right kind of cheap variety. Two rooms and one guard is still thin (round-2 "open" item). The click-to-throw reticle is a nice touch. The pay-to-open-shortcut vs take-the-stairs penalty (-5s) is a clean risk/cost decision. Docked for content depth and for the fact a player who never pays and never throws a donut can still win by walking past the guard.

2. **Grandma rule — 8/10.** Goal line is on-screen, sentence-shaped action pills, helper speech bubble, Busted / win / Paused cards. Pausing freezes the alarm explicitly. But: "Hedera spend limit", "5.00 limit registered on Hedera", "Test money only, paid by Kiriko, not you" are technical to an 89-year-old. She understands "the helper wants money, press FIRE to stop it" — the *why* (a contract, not the prompt, holds the limit) does not survive a no-explanation read. Docked.

3. **Visual polish — 8/10.** The cream/ink/gold palette, sketchy titles, sentence-pill HUD, cream `goal-box`, cream `Paused`/`Busted`/`Win` cards are cohesive and clearly not generic "AI purple gradient" slop. The screenshots read as one hand. Docked for the in-canvas look: slate-blue floor with dark furniture is a *different* palette from the cream UI chrome, so the playfield and the chrome look like two teams. Also `COVER` / `SHORTCUT` / `STAIRS` tag pills in the canvas are the weakest hand-drawn elements — they look like tooltips, not props.

4. **Sponsor fit — 8/10.**
   - **Hedera:** necessary. The game literally turns on the $5 cap and the on-chain refusal. HCS logs paid / refused / fired. Win card shows the helper's books. The "earns more than it costs" pitch in the README is honest (0.35 HBAR + 0.0003 ETH vs $1.50–$2.70 fees). Real.
   - **ENS:** mostly necessary. `resolver.addr` + a token record (`kiriko.payout`) are read live before every charge, so without ENS there is no payout address. The reputation angle (`kiriko.hedera` record pointing at the Hedera account) is genuinely used in the For judges drawer, not decorative. Docked because the token-select part of `kiriko.payout` reads like an extra record bolted on to justify Uniswap — a `kiriko.payout` field that also carries the chain+token is standardised-ish, but it is not the ENS brief's language.
   - **Uniswap:** *the weakest of the three as a judge would read it.* The brief is "a real swap in the flow" — true. But the swap is not load-bearing for the game or for the story; the reason in the README is "player keeps USDC so $5 means $5, helper picks its own token in ENS". That is a real engineering rationale, but a judge who reads "the helper could ask to be paid in any token" will also read "so you added a swap". Not decoration, but the least *necessary* of the three. Docked.

5. **ETHGlobal rules — 6/10.**
   - **Demo video:** not recorded. This is a hard fail on the rules checklist and stops submission.
   - **AI disclosure:** present and per-file in README + `docs/ai/README.md`. Commit messages omit AI/Co-authored. Good.
   - **Commit cadence:** 40 commits, mostly small, mostly frequent, all after kickoff. Good.
   - **≤3 partner prizes:** 3 partners, each one track. Good.
   - **Testnet only:** Sepolia + Hedera Testnet, `.env` never committed (verified `.env.example` has placeholders only). Good.
   - **Bonus friction:** the submission must include the video and a way for judges to reach the live app; that's not done.

6. **Self-audit rubric — 28/32.** Same as `docs/SELF-AUDIT.md` — I checked each row against files and I agree with the self-score. Row 16 must be 0. Row 5 is genuinely 1 (contracts + receipts linked, game not hosted). Rows 1–6 have no 0, so the ship gate (≥26, no 0 in 1–6) is met.

---

### Top 5 issues that would most raise the score

1. **`JUDGES.md` + submission:** record the 2–4 min demo in your own voice and add a hosted URL (Render was planned, `docs/RULES-NOTES.md`). Row 16 goes 0→2, row 5 goes 1→2, ETHGlobal rules 6→9. Fix: after recording, add a one-line "Watch: <url>" to the README top and to `JUDGES.md §1`.

2. **`FEEDBACK.md`:** the Uniswap form has not been submitted — partner prizes usually ask for the feedback link. Fix: submit at https://developers.uniswap.org/hackathon-feedback and paste the confirmation link into `FEEDBACK.md`.

3. **`src/App.tsx` and `docs/RULES-NOTES.md`:** make the ENS-token-select story load-bearing, not a side note. Right now `kiriko.payout` is `eip155:11155111/slip44:60`. Fix: run one demo session where the record is set to USDC (swap is actually skipped, per your own README) and screenshot the difference in `For judges`. That turns "Uniswap is decoration" into "Uniswap is what makes the ENS record do work".

4. **`src/game/engine.ts` + `src/styles.css`:** pull the playfield palette closer to the cream/ink chrome so the whole screen reads hand-drawn in one pass. Today the canvas is slate-blue with dark furniture and the chrome is cream — a first-time viewer sees two products. Fix: swap `PALETTE.slateFloor` for a warm cream-grey, redraw crate/cover props with the same ink line weight as the title card, drop the `COVER`/`SHORTCUT`/`STAIRS` tag pills in favour of hand-lettered signs.

5. **`src/game/engine.ts` and `src/App.tsx`:** two rooms and one guard for a 65-second loop is thin — a third room would also let you show a fresh paid decision, which is where the Hedera / ENS / Uniswap story lands. Fix (bounded): add one Room 3 (roof escape, one extra paid decision) behind the existing alarm, no new mechanics.

**One smaller thing not worth a top-5 slot but worth flagging:** `JUDGES.md §2` says "With `.env` configured (operator machine / hosted backend)" — no judge machine will have `.env`, so the intended judge path is Practice mode only, and the "Live testnet" badge will never show on a judge's laptop. That's honest, but the phrasing invites a judge to expect live mode and not get it. Rephrase to "Practice mode is what judges will see; live receipts are shown in For judges."

```json
{"overall": 7, "areas": {"fun": 7, "grandma": 8, "visual": 8, "sponsor_fit": 8, "ethglobal_rules": 6}, "rubric_total_of_32": 28, "rubric_rows": {"1":2,"2":2,"3":2,"4":2,"5":1,"6":2,"7":2,"8":2,"9":2,"10":2,"11":2,"12":2,"13":2,"14":2,"15":1,"16":0}, "top_issues": ["Record the 2-4 min demo in the builder's own voice and add a hosted URL (Render); JUDGES.md + README top (rows 5 and 16).", "Submit the Uniswap feedback form and paste the confirmation into FEEDBACK.md.", "Make the ENS token-select story load-bearing: run one session where kiriko.payout is USDC (swap skipped) and screenshot the difference in src/game/engine.ts + JudgeDrawer.", "Unify playfield and chrome palettes: warm the slate floor and redraw COVER/SHORTCUT/STAIRS tags to match the cream/ink hand-drawn style (src/game/engine.ts + src/styles.css).", "Add a third room to deepen the loop and give one more paid decision a place to land (src/game/engine.ts)."]}
```