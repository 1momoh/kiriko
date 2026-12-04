## 1) What's solid

- **Spend-gate evidence is concrete and well-chosen.** Five distinct HashScan txs cover the full lifecycle: over-cap blocked ($14.50), two allowed spends ($4.20, $3.10), revoke, and post-revoke rejection ($1.50). The "tx succeeds, spend doesn't" framing is the right way to describe a revert-free gate, and the links are specific.
- **The 120 USDC loop is end-to-end and traceable.** Deposit → Uniswap swap → HCS proof → ETH payout → USDC payout, each with a distinct tx hash. The Scout/Scribe split (66/54) is internally consistent with the swap amount.
- **ENS payout records are specific** (two text txs, resolver proxy address, per-agent `kiriko.payout` / `kiriko.hedera` keys). This is real, checkable work.
- **Honesty disclosures are unusually good.** Practice-mode disclaimer, "dollar units not HBAR," "operator records HCS before release," no hosted dashboard, no video, no Profitable claim — these preempt the most likely reviewer objections.
- **Self-audit is candid** (27/32, explicit 0 on video, 1s on hosting/unit tests/AGENTS.md).

## 2) Honesty / evidence gaps

- **"The contract records a blocked or revoked attempt on-chain"** — this is the strongest claim and the least evidenced. The linked txs are the *attempts*; nothing in the milestone shows the on-chain *record* of the block/revoke (event log, storage write, or a read-back). A skeptical reviewer will ask: where on-chain is the block recorded, and can I see it? Same for "revoke" — what state changed, and where is that observable?
- **"$14.50 over-cap blocked"** — the cap value itself is never stated. Without the cap, "over-cap" is unverifiable from the link alone.
- **HCS sequences 3 and 4** are cited but not quoted. What do they contain, and do they actually bind the Sepolia payout txs? "Operator records the topic and sequence before release" is honest, but it means the HCS proof is *advisory*, not enforced — worth stating that plainly rather than implying cross-chain verification.
- **Uniswap swap "Scout's 66 USDC share"** — the swap tx is given, but the 66 USDC → 0.001392 ETH rate and fee tier aren't checked against the pool. Fine, but don't call it "Scout's share" unless the deposit→split accounting is shown.
- **Brand claims are unverifiable from the milestone.** "Option B in header, favicon, wordmark, OG banner, README" and "Kirkio→Kiriko corrected everywhere" — no file paths, no screenshot, no grep output. "Options A and C stay only in a local brand folder, not in the repo" is a claim about *absence*; a reviewer can't confirm it without a repo link or `git ls-files` output.
- **"npm run verify is 15/15, keyless"** — no output pasted, no CI link. Easy to fix, currently just an assertion.
- **Contract 0.0.11720604 / 0x84be…4930** — no source verification link (HashScan "contract" tab / Sourcify). Without verified source, the gate logic is unauditable.
- **ENSv2 on Sepolia** — worth confirming the resolver proxy is the canonical ENSv2 resolver and that the text records are readable via a public resolver call, not just the write txs.

## 3) Fix before submission

1. **Paste the on-chain block/revoke record** — the event log or storage read showing the blocked attempt and the revoked state, with a HashScan link to the *contract* (not just the tx). This is the single biggest gap.
2. **State the cap value** and show it matches the $14.50 rejection.
3. **Quote HCS seq 3 and 4 contents** and explicitly label the HCS→
