import { lazy, Suspense, useState } from "react";
import { FirstScreen } from "./components/FirstScreen";
import { TermTooltip } from "./components/TermTooltip";
import { DEMO_JOB, type AgentLane } from "./mockJob";

const TownExperience = lazy(() =>
  import("./town/TownExperience").then((m) => ({ default: m.TownExperience })),
);

const TOOLTIPS = {
  ens: "The agent's name tag — a human-readable name that stores how the agent wants to be paid.",
  hedera: "The public receipt book where each agent's account and work receipts are recorded.",
  uniswap: "The coin exchange that automatically converts one digital currency into another.",
  proofLog: "A public timestamped checklist where an agent posts proof that its work is finished.",
  hashscan: "A public website for looking up accounts and receipts on Hedera.",
  sepolia: "A free practice network (testnet) used to try out payments without real money.",
  usdc: "A digital dollar — one USDC is designed to equal one US dollar.",
  eth: "Ether — a digital currency used on the Ethereum network.",
  spendCap: "The most an agent is allowed to spend on its own.",
  revoked: "Access turned off so the agent cannot spend any more.",
};

function TokenWithTip({ token }: { token: string }) {
  if (token === "ETH") {
    return <TermTooltip term="ETH" explanation={TOOLTIPS.eth} />;
  }
  if (token === "USDC") {
    return <TermTooltip term="USDC" explanation={TOOLTIPS.usdc} />;
  }
  return <>{token}</>;
}

