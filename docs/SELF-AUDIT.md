# Pre-submission self-audit

Scored as a fresh judge would: clone, read the README, run the stated commands. Scale is 0–2 per row, total 32. Ship target is ≥ 26/32 with no 0 in rows 1–6.

| # | Check | Score | Notes |
|---|---|---|---|
| 1 | Runs from a fresh clone using only the README | 2 | `npm install`, `npm run verify`, `npm run build`, and `npm run dev` are documented and work without a wallet or key. |
| 2 | Judge path < 5 min with no wallet, key or account | 2 | First screen and `npm run verify` are keyless. Live explorer links are public. |
| 3 | One-command verify with a stated expected output | 2 | `npm run verify` prints a pass count. README expected output matches `15/15 passed`. |
| 4 | Every README claim → check + code + test | 2 | Claims table maps the live job, spend-gate, ENS records, and the grandma main path. |
| 5 | Live deployment with explorer or tx links | 1 | Contracts and the 120 USDC job are live on Hedera Testnet and Ethereum Sepolia, with HashScan and Etherscan links. The dashboard UI is not hosted yet (Render is planned). |
| 6 | Compliance: licence, disclosures, no secrets, built in window | 2 | MIT licence, disclosures, no `AGENTS.md`/`CLAUDE.md`, `.env` gitignored, gitleaks clean on git history, repo started after kickoff. |
| 7 | One-sentence mechanism + real problem with evidence | 2 | Mechanism is in the README opening; the first screen states the everyday problem in plain words. |
| 8 | Sponsor tech is necessary | 2 | Uniswap converts the share, ENS holds payout preference, Hedera holds proof-of-work and the spend-gate. Removing any one breaks the job loop. |
| 9 | Judging criteria mapped to evidence | 2 | Criteria map in the README. |
| 10 | Track fit shown per ticked track | 2 | Hedera (Smartest DeFi), ENS, and Uniswap are each mapped. Most Profitable is explicitly not claimed. |
| 11 | Trust model / who holds which key | 2 | Trust table states that the job purse trusts the operator to confirm the Hedera proof. |
| 12 | Adversarial evidence (attacks, refusals, benchmark) | 2 | Live over-cap block, allowed retry, revoke, and post-revoke reject, with HashScan transaction links. |
| 13 | Real vs simulated + honest limits | 2 | Both are specific: practice walk-through vs live job, operator-checked proofs, dollar-unit spend-gate, no hosted UI yet, no video yet. |
| 14 | Tests + CI | 1 | `npm run verify` and GitHub Actions CI exist. There is no separate unit-test suite for the contracts beyond compile + live transactions. |
| 15 | AGENTS.md / machine-readable setup | 1 | `JUDGES.md` is the machine-readable path. `AGENTS.md` and `CLAUDE.md` are intentionally absent. |
| 16 | Demo video | 0 | Not recorded yet (ETHGlobal: 2–4 min, builder's own voice, no TTS). |

**Total: 27 / 32**

Rows scored 0 or 1:

- **5 (1):** testnet contracts and transactions are live and linked, but the dashboard is not hosted yet.
- **14 (1):** CI runs verify and the production build; contract unit tests are not in the repo.
- **15 (1):** `JUDGES.md` covers setup and claims; `AGENTS.md` is omitted by project rule.
- **16 (0):** no demo video yet.

No 0 in rows 1–6. The 0 in row 16 and the missing hosted UI should be fixed before final submission.
