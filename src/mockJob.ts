export type SpendEventStatus = "blocked" | "allowed" | "revoked-demo";

export type ProgressStepState = "done" | "current" | "upcoming";

export interface ProgressStep {
  id: string;
  label: string;
  detail: string;
  state: ProgressStepState;
}

export interface SpendGateEvent {
  id: string;
  label: string;
  detail: string;
  costUsd: string;
  capUsd: string;
  status: SpendEventStatus;
  reason: string;
}

export interface LiveLink {
  label: string;
  value: string;
  network: string;
  href: string;
  note?: string;
}

export interface AgentLane {
  id: "agent-a" | "agent-b";
  legLabel: string;
  role: string;
  ensName: string;
  ensNote: string;
  ensTxHref?: string;
  ensTxLabel?: string;
  plannedPayoutRecord: string;
  payoutToken: string;
  conversionNote: string;
  sharePercent: number;
  grossPayout: string;
  grossUsd: string;
  inputSpendUsd: string;
  netProfitUsd: string;
  marginPercent: string;
  hederaAccount: string;
  hederaAccountHref: string;
  proofLogStatus: string;
  proofLogTopicId: string;
  proofLogTopicHref: string;
  spendCapUsd: string;
  spendEvents: SpendGateEvent[];
  liveLinks: LiveLink[];
}

export interface DemoJob {
  id: string;
  title: string;
  storyLine: string;
  demoLabel: string;
  clientToken: string;
  clientDeposit: string;
  splitCaption: string;
  proofLogTopicId: string;
  proofLogTopicHref: string;
  uniswapTestTx: {
    label: string;
    detail: string;
    href: string;
  };
  progressSteps: ProgressStep[];
  agents: [AgentLane, AgentLane];
  footerNote: string;
}

