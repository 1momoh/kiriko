# Pre-submission self-audit

Scored as a fresh judge would: clone, read the README, run the stated commands. Each row is scored 0–2, for a total out of 32. To ship, the total must be at least 26 with no 0 in rows 1–6. Last updated 4 Dec 2026, after the first audit round (see [docs/audits/](audits/)).

| # | Check | Score | Notes |
|---|---|---|---|
| 1 | Runs from a fresh clone using only the README | 2 | `npm install`, `npm run dev` (Practice mode, no setup). Node 22.18+ is stated. |
| 2 | Judge path < 5 min with no wallet, key or account | 2 | Practice mode and the For judges drawer need nothing. |
| 3 | One-command verify with a stated expected output | 2 | `npm run verify` → `12/12 passed`. The offline result is stated too. |
| 4 | Every README claim → check + code + test | 2 | Claims map to receipts and code. Tests cover the spend-gate contract (allow, block, revoke, operator only), the helper's prices and the charge input checks. Game-feel claims (patrol, chase) are shown in screenshots, not tests. |
| 5 | Live deployment with explorer or tx links | 2 | The game is hosted at https://kiriko.onrender.com in live testnet mode. Contracts and live runs (local and hosted) are linked. |
| 6 | Compliance: licence, disclosures, no secrets, built in window | 2 | MIT licence, per-file AI disclosure in the README and `docs/ai/`, gitleaks clean, repo started after kickoff. |
| 7 | One-sentence mechanism + real problem with evidence | 2 | "The helper can only ask; a Hedera contract decides." Freysa lost $47,000 to one message (Nov 2024, linked). |
| 8 | Sponsor tech is necessary | 2 | Without the spend-gate there is no limit. Without ENS there is no payout address. Without Uniswap there is no ETH for the helper. |
| 9 | Judging criteria mapped to evidence | 2 | Table in the README and in `docs/RULES-NOTES.md`. |
| 10 | Track fit shown per ticked track | 2 | Hedera, ENS and Uniswap rows in the README, each in the partner's own words. |
| 11 | Trust model / who holds which key | 2 | Keys stay on the server; the browser has none; the spend-gate holds the limit. |
| 12 | Adversarial evidence | 2 | Live `OverspendBlocked` and revoke transactions with HCS sequence numbers, plus input-check tests. |
| 13 | Real vs simulated + honest limits | 2 | Practice mode, the local rule-based helper, latency, free-host sleep and the missing video are all stated. |
| 14 | Tests + CI | 2 | CI runs `npm run verify`, `npm test` (22 tests, 5 on the contract) and `npm run build`. |
| 15 | Machine-readable setup | 1 | `JUDGES.md` has the commands and expected output. `AGENTS.md` is left out on purpose. |
| 16 | Demo video | 0 | Not recorded yet (ETHGlobal: 2–4 min, the builder's own voice, no AI voice). |

**Total: 29 / 32.** There is no 0 in rows 1–6. Left to do before submitting: record the video (script in `docs/DEMO-SCRIPT.md`).
