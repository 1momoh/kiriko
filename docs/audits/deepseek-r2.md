<!-- model: deepseek-reasoner -->
# Kiriko — audit round 2

Round 1's fixes are mostly real. I checked `src/game/engine.ts`, `src/App.tsx`, `server/index.mjs`, `scripts/verify.mjs`, `JUDGES.md`, the live receipts and the screenshots against the complaint list. Titles, goal line, Busted card, pause, pill redesign, room-2 message in practice, the hidden limit line, the lost ETH jargon, the expected verify output, `npm test` in CI and `server/validate.mjs` all check out. The two big open items (video, hosting) are still open, and a few quieter issues remain.

## Area scores

**1. Fun and playability — 6.**
The loop is coherent: patrol, red cone → 6s chase, hide behind cover, donuts, smoke, sprint, two rooms, shared 65s alarm, case, exit. It has juice (shake, hit flash, chase border, sound cues). But the whole game is one guard and two rooms; Room 2 is static lasers only. A run is 60–90 seconds. That is a tech demo with a game wrapper, not yet a game you replay.

**2. Grandma rule — 6.**
The main pitch, goal chip and sentence-style pills are genuinely plain. "Fire the helper and cancel its spending" is good. But the crypto understory ("AI helper", "spending limit", "revoke", "$5 limit registered (practice)") still needs decoding. The game is playable without understanding it, which is the right call — but the "why it matters" is not visible on screen.

**3. Visual polish — 7.**
Cream/ink cards with a gold inner edge, hand-drawn wordmark, sentence pills, a speech bubble with a "Fair offer" tag, dark slate playfield with sketchy sprites and a soft red flashlight cone — this is a real art direction, not generic AI slop. Two nitpicks: the cream editorial UI and the dark pixel playfield are two visual languages; and the chase red frame is quite loud against the cream chrome.

**4. Sponsor fit — 7.**
- **Hedera** is the strongest: a real `trySpend` / `revoke` contract at `0.0.11720604`, a real overcharge refusal, HCS receipts, a FIRE outcome. Necessary, with a clean live proof.
- **ENS** is moderate: `kirikoscout.eth`'s `addr` + `kiriko.payout` are read live on every charge, and `kiriko.hedera` links to its HCS history. Nice identity story, though a config variable would work technically.
- **Uniswap** is the weak leg. A swap to ETH is only required because "the helper's ENS record asks for ETH" — a constraint the builder introduced. Real and on the critical path, yes, but not required by the problem.

**5. ETHGlobal rules — 4.**
AI disclosure per file in README + `docs/ai/`, three partners, small frequent commits, testnet-only, `verify` with stated expected output — all fine. The demo video does not exist. That is a hard submission rule; without it the entry cannot be graded on its strongest axis.

## Self-audit rubric — 26/32

Row 4 is 1 (behavior claims like "guard patrols a loop" and "changes the loop every lap" have code and a check but no test). Row 5 is 1 (contracts/HCS live with links, game not hosted). Row 8 is 1 (Hedera necessary, ENS moderate, Uniswap contrived). Row 14 is 1 (7 tests; no contract tests, no E2E). Row 16 is 0 (video not recorded). Row 6 stays at 2 (MIT, AI disclosure, `.env.example` only placeholders, repo started after kickoff). No 0 in rows 1–6, total meets the 26 threshold, but the score is propped up by tidy docs rather than by the demo artifact.

## Top 5 issues (highest leverage first)

1. **Demo video not recorded.** No file. Blocks the ETHGlobal video rule entirely. **Fix:** record 2–4 min, own voice, real-time capture, showing one full Practice run (and cut-away to the live receipts); add a "Demo video" section with the link to `README.md` and `JUDGES.md`.
2. **Game not hosted.** Judge has to clone. `README.md`, `JUDGES.md` (deploy to Render per `docs/RULES-NOTES.md`; wire env vars; keep Practice mode as the default for a no-wallet 60-second play). Add the URL above the title card and to the top of `JUDGES.md`.
3. **No contract unit tests for `KirikoSpendGate.sol`.** The whole "hard limit" story rests on an untested contract. **Fix:** add `tests/spendGate.test.*` covering register → spend-under-cap → overspend blocked → revoke → spend-after-revoke refused; wire it into `.github/workflows/ci.yml` and the "Claims table" in `README.md`. This lifts rubric rows 4 and 14.
4. **`server/index.mjs` silently mints a new $5 agent for an unknown/missing `sessionId`.** A loop against `/api/door/charge` yields unlimited $5 caps — the cap story is a client-side convention, not a hard limit. **Fix:** require a valid `sessionId` and return 404 rather than calling `registerGameFixerAgent` on the fly.
5. **Uniswap is on the critical path but not necessary to the problem.** The "USDC → ETH because the ENS record asks for ETH" loop is circular. **Fix:** either make ETH genuinely load-bearing (e.g. the helper's payout service is ETH-only and the UI shows that), or drop the Uniswap track claim from `README.md` and keep it as a "we also do this" note. If kept, add one sentence to `FEEDBACK.md` and to the "why necessary" row in `README.md` that explains why the game needs ETH, not just the helper.

```json
{"overall": 6, "areas": {"fun": 6, "grandma": 6, "visual": 7, "sponsor_fit": 7, "ethglobal_rules": 4}, "rubric_total_of_32": 26, "rubric_rows": {"1":2,"2":2,"3":2,"4":1,"5":1,"6":2,"7":2,"8":1,"9":2,"10":2,"11":2,"12":2,"13":2,"14":1,"15":2,"16":0}, "top_issues": ["No demo video recorded; add one (own voice, 2-4 min) and link it in README.md and JUDGES.md", "Game not hosted; deploy to Render and link from README.md and JUDGES.md", "No unit tests for contracts/KirikoSpendGate.sol; add tests, wire into CI, and list in README claims table", "server/index.mjs auto-creates a fresh $5-capped agent when sessionId is unknown/missing; require a valid session and return 404", "Uniswap swap is on the path but contrived (ETH is only needed because the ENS record asks for it); make ETH load-bearing or soften the 'necessary' claim in README.md and FEEDBACK.md"]}
```