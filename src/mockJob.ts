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
    "A client pays 120 USDC once. Two agents split it, each paid in the token they want, after they prove the work.",
  demoLabel: "Demo data",
  clientToken: "USDC on Sepolia",
  clientDeposit: "120.00 USDC",
  splitCaption: "One 120 USDC payment splits into two payout lanes after Uniswap conversion.",
  proofLogTopicId: "0.0.11720140",
  proofLogTopicHref: "https://hashscan.io/testnet/topic/0.0.11720140",
  uniswapTestTx: {
    label: "Separate live Uniswap test (0.005 ETH → USDC)",
    detail: "Live Sepolia swap test — not this 120 USDC job's payout",
    href: "https://sepolia.etherscan.io/tx/0xb81e27276b9d1a44e5150f20755958bbe6922238415c842c1b8226a8f022a957",
  },
  progressSteps: [
    {
      id: "paid",
      label: "Paid",
      detail: "120 USDC received (demo job)",
      state: "done",
    },
    {
      id: "swapped",
      label: "Swapped on Uniswap",
      detail: "Next: convert USDC to ETH for Scout",
      state: "current",
    },
    {
      id: "proven",
      label: "Work proven on Hedera",
      detail: "Waiting for work hash on log 0.0.11720140",
      state: "upcoming",
    },
    {
      id: "paid-out",
      label: "Paid out",
      detail: "Unlocks after proof of work",
      state: "upcoming",
    },
  ],
  agents: [
    {
      id: "agent-a",
      legLabel: "Left lane · Agent A",
      role: "Finds pool depth",
      ensName: "kirikoscout.eth",
      ensNote: "Intended Sepolia ENS name (registered; payout record not set yet)",
      ensTxHref:
        "https://sepolia.etherscan.io/tx/0x6e94368506f1796f82f6bd13e24607450ac23217bf37831e05c8cf478af255de",
      ensTxLabel: "Registration tx",
      plannedPayoutRecord: "kiriko.payout = ETH",
      payoutToken: "ETH",
      conversionNote: "Planned swap: USDC → ETH on Uniswap (Sepolia).",
      sharePercent: 55,
      grossPayout: "0.0264 ETH",
      grossUsd: "$66.00",
      inputSpendUsd: "$4.20",
      netProfitUsd: "$61.80",
      marginPercent: "93.6%",
      hederaAccount: "0.0.11720138",
      hederaAccountHref: "https://hashscan.io/testnet/account/0.0.11720138",
      proofLogStatus: "Share stays locked until a work hash lands on the proof-of-work log on Hedera.",
      proofLogTopicId: "0.0.11720140",
      proofLogTopicHref: "https://hashscan.io/testnet/topic/0.0.11720140",
      spendCapUsd: "$8.00",
      spendEvents: [
        {
          id: "evt-a1",
          label: "Quote 1: full archive sweep",
          detail: "This call costs more than the agent's cap.",
          costUsd: "$14.50",
          capUsd: "$8.00",
          status: "blocked",
          reason: "Blocked — over the spend cap (demo trace)",
        },
        {
          id: "evt-a2",
          label: "Quote 2: smaller pool snapshot",
          detail: "A cheaper call that fits the cap.",
          costUsd: "$4.20",
          capUsd: "$8.00",
          status: "allowed",
          reason: "Allowed — within cap (demo trace)",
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
          label: "Proof-of-work log on Hedera",
          value: "0.0.11720140",
          network: "HashScan Testnet",
          href: "https://hashscan.io/testnet/topic/0.0.11720140",
        },
        {
          label: "ENS registration (kirikoscout.eth)",
          value: "0x6e94…55de",
          network: "Sepolia Etherscan",
          href: "https://sepolia.etherscan.io/tx/0x6e94368506f1796f82f6bd13e24607450ac23217bf37831e05c8cf478af255de",
        },
      ],
    },
    {
      id: "agent-b",
      legLabel: "Right lane · Agent B",
      role: "Writes and checks the report",
      ensName: "kirikoscribe.eth",
      ensNote: "Intended Sepolia ENS name (payout record not set yet)",
      plannedPayoutRecord: "kiriko.payout = USDC",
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
      proofLogStatus: "Share stays locked until a work hash lands on the proof-of-work log on Hedera.",
      proofLogTopicId: "0.0.11720140",
      proofLogTopicHref: "https://hashscan.io/testnet/topic/0.0.11720140",
      spendCapUsd: "$6.00",
      spendEvents: [
        {
          id: "evt-b1",
          label: "Quote 1: citation check",
          detail: "A small check paid from this agent's share.",
          costUsd: "$3.10",
          capUsd: "$6.00",
          status: "allowed",
          reason: "Allowed — within cap (demo trace)",
        },
        {
          id: "evt-b2",
          label: "Quote 2: call after revoke",
          detail: "Once access is revoked, any new spend call is rejected.",
          costUsd: "$1.50",
          capUsd: "$0.00 (revoked)",
          status: "revoked-demo",
          reason: "Rejected after revoke (demo trace)",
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
          label: "Proof-of-work log on Hedera",
          value: "0.0.11720140",
          network: "HashScan Testnet",
          href: "https://hashscan.io/testnet/topic/0.0.11720140",
        },
      ],
    },
  ],
  footerNote:
    "Job figures and spend traces on this page are demo data. Links to HashScan and Sepolia Etherscan open real testnet accounts, logs, and test transactions.",
};
