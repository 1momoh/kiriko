export type SpendEventStatus = "blocked" | "allowed" | "pending";

export interface SpendGateEvent {
  id: string;
  label: string;
  detail: string;
  costUsd: string;
  capUsd: string;
  status: SpendEventStatus;
  reason: string;
}

export interface ProofSlot {
  label: string;
  network: string;
  value: string | null;
  href: string | null;
}

export interface AgentLane {
  id: "agent-a" | "agent-b";
  legLabel: string;
  role: string;
  ensName: string;
  ensRecordKey: string;
  payoutToken: string;
  conversionNote: string;
  sharePercent: number;
  grossPayout: string;
  grossUsd: string;
  inputSpendUsd: string;
  netProfitUsd: string;
  marginPercent: string;
  hederaAccount: string;
  hcsStatus: string;
  deliverableHash: string | null;
  spendCapUsd: string;
  revokeState: "active" | "ready-to-test";
  spendEvents: SpendGateEvent[];
  proofSlots: ProofSlot[];
}

export interface MockJob {
  id: string;
  title: string;
  status: string;
  phaseNote: string;
  clientToken: string;
  clientDeposit: string;
  uniswapPoolNote: string;
  hcsTopicSlot: string;
  agents: [AgentLane, AgentLane];
}

export const PHASE_1_MOCK_JOB: MockJob = {
  id: "JOB-001",
  title: "Sepolia pool depth report",
  status: "Phase 1 mock — ready to split",
  phaseNote: "This page uses sample data. Live Sepolia and Hedera calls come in Phase 2.",
  clientToken: "USDC (Sepolia)",
  clientDeposit: "120.00 USDC",
  uniswapPoolNote: "Uniswap on Sepolia converts the payment (WETH/USDC, 0.05% and 0.3% fees).",
  hcsTopicSlot: "HCS topic: not created yet",
  agents: [
    {
      id: "agent-a",
      legLabel: "Left lane",
      role: "Finds pool depth",
      ensName: "scout.lane.sepolia.eth",
      ensRecordKey: "kiriko.payout = ETH",
      payoutToken: "ETH",
      conversionNote: "Converted from the client’s USDC on Uniswap (Sepolia).",
      sharePercent: 55,
      grossPayout: "0.0264 ETH",
      grossUsd: "$66.00",
      inputSpendUsd: "$4.20",
      netProfitUsd: "$61.80",
      marginPercent: "93.6%",
      hederaAccount: "0.0.pending-a",
      hcsStatus: "Waiting for a work hash on the HCS topic",
      deliverableHash: null,
      spendCapUsd: "$8.00",
      revokeState: "active",
      spendEvents: [
        {
          id: "evt-a1",
          label: "Quote 1: full archive sweep",
          detail: "This call costs more than the agent’s cap.",
          costUsd: "$14.50",
          capUsd: "$8.00",
          status: "blocked",
          reason: "Blocked — over the spend cap",
        },
        {
          id: "evt-a2",
          label: "Quote 2: smaller pool snapshot",
          detail: "A cheaper call that fits the cap.",
          costUsd: "$4.20",
          capUsd: "$8.00",
          status: "allowed",
          reason: "Allowed",
        },
      ],
      proofSlots: [
        {
          label: "HashScan profit",
          network: "Hedera Testnet",
          value: null,
          href: null,
        },
        {
          label: "Work hash proof",
          network: "Hedera HCS",
          value: null,
          href: null,
        },
        {
          label: "Uniswap swap",
          network: "Ethereum Sepolia",
          value: null,
          href: null,
        },
      ],
    },
    {
      id: "agent-b",
      legLabel: "Right lane",
      role: "Writes and checks the report",
      ensName: "scribe.lane.sepolia.eth",
      ensRecordKey: "kiriko.payout = USDC",
      payoutToken: "USDC",
      conversionNote: "Paid in USDC, the same token the client paid.",
      sharePercent: 45,
      grossPayout: "54.00 USDC",
      grossUsd: "$54.00",
      inputSpendUsd: "$3.10",
      netProfitUsd: "$50.90",
      marginPercent: "94.3%",
      hederaAccount: "0.0.pending-b",
      hcsStatus: "Waiting for a work hash on the HCS topic",
      deliverableHash: null,
      spendCapUsd: "$6.00",
      revokeState: "ready-to-test",
      spendEvents: [
        {
          id: "evt-b1",
          label: "Quote 1: citation check",
          detail: "A small check paid from this agent’s share.",
          costUsd: "$3.10",
          capUsd: "$6.00",
          status: "allowed",
          reason: "Allowed",
        },
        {
          id: "evt-b2",
          label: "After revoke (Phase 2)",
          detail: "This call should be rejected once access is revoked.",
          costUsd: "$1.50",
          capUsd: "$0.00 (revoked)",
          status: "pending",
          reason: "Saved for the live revoke test",
        },
      ],
      proofSlots: [
        {
          label: "HashScan profit",
          network: "Hedera Testnet",
          value: null,
          href: null,
        },
        {
          label: "Work hash proof",
          network: "Hedera HCS",
          value: null,
          href: null,
        },
        {
          label: "Uniswap split",
          network: "Ethereum Sepolia",
          value: null,
          href: null,
        },
      ],
    },
  ],
};
