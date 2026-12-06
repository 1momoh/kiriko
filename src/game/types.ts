export type RoomId = 1 | 2;

export type ChargePurpose = "shortcut_door" | "smoke_bomb" | "chase_escape";

export type GuardMode = "patrol" | "chase" | "donut_walk" | "donut_eat";

export type GamePhase =
  | "title"
  | "playing"
  | "charging"
  | "stairs_transit"
  | "caught"
  | "laser_hit"
  | "timeout"
  | "escaped";

export type FixerAction = "WAIT" | "FAIR_OFFER" | "OVERCHARGE" | "FIRED";

export interface FixerDecision {
  action: FixerAction;
  feeUsdc: number;
  smokeFeeUsdc: number;
  chaseEscapeFeeUsdc: number;
  reason: string;
}

export interface EnsRecordInfo {
  ensName: string;
  resolverAddress: string;
  resolverHref: string;
  payoutAddress: string;
  payoutAddressHref: string;
  payoutRecord: string;
  tokenSymbol: string;
  hederaAccount: string;
  hederaAccountHref: string;
}

export interface AgentIdentityInfo {
  standard: string;
  uaid: string;
  hashscanHref: string | null;
  profileTopicId?: string | null;
  profileTopicHref?: string | null;
  ledgerTopicId?: string | null;
  ledgerTopicHref?: string | null;
  ensTextRecordKey?: string | null;
  ensTextRecordHref?: string | null;
}

export interface QuoteInfo {
  amountUsdc: string;
  amountOutWeth: string;
  feeTier: number;
  pair: string;
}

export interface AgentGateState {
  agentAddress: string;
  capUsdc: number;
  spentUsdc: number;
  remainingUsdc: number;
  revoked: boolean;
  exists?: boolean;
  contractId: string;
  contractHref: string;
}

export interface ProofItem {
  label: string;
  network: string;
  tx: string;
  href: string;
  isPractice?: boolean;
}

export interface ChargeResponse {
  live: boolean;
  sessionId?: string;
  purpose?: ChargePurpose;
  room?: number;
  allowed: boolean;
  status: "paid" | "blocked" | "revoked";
  message: string;
  spendGateTx?: { tx: string; href: string; event: string; amountUsdc: string };
  uniswapTx?: { tx: string; href: string; amountInUsdc: string; amountOutWeth: string; feeTier: number } | null;
  payoutTx?: { tx: string; href: string; to: string; token: string; amount: string } | null;
  hcsProof?: { topicId: string; sequence: string | null; status: string; href: string };
  ens?: EnsRecordInfo;
  quote?: QuoteInfo;
  agentState?: AgentGateState;
}

export interface FireResponse {
  live: boolean;
  revoked: boolean;
  message: string;
  revokeTx?: { tx: string; href: string; agentAddress: string };
  hcsProof?: { topicId: string; sequence: string | null; status: string; href: string };
  agentState?: AgentGateState;
}

export interface HudSnapshot {
  phase: GamePhase;
  room: RoomId;
  alarmSecondsLeft: number;
  hasCase: boolean;
  door1Open: boolean;
  room2Blocked: boolean;
  guardMode: GuardMode;
  chaseSecondsLeft: number;
  donutsHeld: number;
  smokeBombsHeld: number;
  smokeActive: boolean;
  nearInteractable: "none" | "door" | "stairs" | "exit";
  fixer: FixerDecision;
  promptText: string;
  bannerText: string | null;
  bannerTone: "neutral" | "good" | "danger";
  runElapsedSeconds: number;
  paused: boolean;
  goalStep: 1 | 2 | 3;
  goalText: string;
  goalHint: string;
  score: number;
  roomReached: RoomId;
  sprint: number;
  sprinting: boolean;
}
