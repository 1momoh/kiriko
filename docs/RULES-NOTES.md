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
- **Hosting:** one **Render** web service (not Vercel) serves the game and the payment backend: https://kiriko.onrender.com (config in `render.yaml`)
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
| 1 | **Hedera** | An agent that earns more than it costs: the helper earns fees under a $5 cap on spend-gate `0.0.11720604`, its overcharge is refused on-chain, FIRE revokes it, and HCS `0.0.11720140` keeps its public books. **Most Profitable** is not claimed. |
| 2 | **ENS** | `kirikoscout.eth` is the helper's name, its payout address and token (`addr`, `kiriko.payout`, read live before every charge), and its link to its Hedera history (`kiriko.hedera`). |
| 3 | **Uniswap** | Live Uniswap v3 on Sepolia (QuoterV2 + SwapRouter02) swaps USDC to ETH before every paid action. Feedback in [`FEEDBACK.md`](../FEEDBACK.md); form at https://developers.uniswap.org/hackathon-feedback submitted on 6 Dec 2026 (confirmation: "Thanks for sharing your feedback"). |

## Judging Criteria (how Kiriko answers them)

1. **Technicality**: live Hedera spend-gate + HCS, live ENS lookup, live Uniswap swap and payout, all from one game action. Two full live runs are recorded in [`docs/live/live-test-2026-12-04.md`](live/live-test-2026-12-04.md).
2. **Originality**: a paid AI helper as a game character whose greed is refused on-chain mid-heist.
3. **Practicality**: the pattern (the agent asks, the contract decides, the owner can fire) fits any AI agent that spends money. Real example: the Freysa agent lost $47,000 to one message in Nov 2024.
4. **UX**: grandma-level words, a goal line, sentence-style action pills, no wallet, Practice mode.
5. **Wow**: a red flashlight cone, a refused $6.50 grab on Hedera, and a FIRE button that revokes on-chain.

## Security & Compliance Checklist

- **No secrets in git:** Never commit `.env`, private keys, or API keys. Only `.env.example` with placeholders is committed.
- **Testnets only:** Ethereum Sepolia and Hedera Testnet exclusively — no mainnet funds or keys.
- **Honest labelling:** Clearly separate real testnet accounts/transactions from demo job data. Never present a separate test swap as the job's settlement swap.
