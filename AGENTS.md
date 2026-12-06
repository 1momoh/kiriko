# Kiriko reviewer guide

Kiriko shows a helper agent that can earn money but can never spend past a $5 limit you set, with every spend and refusal on Hedera, a findable ENS name, and Uniswap swaps.

## Start here

Read [README.md](README.md) and [JUDGES.md](JUDGES.md) for the ETHGlobal Agentic Markets entry. Play the [live demo](https://kiriko.onrender.com) without connecting a wallet.

Use Node 22.18 or newer.

```sh
npm install
npm test
npm run build
npm run dev
```

Open http://localhost:5173 for local play. With testnet credentials configured on the server, **Live testnet** submits transactions to Sepolia and Hedera Testnet. A clean checkout runs in **Practice mode**, which simulates payments, refusals, and FIRE locally. **For judges** shows recorded testnet receipts in Practice mode.

## Prize claims

| Claim | Status | Implementation | Public proof |
| --- | --- | --- | --- |
| Hedera Most Profitable Agent | **Real** testnet earnings, spend cap, refusals, and revocation. **Demo** economics using testnet funds. | `contracts/KirikoSpendGate.sol:28–64` (operator, cap, FIRE); `server/chain.mjs:298–359` (HCS and cap registration), `379–467` (approval and refusal), `586–618` (paid receipt), `654–695` (FIRE receipt); `src/game/budget.ts:78–101` and `src/App.tsx:1012–1038` (helper books). | [HCS topic 0.0.11720140](https://hashscan.io/testnet/topic/0.0.11720140), [spend-gate 0.0.11720604](https://hashscan.io/testnet/contract/0.0.11720604), [run costs and balances](docs/live/live-test-2026-12-04.md#costs-and-balances). |
| ENS | **Real** Sepolia records and payouts for `kirikoscout.eth`. | `server/chain.mjs:211–234` (reads `addr`, `kiriko.payout`, `kiriko.hedera`), `374–378` (resolves at charge time), `525–576` (pays the resolved address). | [ENSv2 resolver](https://sepolia.etherscan.io/address/0x394D97E21E5aFb3f43cbA7b9C7DEa0a45919b00C), [record receipts](docs/live/ens-records.json), [Sepolia ETH payout](https://sepolia.etherscan.io/tx/0x9ea5c7cb0b27abee452072d0c4e41bc5e652fdfd86a82680861aef80fa68012b). |
| Uniswap | **Real** Sepolia v3 USDC → WETH swap and ETH payout. | `server/chain.mjs:236–280` (QuoterV2), `468–557` (SwapRouter02, unwrap, and payout). | [Shortcut swap](https://sepolia.etherscan.io/tx/0x869b2a53bd23dad6a3ae6ccb82899b874faf1be3ca70458866ba37681dfa38c0), [smoke bomb swap](https://sepolia.etherscan.io/tx/0xde02a3f988144aaa42f06658ced584ed3c61e53e8d80b58c0903e9e37622552b), [smoke bomb payout](https://sepolia.etherscan.io/tx/0xe562eef1989efc47bbe5a8f7c0b78e9479d1f1bc632465b48889e70ec67de9f6). |
| Hedera and ENS agent identity | **Real** HCS-14 UAID with a Hedera Testnet attestation and a Sepolia ENS text record. | `scripts/agent-identity.mjs:224–322` (UAID, profile, and attestation), `134–200` (ENS `agent-id`), `327–362` (public record). | [UAID and saved record](docs/live/agent-identity.json), [HCS-11 profile](https://hashscan.io/testnet/topic/0.0.11764058), [HCS attestation](https://hashscan.io/testnet/transaction/0.0.11702749-1796568894-918631909), [ENS `agent-id` transaction](https://sepolia.etherscan.io/tx/0x3d7a2ecca9b6de092a5f20a7ab4e71b17fc01a928229470b50c381d627c56d64). |

HCS-14 UAID

`uaid:aid:71MYM4NB2xwyVoTtp7pkJYHiVQ58TzhWNcDp1kv6caYZgJ7h18xueLLbAjyFZ5whjG;uid=0.0.11720140@0.0.11720138;registry=hol;proto=hcs-10;nativeId=hedera:testnet:0.0.11720138;domain=kirikoscout.eth`

## Feedback and limits

I submitted the Uniswap hackathon feedback form on 6 Dec 2026. The notes are in [FEEDBACK.md](FEEDBACK.md) at the repo root.

Live payments use Sepolia and Hedera Testnet only. I fund the testnet wallet that pays on behalf of judges. Pending payments are held in memory and a server restart can drop an in-flight payment.