export const DEMO_JOB: DemoJob = {
  id: "JOB-001",
  title: "Sepolia pool depth report",
  storyLine:
    "A client paid 120 USDC once on Sepolia. Two helpers split it, each paid in the token they asked for, after they proved the work.",
  demoLabel: "Live testnet job",
  clientToken: "USDC on Sepolia",
  clientDeposit: "120.00 USDC",
  splitCaption: "One 120 USDC payment split into two payout lanes after a Uniswap conversion.",
  proofLogTopicId: "0.0.11720140",
  proofLogTopicHref: "https://hashscan.io/testnet/topic/0.0.11720140",
  uniswapTestTx: {
    label: "Job swap: 66 USDC → 0.001392 ETH",
    detail: "This Uniswap v3 swap is part of the 120 USDC job (Scout's 55% share).",
    href: "https://sepolia.etherscan.io/tx/0x2b503b616760211381816f78cd43f0701e1b3d770bfc6ccff0790a23bfb53265",
  },
  progressSteps: [
    {
      id: "paid",
      label: "Paid",
      detail: "120 USDC deposited in the job purse",
      state: "done",
    },
    {
      id: "swapped",
      label: "Swapped on Uniswap",
      detail: "66 USDC converted to 0.001392 ETH for Scout",
      state: "done",
    },
    {
      id: "proven",
      label: "Work proven on Hedera",
      detail: "Work hashes are sequences 3 and 4 on log 0.0.11720140",
      state: "done",
    },
    {
      id: "paid-out",
      label: "Paid out",
      detail: "Scout received ETH and Scribe received 54 USDC after proof",
      state: "done",
    },
  ],
  agents: [
    {
      id: "agent-a",
      legLabel: "Left lane · Scout",
      role: "Finds pool depth",
      ensName: "kirikoscout.eth",
      ensNote: "Sepolia ENS name with a live kiriko.payout record (ETH)",
      ensTxHref:
        "https://sepolia.etherscan.io/tx/0xe196036d9c9677888cec939abb89d22858294f7504e573ed26a01f55f01a1410",
      ensTxLabel: "Payout record tx",
      plannedPayoutRecord: "kiriko.payout = eip155:11155111/slip44:60",
      payoutToken: "ETH",
      conversionNote: "Live swap: 66 USDC → 0.001392 ETH on Uniswap v3 (fee 3000).",
      sharePercent: 55,
      grossPayout: "0.001392 ETH",
      grossUsd: "$66.00",
      inputSpendUsd: "$4.20",
      netProfitUsd: "$61.80",
      marginPercent: "93.6%",
      hederaAccount: "0.0.11720138",
      hederaAccountHref: "https://hashscan.io/testnet/account/0.0.11720138",
      proofLogStatus: "Work hash posted as sequence 3 on the proof-of-work log.",
      proofLogTopicId: "0.0.11720140",
      proofLogTopicHref: "https://hashscan.io/testnet/topic/0.0.11720140",
      spendCapUsd: "$8.00",
      spendEvents: [
        {
          id: "evt-a1",
          label: "Quote 1: full archive sweep",
          detail: "This call costs more than the helper's cap.",
          costUsd: "$14.50",
          capUsd: "$8.00",
          status: "blocked",
          reason: "Blocked — over the spend cap (live spend-gate tx)",
        },
        {
          id: "evt-a2",
          label: "Quote 2: smaller pool snapshot",
          detail: "A cheaper call that fits the cap.",
          costUsd: "$4.20",
          capUsd: "$8.00",
          status: "allowed",
          reason: "Allowed — within cap (live spend-gate tx)",
        },
      ],
      liveLinks: [
        {
          label: "Hedera account",
          value: "0.0.11720138",
          network: "HashScan Testnet",
          href: "https://hashscan.io/testnet/account/0.0.11720138",
        },
        {
          label: "Proof-of-work log (sequence 3)",
          value: "0.0.11720140",
          network: "HashScan Testnet",
          href: "https://hashscan.io/testnet/topic/0.0.11720140",
        },
        {
          label: "Spend-gate: $14.50 blocked",
          value: "0x39b2…7d94",
          network: "HashScan Testnet",
          href: "https://hashscan.io/testnet/transaction/0x39b2a6a80ad8b1e9e2f7651c4a432e0b7e2f2bccb52ced0fcb026b5e601e7d94",
        },
        {
          label: "Spend-gate: $4.20 allowed",
          value: "0x79e4…927b",
          network: "HashScan Testnet",
          href: "https://hashscan.io/testnet/transaction/0x79e461b3f5a5ca2ccb422671a31a4460d16d71736e1561c638eeccb5a523927b",
        },
        {
          label: "ETH payout",
          value: "0xa293…6fd7",
          network: "Sepolia Etherscan",
          href: "https://sepolia.etherscan.io/tx/0xa293eaf70e0920f763fe54db1ab97c8ad2705a727d854204c77aa9bfa9566fd7",
        },
        {
          label: "Payout record (kirikoscout.eth)",
          value: "0xe196…1410",
          network: "Sepolia Etherscan",
          href: "https://sepolia.etherscan.io/tx/0xe196036d9c9677888cec939abb89d22858294f7504e573ed26a01f55f01a1410",
        },
      ],
    },
    {
      id: "agent-b",
      legLabel: "Right lane · Scribe",
      role: "Writes and checks the report",
      ensName: "kirikoscribe.eth",
      ensNote: "Sepolia ENS name with a live kiriko.payout record (USDC)",
      plannedPayoutRecord: "kiriko.payout = eip155:11155111/erc20:USDC",
      payoutToken: "USDC",
      conversionNote: "Paid in USDC, the same token the client paid.",
      sharePercent: 45,
      grossPayout: "54.00 USDC",
      grossUsd: "$54.00",
      inputSpendUsd: "$3.10",
      netProfitUsd: "$50.90",
      marginPercent: "94.3%",
      hederaAccount: "0.0.11720139",
      hederaAccountHref: "https://hashscan.io/testnet/account/0.0.11720139",
      proofLogStatus: "Work hash posted as sequence 4 on the proof-of-work log.",
      proofLogTopicId: "0.0.11720140",
      proofLogTopicHref: "https://hashscan.io/testnet/topic/0.0.11720140",
      spendCapUsd: "$6.00",
      spendEvents: [
        {
          id: "evt-b1",
          label: "Quote 1: citation check",
          detail: "A small check paid from this helper's share.",
          costUsd: "$3.10",
          capUsd: "$6.00",
          status: "allowed",
          reason: "Allowed — within cap (live spend-gate tx)",
        },
        {
          id: "evt-b2",
          label: "Quote 2: call after revoke",
          detail: "Once access is revoked, any new spend call is rejected.",
          costUsd: "$1.50",
          capUsd: "$0.00 (revoked)",
          status: "revoked-demo",
          reason: "Rejected after revoke (live spend-gate tx)",
        },
      ],
      liveLinks: [
        {
          label: "Hedera account",
          value: "0.0.11720139",
          network: "HashScan Testnet",
          href: "https://hashscan.io/testnet/account/0.0.11720139",
        },
        {
          label: "Proof-of-work log (sequence 4)",
          value: "0.0.11720140",
          network: "HashScan Testnet",
          href: "https://hashscan.io/testnet/topic/0.0.11720140",
        },
        {
          label: "Spend-gate: $3.10 allowed",
          value: "0xc52f…58fd",
          network: "HashScan Testnet",
          href: "https://hashscan.io/testnet/transaction/0xc52f3881db2e1a9a13ae92b5c2739d87f33119bc1c75d8a9cd084e9e358d58fd",
        },
        {
          label: "Spend-gate: revoked, then $1.50 rejected",
          value: "0x61b1…ba59",
          network: "HashScan Testnet",
          href: "https://hashscan.io/testnet/transaction/0x61b17e9ddb9b88be6dd348c7d4eee82b6228ecc02a004d92bfd64e630828ba59",
        },
        {
          label: "USDC payout",
          value: "0x61f3…7b6b",
          network: "Sepolia Etherscan",
          href: "https://sepolia.etherscan.io/tx/0x61f33c644a3c909d401a8b56476cfc61a628e357a2b71182eceb991a7fd97b6b",
        },
        {
          label: "Payout record (kirikoscribe.eth)",
          value: "0xdf9c…3165",
          network: "Sepolia Etherscan",
          href: "https://sepolia.etherscan.io/tx/0xdf9c4aa96f09cbe816444a03a7f32ea1fbd077c818a410533b5bf1a93fb13165",
        },
      ],
    },
  ],
  footerNote:
    "The first screen is a practice walk-through and will not charge you. The details below are the real 120 USDC testnet job: one deposit, a Uniswap conversion, Hedera proof-of-work, spend-gate cap and revoke, and payouts. Input spend is recorded on the spend-gate in dollar units; it is not a HBAR transfer. Profit and margin use those recorded spends against each helper's share.",
};
