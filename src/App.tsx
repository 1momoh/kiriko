import { KirikoMark } from "./components/KirikoMark";
import { DEMO_JOB, type AgentLane } from "./mockJob";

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

      {/* PROFIT & MARGIN HERO — MOST PROMINENT NUMBERS IN EACH LANE */}
      <section className="profit-hero" aria-label="Profit and margin (demo data)">
        <div className="profit-hero__primary">
          <span className="meta-label">Net profit (demo)</span>
          <strong className="profit-hero__figure">{agent.netProfitUsd}</strong>
        </div>
        <div className="profit-hero__margin">
          <span className="meta-label">Margin</span>
          <strong className="profit-hero__percent">{agent.marginPercent}</strong>
        </div>
      </section>

      {/* SECONDARY ECONOMICS: SHARE AND INPUT SPEND */}
      <section className="economics-secondary" aria-label="Share and input spend (demo data)">
        <div className="econ-cell">
          <span className="meta-label">Share ({agent.sharePercent}%)</span>
          <strong className="econ-figure">{agent.grossPayout}</strong>
          <span className="econ-sub">{agent.grossUsd} gross</span>
        </div>
        <div className="econ-cell">
          <span className="meta-label">Spent on inputs</span>
          <strong className="econ-figure">{agent.inputSpendUsd}</strong>
          <span className="econ-sub">Spend cap {agent.spendCapUsd}</span>
        </div>
      </section>

      <p className="conversion-note">{agent.conversionNote}</p>

      <div className="lane-meta-strip">
        <div className="meta-cell">
          <span className="meta-label">Hedera account (live)</span>
          <a
            className="mono-link"
            href={agent.hederaAccountHref}
            target="_blank"
            rel="noreferrer"
          >
            {agent.hederaAccount} ↗
          </a>
        </div>
        <div className="meta-cell">
          <span className="meta-label">Planned ENS record</span>
          <code className="mono-value">{agent.plannedPayoutRecord}</code>
          <span className="meta-hint">{agent.ensNote}</span>
        </div>
      </div>

      <section className="ledger-section" aria-label="Proof-of-work log on Hedera">
        <div className="section-head">
          <h3>Proof-of-work log on Hedera</h3>
          <span className="status-tag status-tag--neutral">Waiting for work proof</span>
        </div>
        <div className="proof-log-box">
          <p className="proof-log-status">{agent.proofLogStatus}</p>
          <a
            className="mono-link"
            href={agent.proofLogTopicHref}
            target="_blank"
            rel="noreferrer"
          >
            View live log {agent.proofLogTopicId} on HashScan ↗
          </a>
        </div>
      </section>

      <section className="ledger-section" aria-label="Spend limit demo trace">
        <div className="section-head">
          <h3>Spend limit</h3>
          <span className="status-tag status-tag--neutral">Cap {agent.spendCapUsd} · Demo</span>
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
                        : "Revoked"}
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

      <section className="ledger-section" aria-label="Live testnet links">
        <div className="section-head">
          <h3>Live testnet links</h3>
          <span className="meta-label">Read-only</span>
        </div>
        <div className="proof-grid">
          {agent.liveLinks.map((link) => (
            <a
              key={link.label}
              className="proof-link-row"
              href={link.href}
              target="_blank"
              rel="noreferrer"
            >
              <div className="proof-link-row__top">
                <span className="proof-link-row__label">{link.label}</span>
                <span className="proof-link-row__net">{link.network}</span>
              </div>
              <span className="proof-link-row__value">{link.value} ↗</span>
            </a>
          ))}
        </div>
      </section>
    </article>
  );
}

export function App() {
  const job = DEMO_JOB;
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
                <span className="demo-label">{job.demoLabel}</span>
              </div>
              <p className="tagline">Multi-agent job settlement</p>
            </div>
          </div>

          <div className="rail-job">
            <p className="eyebrow">
              {job.id} ·{" "}
              <a
                className="eyebrow-link"
                href={job.proofLogTopicHref}
                target="_blank"
                rel="noreferrer"
              >
                Proof-of-work log {job.proofLogTopicId} ↗
              </a>
            </p>
            <h1 className="job-title">{job.title}</h1>
          </div>

          <div className="rail-payment">
            <div className="rail-metric">
              <span className="meta-label">Client payment (demo)</span>
              <strong className="rail-figure">{job.clientDeposit}</strong>
              <span className="rail-sub">{job.clientToken}</span>
            </div>
            <div className="rail-status">
              <span className="status-dot" aria-hidden="true" />
              <span>Demo data · Step 2 of 4</span>
            </div>
          </div>
        </div>

        {/* PLAIN-ENGLISH STORY LINE */}
        <p className="story-line">{job.storyLine}</p>

        {/* 4-STEP PROGRESS STRIP */}
        <ol className="progress-strip" aria-label="Job settlement progress">
          {job.progressSteps.map((step, index) => (
            <li
              key={step.id}
              className={`progress-step progress-step--${step.state}`}
              aria-current={step.state === "current" ? "step" : undefined}
            >
              <span className="progress-step__index" aria-hidden="true">
                {step.state === "done" ? "✓" : index + 1}
              </span>
              <div className="progress-step__body">
                <span className="progress-step__label">{step.label}</span>
                <span className="progress-step__detail">{step.detail}</span>
              </div>
            </li>
          ))}
        </ol>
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
          <span className="joint-detail">{job.splitCaption}</span>
        </div>
      </div>

      {/* TWO AGENT PAYOUT LANES */}
      <main className="k-lanes" aria-label="Agent payout lanes">
        <LaneCard agent={agentA} />
        <LaneCard agent={agentB} />
      </main>

      <footer className="page-footer">
        <p>{job.footerNote}</p>
        <p className="footer-links">
          <a href={job.uniswapTestTx.href} target="_blank" rel="noreferrer">
            {job.uniswapTestTx.label} ↗
          </a>{" "}
          <span>({job.uniswapTestTx.detail})</span>
        </p>
      </footer>
    </div>
  );
}

export default App;
