import type {
  AgentGateState,
  AgentIdentityInfo,
  ChargePurpose,
  ChargeResponse,
  EnsRecordInfo,
  FireResponse,
  ProofItem,
  QuoteInfo,
} from "./types";

const API_BASE = (import.meta.env.VITE_KIRIKO_API_BASE as string | undefined) || "";

export type ChargeProgress = Pick<ChargeResponse, "agentState" | "uniswapTx" | "payoutTx">;

async function requestJson<T>(path: string, init?: RequestInit, timeoutMs = 60_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      ...init,
      headers: {
        "content-type": "application/json",
        ...(init?.headers || {}),
      },
      signal: controller.signal,
    });
    const data = await res.json();
    if (!res.ok) {
      const err = new Error(data?.error || `HTTP ${res.status}`) as Error & { retryable?: boolean; progress?: ChargeProgress };
      err.retryable = Boolean(data?.retryable);
      if (err.retryable) err.progress = data;
      throw err;
    }
    return data as T;
  } finally {
    clearTimeout(timer);
  }
}

export interface BackendStatus {
  liveReady: boolean;
  mode: "live" | "practice" | "degraded";
  spendGateContract: string;
  spendGateHref: string;
  hcsTopicId: string;
  hcsTopicHref: string;
  fixerEnsName: string;
  operatorAddress?: string;
  balances?: {
    sepoliaEth: string;
    sepoliaUsdc: string;
    hederaHbar: string;
  };
  ens?: EnsRecordInfo;
  agentIdentity?: AgentIdentityInfo | null;
  note?: string;
  error?: string;
}

export interface StartSessionResponse {
  live: boolean;
  sessionId: string;
  agentAddress: string;
  registerTx: { tx: string; href: string; agentAddress: string; capUsdc: string };
  agentState: AgentGateState;
  ens: EnsRecordInfo;
  quote: QuoteInfo;
}

export interface QuoteResponse {
  live: boolean;
  ens: EnsRecordInfo;
  quote: QuoteInfo;
  agentState: AgentGateState | null;
}

export interface ProofsResponse {
  currentSession: {
    sessionId: string;
    agentAddress: string;
    proofs: ProofItem[];
  } | null;
  gameSessions: {
    sessions: Array<{
      sessionId: string;
      startedAt: string;
      events: Array<Record<string, unknown>>;
    }>;
  };
  ensRecords: Record<string, unknown> | null;
  agentIdentity?: AgentIdentityInfo | null;
  job120: Record<string, unknown> | null;
}

export async function fetchBackendStatus(): Promise<BackendStatus | null> {
  try {
    return await requestJson<BackendStatus>("/api/status", { method: "GET" }, 8000);
  } catch {
    return null;
  }
}

export async function startLiveSession(): Promise<StartSessionResponse> {
  return requestJson<StartSessionResponse>(
    "/api/session/start",
    {
      method: "POST",
      body: "{}",
    },
    45_000,
  );
}

export async function fetchLiveQuote(amountUsdc = 1.5, sessionId?: string | null): Promise<QuoteResponse> {
  const qs = new URLSearchParams({ amountUsdc: amountUsdc.toFixed(2) });
  if (sessionId) qs.set("sessionId", sessionId);
  return requestJson<QuoteResponse>(`/api/fixer/quote?${qs.toString()}`, { method: "GET" }, 12_000);
}

export async function fetchSessionBudget(sessionId: string): Promise<AgentGateState> {
  const qs = new URLSearchParams({ sessionId });
  const { agentState } = await requestJson<{ agentState: AgentGateState }>(`/api/session/budget?${qs}`, { cache: "no-store" }, 4000);
  return agentState;
}

export async function requestDoorCharge(params: {
  sessionId: string | null;
  room: 1 | 2;
  amountUsdc: number;
  reason: string;
  purpose?: ChargePurpose;
}): Promise<ChargeResponse> {
  return requestJson<ChargeResponse>(
    "/api/fixer/charge",
    {
      method: "POST",
      body: JSON.stringify(params),
    },
    90_000,
  );
}

export async function requestFireFixer(params: {
  sessionId: string;
  reason: string;
}): Promise<FireResponse> {
  return requestJson<FireResponse>(
    "/api/fixer/fire",
    {
      method: "POST",
      body: JSON.stringify(params),
    },
    45_000,
  );
}

export async function fetchProofs(sessionId?: string | null): Promise<ProofsResponse | null> {
  try {
    const qs = sessionId ? `?sessionId=${encodeURIComponent(sessionId)}` : "";
    return await requestJson<ProofsResponse>(`/api/proofs${qs}`, { method: "GET" }, 8000);
  } catch {
    return null;
  }
}
