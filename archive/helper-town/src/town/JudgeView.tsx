import { DEMO_JOB } from "../mockJob";
import { TermTooltip } from "../components/TermTooltip";
import type { ListCheckResult, LiveTownProof } from "./jobLoop";

export interface JudgeViewProps {
  /** Shown when 3D WebGL could not start on this computer. */
  fallbackNotice?: string;
  /** Current town loop proof record (live operator run or practice replay). */
  proof: LiveTownProof;
  /** Real list-check output computed during this session, if Ada ran it. */
  listCheck: ListCheckResult | null;
  /** Return to the 3D town (hidden if WebGL failed). */
  onBackToTown?: () => void;
  /** Return to the main landing page & full upside-down K ledger. */
  onBackToHome: () => void;
}

const TIPS = {
  ens: "The helper's name tag on Ethereum Sepolia that stores which token it wants to be paid in.",
  hedera: "Public receipt network where helper accounts, spend limits, and work proofs are recorded.",
  uniswap: "Automated exchange on Sepolia that converts the client's payment into a helper's chosen token.",
  hcs: "A public timestamped proof-of-work log on Hedera where finished work hashes are recorded.",
  sepolia: "Free Ethereum practice network (testnet) used for demo payments without real money.",
};

export function JudgeView({
  fallbackNotice,
  proof,
  listCheck,
  onBackToTown,
  onBackToHome,
}: JudgeViewProps) {
  const [scout, scribe] = DEMO_JOB.agents;

  return (
    <div className="judge-shell">
      <header className="judge-topbar">
        <div className="judge-topbar__brand">
          <img
            className="kiriko-wordmark"
            src="/wordmark.svg"
            alt="Kiriko"
            width={131}
            height={32}
          />
          <span className="judge-badge">
            {proof.mode === "live" ? "Live town run" : "Practice replay · Live testnet receipts"}
          </span>
        </div>

        <div className="judge-topbar__actions">
          {onBackToTown && (
            <button type="button" className="judge-btn judge-btn--primary" onClick={onBackToTown}>
              Return to 3D town
            </button>
          )}
          <button type="button" className="judge-btn" onClick={onBackToHome}>
            Main page &amp; full ledger
          </button>
        </div>
      </header>

      {fallbackNotice && (
        <div className="judge-fallback-banner" role="alert">
          <strong>3D view unavailable:</strong> {fallbackNotice}
        </div>
      )}

      <section className="judge-card">
        <h1 className="judge-title">For judges: receipts &amp; honest wiring</h1>
        <p className="judge-lead">{proof.note}</p>

        <div className="judge-pillars">
          <div className="judge-pillar">
            <h3>
              1. Helper identity (<TermTooltip term="ENS" explanation={TIPS.ens} />)
            </h3>
            <p>
              <strong>Ada</strong> (<code>kirikoscribe.eth</code>) declares{" "}
              <code>USDC</code> payout on <TermTooltip term="Sepolia" explanation={TIPS.sepolia} />.{" "}
              <strong>Tunde</strong> (<code>kirikoscout.eth</code>) declares <code>ETH</code>.
            </p>
          </div>
          <div className="judge-pillar">
            <h3>
              2. Conversion (<TermTooltip term="Uniswap" explanation={TIPS.uniswap} />)
            </h3>
            <p>
              The money-changing stall represents conversion (66 USDC → 0.001392 ETH on Uniswap v3
              for Tunde&apos;s share). Input-spend limits are enforced separately on Hedera.
            </p>
          </div>
          <div className="judge-pillar">
            <h3>
              3. Spend limits &amp; proof (<TermTooltip term="Hedera" explanation={TIPS.hedera} />)
            </h3>
            <p>
              Spend-gate <code>0.0.11720604</code> records caps, blocks, and revoke. Proof hashes
              post to the <TermTooltip term="proof-of-work log" explanation={TIPS.hcs} />{" "}
              <code>0.0.11720140</code> before payout unlocks.
            </p>
          </div>
        </div>
      </section>

      {listCheck && (
        <section className="judge-card">
          <h2 className="judge-section-title">Ada&apos;s live list check (this session)</h2>
          <p className="judge-lead">
            <strong>Result:</strong> {listCheck.summary} ({listCheck.sourceLabel})
          </p>
          <p className="judge-mono">
            SHA-256: <code>{listCheck.sha256}</code>
          </p>
          <p className="judge-hint">
            Checked at {listCheck.checkedAt}. To post a fresh on-chain town job proof from the
            terminal, run <code>node scripts/live/town-job.mjs</code> with operator keys in{" "}
            <code>.env</code>.
          </p>
        </section>
      )}

      <section className="judge-card">
        <h2 className="judge-section-title">
          Live testnet transaction links (120 USDC job · no wallet required)
        </h2>
        <div className="judge-links-grid">
          <div className="judge-links-col">
            <h3>Ada · Scribe (kirikoscribe.eth · Paid in USDC)</h3>
            <p className="judge-econ">
              Gross {scribe.grossPayout} · Input spend {scribe.inputSpendUsd} ·{" "}
              <strong>Net profit {scribe.netProfitUsd}</strong> ({scribe.marginPercent})
            </p>
            <ul className="judge-link-list">
              {scribe.liveLinks.map((link) => (
                <li key={link.label}>
                  <a href={link.href} target="_blank" rel="noreferrer">
                    <span>{link.label}</span>
                    <code>{link.value} ↗</code>
                  </a>
                </li>
              ))}
              <li>
                <a href={proof.revokeTxHref} target="_blank" rel="noreferrer">
                  <span>Spend-gate: revoke tx</span>
                  <code>0x79b5…8481 ↗</code>
                </a>
              </li>
            </ul>
          </div>

          <div className="judge-links-col">
            <h3>Tunde · Scout (kirikoscout.eth · Paid in ETH)</h3>
            <p className="judge-econ">
              Gross {scout.grossPayout} ({scout.grossUsd}) · Input spend {scout.inputSpendUsd} ·{" "}
              <strong>Net profit {scout.netProfitUsd}</strong> ({scout.marginPercent})
            </p>
            <ul className="judge-link-list">
              {scout.liveLinks.map((link) => (
                <li key={link.label}>
                  <a href={link.href} target="_blank" rel="noreferrer">
                    <span>{link.label}</span>
                    <code>{link.value} ↗</code>
                  </a>
                </li>
              ))}
              <li>
                <a href={DEMO_JOB.uniswapTestTx.href} target="_blank" rel="noreferrer">
                  <span>{DEMO_JOB.uniswapTestTx.label}</span>
                  <code>0x2b50…3265 ↗</code>
                </a>
              </li>
            </ul>
          </div>
        </div>
      </section>

      <footer className="judge-footer">
        <p>
          All links are testnet only (Ethereum Sepolia and Hedera Testnet). Assets: Microsoft
          Rocketbox avatars &amp; animations (MIT), Poly Haven Syferfontein HDRI (CC0), Kiriko
          wordmark (Option B).
        </p>
      </footer>
    </div>
  );
}
