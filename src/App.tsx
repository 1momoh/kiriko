import { KirikoMark } from "./components/KirikoMark";
import { PHASE_1_MOCK_JOB, type AgentLane } from "./mockJob";

function LaneCard({ agent }: { agent: AgentLane }) {
  return (
    <article className={`lane-panel lane-panel--${agent.id}`} aria-label={agent.ensName}>
      <div className="lane-leg-cap" aria-hidden="true" />

      <header className="lane-header">
        <div>
          <p className="eyebrow">{agent.legLabel}</p>
          <h2 className="lane-ens">{agent.ensName}</h2>
          <p className="lane-role">{agent.role}</p>
        </div>
        <div className="payout-chip">
          <span className="payout-chip__label">Paid in</span>
          <strong className="payout-chip__token">{agent.payoutToken}</strong>
        </div>
      </header>

      <div className="lane-meta-strip">
        <div className="meta-cell">
          <span className="meta-label">Payout record</span>
          <code className="mono-value">{agent.ensRecordKey}</code>
        </div>
        <div className="meta-cell">
          <span className="meta-label">Hedera Account</span>
          <code className="mono-value">{agent.hederaAccount}</code>
        </div>
      </div>

      <section className="economics-grid" aria-label="Payout and margin">
        <div className="econ-cell">
          <span className="meta-label">Share ({agent.sharePercent}%)</span>
          <strong className="econ-figure">{agent.grossPayout}</strong>
          <span className="econ-sub">{agent.grossUsd} gross</span>
        </div>
        <div className="econ-cell">
          <span className="meta-label">Spent on inputs</span>
          <strong className="econ-figure">{agent.inputSpendUsd}</strong>
          <span className="econ-sub">Cap {agent.spendCapUsd}</span>
        </div>
        <div className="econ-cell econ-cell--profit">
          <span className="meta-label">Profit</span>
          <strong className="econ-figure">{agent.netProfitUsd}</strong>
          <span className="econ-sub">{agent.marginPercent} margin</span>
        </div>
      </section>

      <p className="conversion-note">{agent.conversionNote}</p>

      <section className="ledger-section" aria-label="Work hash">
        <div className="section-head">
          <h3>Work hash</h3>
          <span className="status-tag status-tag--neutral">Held until the work hash is posted</span>
        </div>
        <div className="hcs-box">
          <p className="hcs-status">{agent.hcsStatus}</p>
          <code className="mono-value mono-value--muted">
            {agent.deliverableHash ?? "No work hash yet"}
          </code>
        </div>
      </section>

      <section className="ledger-section" aria-label="Spend limit">
        <div className="section-head">
          <h3>Spend limit</h3>
          <span className="status-tag status-tag--neutral">Cap {agent.spendCapUsd}</span>
        </div>
        <ul className="spend-list">
          {agent.spendEvents.map((evt) => (
            <li key={evt.id} className={`spend-row spend-row--${evt.status}`}>
              <div className="spend-row__main">
                <div className="spend-row__title-line">
                  <span className="spend-row__title">{evt.label}</span>
                  <span className={`status-tag status-tag--${evt.status}`}>
                    {evt.status === "blocked"
                      ? "Blocked"
                      : evt.status === "allowed"
                        ? "Allowed"
                        : "Phase 2"}
                  </span>
                </div>
                <p className="spend-row__detail">{evt.detail}</p>
                <p className="spend-row__reason">{evt.reason}</p>
              </div>
              <div className="spend-row__amount">
                <strong>{evt.costUsd}</strong>
                <span>limit {evt.capUsd}</span>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="ledger-section" aria-label="On-chain proof slots">
        <div className="section-head">
          <h3>Proof links</h3>
          <span className="meta-label">Coming in Phase 2</span>
        </div>
        <div className="proof-grid">
          {agent.proofSlots.map((slot) => (
            <div key={slot.label} className="proof-slot">
              <div className="proof-slot__top">
                <span className="proof-slot__label">{slot.label}</span>
                <span className="proof-slot__net">{slot.network}</span>
              </div>
              <span className="proof-slot__empty">
                {slot.value ?? "No transaction yet"}
              </span>
            </div>
          ))}
        </div>
      </section>
    </article>
  );
}

export function App() {
  const job = PHASE_1_MOCK_JOB;
  const [agentA, agentB] = job.agents;

  return (
    <div className="page-shell">
      {/* TOP BAR OF THE UPSIDE-DOWN K: THE JOB RAIL */}
      <header className="k-top-rail">
        <div className="k-rail-bar" aria-hidden="true" />

        <div className="rail-inner">
          <div className="rail-brand">
            <KirikoMark size={36} />
            <div>
              <div className="wordmark-row">
                <span className="wordmark">Kiriko</span>
                <span className="phase-pill">Phase 1</span>
              </div>
              <p className="tagline">Pay a crew once. Each agent gets paid in the token it wants.</p>
            </div>
          </div>

          <div className="rail-job">
            <p className="eyebrow">
              {job.id} · {job.hcsTopicSlot}
            </p>
            <h1 className="job-title">{job.title}</h1>
          </div>

          <div className="rail-payment">
            <div className="rail-metric">
              <span className="meta-label">Client payment</span>
              <strong className="rail-figure">{job.clientDeposit}</strong>
              <span className="rail-sub">{job.clientToken}</span>
            </div>
            <div className="rail-status">
              <span className="status-dot" aria-hidden="true" />
              <span>{job.status}</span>
            </div>
          </div>
        </div>
      </header>

      {/* JOINT + TWO DOWNWARD LEGS OF THE UPSIDE-DOWN K */}
      <div className="k-joint-band" aria-label="Payment conversion and split joint">
        <svg
          className="k-joint-svg"
          viewBox="0 0 1000 120"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <line className="k-path k-stem" x1="500" y1="0" x2="500" y2="34" />
          <path className="k-path k-leg-left" d="M 500 34 L 250 120" />
          <path className="k-path k-leg-right" d="M 500 34 L 750 120" />
          <circle className="k-joint-node" cx="500" cy="34" r="7" />
        </svg>

        <div className="k-joint-caption">
          <span className="joint-label">The split</span>
          <span className="joint-detail">{job.uniswapPoolNote}</span>
        </div>
      </div>

      {/* TWO AGENT PAYOUT LANES */}
      <main className="k-lanes" aria-label="Agent payout lanes">
        <LaneCard agent={agentA} />
        <LaneCard agent={agentB} />
      </main>

      <footer className="page-footer">
        <p>{job.phaseNote}</p>
        <p className="footer-links">
          Testnets: Ethereum Sepolia (Uniswap and ENS) and Hedera (accounts, work hashes, and spend limits).
        </p>
      </footer>
    </div>
  );
}

export default App;