function LaneCard({ agent }: { agent: AgentLane }) {
  return (
    <article className={`lane-panel lane-panel--${agent.id}`} aria-label={agent.ensName}>
      <div className="lane-leg-cap" aria-hidden="true" />

      <header className="lane-header">
        <div>
          <p className="eyebrow">{agent.legLabel}</p>
          <h3 className="lane-ens">
            <TermTooltip term={agent.ensName} explanation={TOOLTIPS.ens} />
          </h3>
          <p className="lane-role">{agent.role}</p>
        </div>
        <div className="payout-chip">
          <span className="payout-chip__label">Paid in</span>
          <strong className="payout-chip__token">
            <TokenWithTip token={agent.payoutToken} />
          </strong>
        </div>
      </header>

      {/* PROFIT & MARGIN HERO — MOST PROMINENT NUMBERS IN EACH LANE */}
      <section className="profit-hero" aria-label="Profit and margin">
        <div className="profit-hero__primary">
          <span className="meta-label">Net profit</span>
          <strong className="profit-hero__figure">{agent.netProfitUsd}</strong>
        </div>
        <div className="profit-hero__margin">
          <span className="meta-label">Margin</span>
          <strong className="profit-hero__percent">{agent.marginPercent}</strong>
        </div>
      </section>

      {/* SECONDARY ECONOMICS: SHARE AND INPUT SPEND */}
      <section className="economics-secondary" aria-label="Share and input spend">
        <div className="econ-cell">
          <span className="meta-label">Share ({agent.sharePercent}%)</span>
          <strong className="econ-figure">{agent.grossPayout}</strong>
          <span className="econ-sub">{agent.grossUsd} gross</span>
        </div>
        <div className="econ-cell">
          <span className="meta-label">Spent on inputs</span>
          <strong className="econ-figure">{agent.inputSpendUsd}</strong>
          <span className="econ-sub">
            <TermTooltip term="Spend cap" explanation={TOOLTIPS.spendCap} /> {agent.spendCapUsd}
          </span>
        </div>
      </section>

      <p className="conversion-note">{agent.conversionNote}</p>

      <div className="lane-meta-strip">
        <div className="meta-cell">
          <span className="meta-label">
            <TermTooltip term="Hedera" explanation={TOOLTIPS.hedera} /> account (live)
          </span>
          <a
            className="mono-link"
            href={agent.hederaAccountHref}
            target="_blank"
            rel="noreferrer"
            title={TOOLTIPS.hashscan}
          >
            {agent.hederaAccount} ↗
          </a>
        </div>
        <div className="meta-cell">
          <span className="meta-label">
            <TermTooltip term="ENS" explanation={TOOLTIPS.ens} /> payout record
          </span>
          <code className="mono-value">{agent.plannedPayoutRecord}</code>
          <span className="meta-hint">{agent.ensNote}</span>
        </div>
      </div>

      <section className="ledger-section" aria-label="Proof-of-work log on Hedera">
        <div className="section-head">
          <h4>
            <TermTooltip term="Proof-of-work log" explanation={TOOLTIPS.proofLog} /> on{" "}
            <TermTooltip term="Hedera" explanation={TOOLTIPS.hedera} />
          </h4>
          <span className="status-tag status-tag--neutral">Work proved</span>
        </div>
        <div className="proof-log-box">
          <p className="proof-log-status">{agent.proofLogStatus}</p>
          <a
            className="mono-link"
            href={agent.proofLogTopicHref}
            target="_blank"
            rel="noreferrer"
            title={TOOLTIPS.hashscan}
          >
            View live log {agent.proofLogTopicId} on{" "}
            <TermTooltip term="HashScan" explanation={TOOLTIPS.hashscan} /> ↗
          </a>
        </div>
      </section>

      <section className="ledger-section" aria-label="Spend limit">
        <div className="section-head">
          <h4>Spend limit</h4>
          <span className="status-tag status-tag--neutral">
            <TermTooltip term="Cap" explanation={TOOLTIPS.spendCap} /> {agent.spendCapUsd}
          </span>
        </div>
        <ul className="spend-list">
          {agent.spendEvents.map((evt) => (
            <li key={evt.id} className={`spend-row spend-row--${evt.status}`}>
              <div className="spend-row__main">
                <div className="spend-row__title-line">
                  <span className="spend-row__title">{evt.label}</span>
                  <span className={`status-tag status-tag--${evt.status}`}>
                    {evt.status === "blocked" ? (
                      "Blocked"
                    ) : evt.status === "allowed" ? (
                      "Allowed"
                    ) : (
                      <TermTooltip term="Revoked" explanation={TOOLTIPS.revoked} />
                    )}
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
          <h4>
            Live <TermTooltip term="testnet" explanation={TOOLTIPS.sepolia} /> links
          </h4>
          <span className="meta-label">Read-only</span>
        </div>
        <div className="proof-grid">
          {agent.liveLinks.map((link) => {
            const linkTooltip = link.network.includes("HashScan")
              ? TOOLTIPS.hashscan
              : TOOLTIPS.sepolia;
            return (
              <a
                key={link.label}
                className="proof-link-row"
                href={link.href}
                target="_blank"
                rel="noreferrer"
                title={linkTooltip}
              >
                <div className="proof-link-row__top">
                  <span className="proof-link-row__label">{link.label}</span>
                  <span className="proof-link-row__net">{link.network}</span>
                </div>
                <span className="proof-link-row__value">{link.value} ↗</span>
              </a>
            );
          })}
        </div>
      </section>
    </article>
  );
}

export function App() {
  const [view, setView] = useState<"home" | "town">(() => {
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      if (params.get("view") === "town" || window.location.hash === "#town") {
        return "town";
      }
    }
    return "home";
  });
  const job = DEMO_JOB;
  const [agentA, agentB] = job.agents;

  if (view === "town") {
    return (
      <Suspense
        fallback={
          <div className="town-loading">
            <p>Opening Kiriko Helper Town…</p>
          </div>
        }
      >
        <TownExperience onExitToHome={() => setView("home")} />
      </Suspense>
    );
  }

  return (
    <div className="page-shell">
      {/* ABOVE THE FOLD: PLAIN-ENGLISH FIRST SCREEN */}
      <FirstScreen onEnterTown={() => setView("town")} />

      {/* BELOW THE FOLD: TECHNICAL LEDGER FOR JUDGES */}
      <section id="details" className="details-section" aria-labelledby="details-heading">
        <div className="details-intro">
          <div>
            <h2 id="details-heading" className="details-heading">
              For judges: how it works
            </h2>
            <p className="details-sub">
              <strong>See the details</strong> — a closer look at one sample job. Hover or focus
              any underlined word for a plain-English explanation.
            </p>
          </div>
          <span className="demo-label">{job.demoLabel}</span>
        </div>

        {/* TOP BAR OF THE UPSIDE-DOWN K: THE JOB RAIL */}
        <header className="k-top-rail">
          <div className="k-rail-bar" aria-hidden="true" />

          <div className="rail-inner">
            <div className="rail-brand">
              <img
                className="kiriko-wordmark"
                src="/wordmark.svg"
                alt="Kiriko"
                width={147}
                height={36}
              />
              <div>
                <div className="wordmark-row">
                  <span className="demo-label">{job.demoLabel}</span>
                </div>
                <p className="tagline">Multi-agent job ledger</p>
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
                  title={TOOLTIPS.proofLog}
                >
                  Proof-of-work log {job.proofLogTopicId} ↗
                </a>
              </p>
              <h3 className="job-title">{job.title}</h3>
            </div>

            <div className="rail-payment">
              <div className="rail-metric">
                <span className="meta-label">Client payment</span>
                <strong className="rail-figure">{job.clientDeposit}</strong>
                <span className="rail-sub">
                  <TermTooltip term="USDC" explanation={TOOLTIPS.usdc} /> on{" "}
                  <TermTooltip term="Sepolia" explanation={TOOLTIPS.sepolia} />
                </span>
              </div>
              <div className="rail-status">
                <span className="status-dot" aria-hidden="true" />
                <span>Live testnet job · all 4 steps done</span>
              </div>
            </div>
          </div>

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
                  <span className="progress-step__label">
                    {step.id === "swapped" ? (
                      <>
                        Swapped on <TermTooltip term="Uniswap" explanation={TOOLTIPS.uniswap} />
                      </>
                    ) : step.id === "proven" ? (
                      <>
                        Work proven on <TermTooltip term="Hedera" explanation={TOOLTIPS.hedera} />
                      </>
                    ) : (
                      step.label
                    )}
                  </span>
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
            <span className="joint-detail">
              One 120 <TermTooltip term="USDC" explanation={TOOLTIPS.usdc} /> payment splits into
              two payout lanes after{" "}
              <TermTooltip term="Uniswap" explanation={TOOLTIPS.uniswap} /> conversion.
            </span>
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
            <a
              href={job.uniswapTestTx.href}
              target="_blank"
              rel="noreferrer"
              title={TOOLTIPS.uniswap}
            >
              {job.uniswapTestTx.label} ↗
            </a>{" "}
            <span>({job.uniswapTestTx.detail})</span>
          </p>
        </footer>
      </section>
    </div>
  );
}

export default App;
