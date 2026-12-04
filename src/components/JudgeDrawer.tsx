import type { BackendStatus } from "../game/api";
import type { AgentGateState, EnsRecordInfo, ProofItem, QuoteInfo } from "../game/types";

interface JudgeDrawerProps {
  open: boolean;
  onClose: () => void;
  mode: "live" | "practice";
  backendStatus: BackendStatus | null;
  sessionId: string | null;
  agentState: AgentGateState | null;
  ens: EnsRecordInfo | null;
  quote: QuoteInfo | null;
  proofs: ProofItem[];
}

export function JudgeDrawer({
  open,
  onClose,
  mode,
  backendStatus,
  sessionId,
  agentState,
  ens,
  quote,
  proofs,
}: JudgeDrawerProps) {
  if (!open) return null;

  const spendGateHref =
    backendStatus?.spendGateHref || "https://hashscan.io/testnet/contract/0.0.11720604";
  const hcsTopicHref =
    backendStatus?.hcsTopicHref || "https://hashscan.io/testnet/topic/0.0.11720140";
  const ensResolverHref =
    ens?.resolverHref ||
    "https://sepolia.etherscan.io/address/0x394D97E21E5aFb3f43cbA7b9C7DEa0a45919b00C";

  return (
    <div className="judge-backdrop" role="dialog" aria-modal="true" aria-label="For judges: live proofs">
      <div className="judge-panel">
        <header className="judge-header">
          <div>
            <p className="judge-eyebrow">For judges · No wallet needed</p>
            <h2>Kiriko on-chain receipts &amp; sponsor wiring</h2>
          </div>
          <button type="button" className="btn-ghost" onClick={onClose}>
            Close
          </button>
        </header>

        <div className="judge-summary">
          <div className="judge-chip">
            <span className="judge-label">Session mode</span>
            <strong>{mode === "live" ? "Live testnet (guest)" : "Practice mode (offline fallback)"}</strong>
          </div>
          <div className="judge-chip">
            <span className="judge-label">Hedera Spend-Gate</span>
            <a href={spendGateHref} target="_blank" rel="noreferrer">
              0.0.11720604 ↗
            </a>
          </div>
          <div className="judge-chip">
            <span className="judge-label">Hedera HCS log</span>
            <a href={hcsTopicHref} target="_blank" rel="noreferrer">
              0.0.11720140 ↗
            </a>
          </div>
          <div className="judge-chip">
            <span className="judge-label">Sepolia ENSv2 resolver</span>
            <a href={ensResolverHref} target="_blank" rel="noreferrer">
              kirikoscout.eth ↗
            </a>
          </div>
        </div>

        <section className="judge-section">
          <h3>How the 3 sponsor rails work in this run</h3>
          <ol className="judge-list">
            <li>
              <strong>ENS (Sepolia):</strong> The shortcut door pays <em>only</em> the address and token stored on{" "}
              <code>{ens?.ensName || "kirikoscout.eth"}</code> (
              <code>{ens?.payoutRecord || "eip155:11155111/slip44:60"}</code> →{" "}
              <code>{ens?.payoutAddress || "0x4A565457fC12Fd8742cD2095369587E5ae8ec60e"}</code>). Its{" "}
              <code>kiriko.hedera</code> record points to Hedera account{" "}
              <a
                href={ens?.hederaAccountHref || "https://hashscan.io/testnet/account/0.0.11720138"}
                target="_blank"
                rel="noreferrer"
              >
                {ens?.hederaAccount || "0.0.11720138"}
              </a>
              : that is where its track record lives (every paid, refused and fired event on HCS topic{" "}
              <a href="https://hashscan.io/testnet/topic/0.0.11720140" target="_blank" rel="noreferrer">
                0.0.11720140
              </a>
              ).
            </li>
            <li>
              <strong>Uniswap v3 (Sepolia):</strong> Converts the guest session&apos;s USDC into ETH{" "}
              <em>before</em> unlocking a shortcut door, delivering a smoke bomb, or triggering a
              paid chase escape.{" "}
              {quote
                ? `Live quote: $${quote.amountUsdc} USDC → ${Number(quote.amountOutWeth).toFixed(6)} ETH (fee ${quote.feeTier}).`
                : "Live quote fetched from QuoterV2 before every charge."}
            </li>
            <li>
              <strong>Hedera Spend-Gate + HCS:</strong> Approves Room 1&apos;s fair fee on{" "}
              <code>0.0.11720604</code>, <strong>blocks</strong> Room 2&apos;s overcharge on-chain, stamps the
              refusal on HCS topic <code>0.0.11720140</code>, and honors <strong>FIRE</strong> via on-chain{" "}
              <code>revoke()</code>.
            </li>
          </ol>
        </section>

        {agentState && (
          <section className="judge-section">
            <h3>Active fixer spend-gate state</h3>
            <p className="judge-mono">
              Session: {sessionId || "guest"} · Agent: {agentState.agentAddress} · Cap: $
              {agentState.capUsdc.toFixed(2)} · Spent: ${agentState.spentUsdc.toFixed(2)} · Left: $
              {agentState.remainingUsdc.toFixed(2)} · Revoked: {agentState.revoked ? "YES" : "NO"}
            </p>
          </section>
        )}

        <section className="judge-section">
          <h3>Receipts from this run</h3>
          {proofs.length === 0 ? (
            <p className="judge-muted">
              No transactions yet in this run. Start the game and unlock the Room 1 shortcut door to generate live
              Hedera + Sepolia receipts.
            </p>
          ) : (
            <ul className="proof-list">
              {proofs.map((p, idx) => (
                <li key={`${p.tx}-${idx}`} className="proof-item">
                  <div>
                    <span className="proof-net">{p.network}</span>
                    <strong>{p.label}</strong>
                    {p.isPractice && <span className="proof-practice-tag">Practice</span>}
                  </div>
                  {p.href ? (
                    <a href={p.href} target="_blank" rel="noreferrer" className="proof-link">
                      View tx ↗
                    </a>
                  ) : (
                    <span className="judge-muted">Simulated</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="judge-section">
          <h3>Preserved 120 USDC baseline evidence</h3>
          <p className="judge-muted">
            Each game session registers a dedicated fixer address on <code>0.0.11720604</code> so the original{" "}
            <code>kirikoscout.eth</code> and <code>kirikoscribe.eth</code> 120 USDC job records remain intact.
          </p>
          <div className="baseline-links">
            <a
              href="https://sepolia.etherscan.io/tx/0x2b503b616760211381816f78cd43f0701e1b3d770bfc6ccff0790a23bfb53265"
              target="_blank"
              rel="noreferrer"
            >
              Uniswap 66 USDC swap ↗
            </a>
            <a
              href="https://hashscan.io/testnet/transaction/0x39b2a6a80ad8b1e9e2f7651c4a432e0b7e2f2bccb52ced0fcb026b5e601e7d94"
              target="_blank"
              rel="noreferrer"
            >
              OverspendBlocked tx ↗
            </a>
            <a
              href="https://hashscan.io/testnet/transaction/0x79b50477a72d52da6c20f49b4c886edcb5754603bfabc915b4bede7fe01c8481"
              target="_blank"
              rel="noreferrer"
            >
              Revoked tx ↗
            </a>
          </div>
        </section>
      </div>
    </div>
  );
}
