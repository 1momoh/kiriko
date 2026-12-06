import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

function loadPublicAgentIdentity() {
  const filePath = resolve(__dirname, "docs/live/agent-identity.json");
  if (!existsSync(filePath)) return null;
  try {
    const raw = JSON.parse(readFileSync(filePath, "utf8"));
    if (!raw?.uaid) return null;
    return {
      standard: raw.standard || "HCS-14",
      uaid: String(raw.uaid),
      hashscanHref: raw.hashscanHref || raw.profile?.topicHref || raw.ledgerTopicHref || null,
      profileTopicId: raw.profile?.topicId || null,
      profileTopicHref: raw.profile?.topicHref || null,
      ledgerTopicId: raw.ledgerTopicId || null,
      ledgerTopicHref: raw.ledgerTopicHref || null,
      ensTextRecordKey: raw.ensTextRecord?.key || null,
      ensTextRecordHref: raw.ensTextRecord?.href || null,
    };
  } catch {
    return null;
  }
}

export default defineConfig({
  plugins: [react()],
  define: {
    __KIRIKO_AGENT_IDENTITY__: JSON.stringify(loadPublicAgentIdentity()),
  },
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:8787",
        changeOrigin: true,
      },
    },
  },
});
