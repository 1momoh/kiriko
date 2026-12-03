# ETHGlobal Agentic Markets — Rules & Compliance Notes

Reference notes for Kiriko's submission to **ETHGlobal Agentic Markets**.

## Official Links

- Event home: https://ethglobal.com/events/agenticmarkets
- Prizes: https://ethglobal.com/events/agenticmarkets/prizes
- Rules & details: https://ethglobal.com/events/agenticmarkets/info/details

## Submission Deadline & Track

- **Deadline:** Sunday, 6 December 2026, **6:00 PM WAT** (**17:00 UTC** / **12:00 PM EST**)
- **Track:** Classic track
- **Builder:** Solo builder (`1momoh`), writing in first person ("I")
- **Repository:** https://github.com/1momoh/kiriko (created empty after kickoff on 3 Dec 2026, 11:37 PM WAT)
- **Hosting:** Static site deployed later to **Render** (not Vercel)
- **Licence:** MIT (`LICENSE`)

## Commit & Originality Rules (Classic Track)

- All project code must be written after kickoff. No pre-kickoff project code is imported.
- Standard open-source libraries (React, Vite, TypeScript, SDKs) are allowed and disclosed in `README.md`.
- Public repo with verifiable commit history starting after kickoff.
- Do not submit the same project to another hackathon or prior event.

## Video Rules

- **Length:** 2 to 4 minutes
- **Quality:** 720p or higher, clean screen capture (no phone recording of a screen)
- **Pacing:** Real time — no speed-up
- **Audio:** Builder's own voice narrating directly — no text-to-speech (TTS)

## AI Disclosure Rules

- ETHGlobal requires honest disclosure of AI assistance.
- Per-file AI usage notes, specs, and condensed prompts live in [`docs/ai/`](ai/README.md), with a plain summary in [`README.md`](../README.md).
- Commit messages omit AI tool names and `Co-authored-by` trailers.
- Do not create `AGENTS.md` or `CLAUDE.md`; judge instructions live in [`JUDGES.md`](../JUDGES.md).

## Partner Prize Selections (Max 3 Partners)

ETHGlobal allows up to **3 partner prize selections**. If one partner offers multiple tracks, selecting multiple tracks under that same partner counts as **1 partner slot** (for example, Hedera tracks share 1 partner slot).

| Slot | Partner | Track(s) & Requirements |
| --- | --- | --- |
| 1 | **Hedera** | **Smartest DeFi** (primary): per-agent Hedera accounts, proof-of-work log release on Hedera, on-chain spend cap + revoke, profit and margin visible on HashScan. **Most Profitable** (conditional): only selected if a real third-party payer participates in the demo. |
| 2 | **ENS ($5k)** | Live Sepolia ENS names for agents (`kirikoscout.eth`, `kirikoscribe.eth`), used for discovery and storing each agent's payout-token preference (`kiriko.payout`). |
| 3 | **Uniswap ($3k)** | Live Uniswap v3 integration on Ethereum Sepolia, written developer feedback in [`FEEDBACK.md`](../FEEDBACK.md), submitted feedback form at https://developers.uniswap.org/hackathon-feedback, and exact source line pointers in [`README.md`](../README.md). |

## Judging Criteria

1. **Technicality** — working cross-chain settlement mechanics, on-chain safety checks (cap + revoke), verifiable testnet state.
2. **Originality** — one-payment crew settlement where each agent declares its own payout token via ENS and proves work on Hedera before funds unlock.
3. **Practicality** — solves a real multi-agent payment problem without manual double-swapping or uncapped agent spending.
4. **UX** — understandable at a glance, works in demo mode with zero wallet or API key, clear profit/margin numbers and plain-English flow.
5. **Wow** — clean upside-down K layout tying the single client payment to two independent agent payout lanes with live explorer proofs.

## Security & Compliance Checklist

- **No secrets in git:** Never commit `.env`, private keys, or API keys. Only `.env.example` with placeholders is committed.
- **Testnets only:** Ethereum Sepolia and Hedera Testnet exclusively — no mainnet funds or keys.
- **Honest labelling:** Clearly separate real testnet accounts/transactions from demo job data. Never present a separate test swap as the job's settlement swap.
