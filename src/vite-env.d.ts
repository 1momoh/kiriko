/// <reference types="vite/client" />
import type { AgentIdentityInfo } from "./game/types";

declare global {
  const __KIRIKO_AGENT_IDENTITY__: AgentIdentityInfo | null;
}
