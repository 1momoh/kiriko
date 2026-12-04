import { useState } from "react";

export interface GuidedJobStep {
  id: "pay" | "work" | "guard" | "paid";
  heading: string;
  barLabel: string;
  detail: string;
}

export const GUIDED_JOB_STEPS: GuidedJobStep[] = [
  {
    id: "pay",
    heading: "Step 1 of 4: you pay once",
    barLabel: "Step 1 of 4: you pay once",
    detail: "You pay 120 dollars once for the whole job. Kiriko holds it safely until the work is done.",
  },
  {
    id: "work",
    heading: "Step 2 of 4: your helpers are working",
    barLabel: "Step 2 of 4: your helpers are working",
    detail: "Kiriko splits the 120 dollars for your two helpers and prepares each helper's preferred way to be paid.",
  },
  {
    id: "guard",
    heading: "Step 3 of 4: one helper tries to overspend — Kiriko stops it",
    barLabel: "Step 3 of 4: one helper tries to overspend — Kiriko stops it (then a cheaper try is allowed)",
    detail: "A helper tries to spend $14.50, over your $8.00 limit. Kiriko stops it, then allows a cheaper $4.20 try.",
  },
  {
    id: "paid",
    heading: "Step 4 of 4: they show they finished, and each is paid their own way",
    barLabel: "Step 4 of 4: they show they finished, and each is paid their own way",
    detail: "Both helpers show they finished their parts. Kiriko checks the work and pays each helper their own way.",
  },
];

function PayIllustration({ active }: { active: boolean }) {
  return (
    <svg
      className={`story-svg ${active ? "story-svg--active" : ""}`}
      viewBox="0 0 220 72"
      fill="none"
      aria-hidden="true"
    >
      {/* Top horizontal rail of the upside-down K */}
      <rect x="24" y="52" width="172" height="9" rx="1.5" fill="#5280E8" />
      <line x1="110" y1="61" x2="110" y2="70" stroke="#5280E8" strokeWidth="3" />

      {/* Single payment entering the rail */}
      <g className="svg-coin-drop">
        <circle cx="110" cy="22" r="17" fill="#F7F9FC" stroke="#152033" strokeWidth="2.2" />
        <circle cx="110" cy="22" r="12" stroke="#5280E8" strokeWidth="1.5" strokeDasharray="3 2" />
        <text
          x="110"
          y="27"
          textAnchor="middle"
          fill="#152033"
          fontFamily="Fraunces, Georgia, serif"
          fontSize="14"
          fontWeight="700"
        >
          $
        </text>
      </g>

      {/* Downward arrow */}
      <path
        d="M110 40 L110 48 M106 45 L110 49 L114 45"
        stroke="#5280E8"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function SplitIllustration({ active }: { active: boolean }) {
  return (
    <svg
      className={`story-svg ${active ? "story-svg--active" : ""}`}
      viewBox="0 0 220 72"
      fill="none"
      aria-hidden="true"
    >
      {/* Upside-down K split motif */}
      <rect x="44" y="6" width="132" height="8" rx="1.5" fill="#5280E8" />
      <circle cx="110" cy="20" r="4.5" fill="#5280E8" />
      <path
        className="svg-split-leg"
        d="M110 20 L62 48"
        stroke="#5280E8"
        strokeWidth="4"
        strokeLinecap="square"
      />
      <path
        className="svg-split-leg"
        d="M110 20 L158 48"
        stroke="#5280E8"
        strokeWidth="4"
        strokeLinecap="square"
      />

      {/* Helper 1 preferred payout */}
      <g className="svg-currency-left">
        <rect x="38" y="45" width="48" height="24" rx="2" fill="#F7F9FC" stroke="#152033" strokeWidth="1.8" />
        <polygon points="62,50 68,57 62,64 56,57" fill="#5280E8" />
      </g>

      {/* Helper 2 preferred payout */}
      <g className="svg-currency-right">
        <rect x="134" y="45" width="48" height="24" rx="2" fill="#F7F9FC" stroke="#152033" strokeWidth="1.8" />
        <text
          x="158"
          y="62"
          textAnchor="middle"
          fill="#152033"
          fontFamily="Fraunces, Georgia, serif"
          fontSize="13"
          fontWeight="700"
        >
          $
        </text>
      </g>
    </svg>
  );
}

function ProofAndPayIllustration({ paidActive }: { paidActive: boolean }) {
  const checkColor = paidActive ? "#1E6B4B" : "#5280E8";
  const badgeFill = paidActive ? "#E4F2EB" : "#F7F9FC";
  const badgeStroke = paidActive ? "#1E6B4B" : "#152033";

  return (
    <svg
      className={`story-svg ${paidActive ? "story-svg--active" : ""}`}
      viewBox="0 0 220 72"
      fill="none"
      aria-hidden="true"
    >
      {/* First helper finished card */}
      <g>
        <rect x="16" y="8" width="84" height="56" rx="2" fill={badgeFill} stroke={badgeStroke} strokeWidth="1.8" />
        <line x1="26" y1="22" x2="60" y2="22" stroke="#4A5872" strokeWidth="2" />
        <line x1="26" y1="31" x2="52" y2="31" stroke="#C5CCD8" strokeWidth="2" />
        <circle cx="80" cy="25" r="9" fill="#EEF1F6" stroke={checkColor} strokeWidth="2" />
        <path
          d="M76 25 L79 28 L84 22"
          stroke={checkColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="58"
          y="53"
          textAnchor="middle"
          fill={paidActive ? "#1E6B4B" : "#152033"}
          fontFamily="IBM Plex Sans, sans-serif"
          fontSize="11"
          fontWeight="600"
        >
          {paidActive ? "Helper 1 paid" : "Work checked"}
        </text>
      </g>

      {/* Second helper finished card */}
      <g>
        <rect x="120" y="8" width="84" height="56" rx="2" fill={badgeFill} stroke={badgeStroke} strokeWidth="1.8" />
        <line x1="130" y1="22" x2="164" y2="22" stroke="#4A5872" strokeWidth="2" />
        <line x1="130" y1="31" x2="156" y2="31" stroke="#C5CCD8" strokeWidth="2" />
        <circle cx="184" cy="25" r="9" fill="#EEF1F6" stroke={checkColor} strokeWidth="2" />
        <path
          d="M180 25 L183 28 L188 22"
          stroke={checkColor}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <text
          x="162"
          y="53"
          textAnchor="middle"
          fill={paidActive ? "#1E6B4B" : "#152033"}
          fontFamily="IBM Plex Sans, sans-serif"
          fontSize="11"
          fontWeight="600"
        >
          {paidActive ? "Helper 2 paid" : "Work checked"}
        </text>
      </g>
    </svg>
  );
}

function GuardIllustration({ active }: { active: boolean }) {
  return (
    <svg className="guard-svg" viewBox="0 0 44 44" fill="none" aria-hidden="true">
      <rect
        x="3"
        y="3"
        width="38"
        height="38"
        rx="2"
        fill={active ? "#F8E9E7" : "#F7F9FC"}
        stroke="#B83B2E"
        strokeWidth="2.4"
      />
      <line x1="13" y1="22" x2="31" y2="22" stroke="#B83B2E" strokeWidth="3.5" strokeLinecap="round" />
      <line x1="22" y1="12" x2="22" y2="32" stroke="#B83B2E" strokeWidth="1.6" strokeDasharray="2 3" />
    </svg>
  );
}

export interface FirstScreenProps {
  onEnterTown?: () => void;
}

export function FirstScreen({ onEnterTown }: FirstScreenProps = {}) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const currentStep = activeIndex !== null ? GUIDED_JOB_STEPS[activeIndex] : null;
  const isLastStep = activeIndex === GUIDED_JOB_STEPS.length - 1;

  const handlePrimaryAction = () => {
    if (activeIndex === null) {
      setActiveIndex(0);
      return;
    }
    if (isLastStep) {
      setActiveIndex(0);
      return;
    }
    setActiveIndex(activeIndex + 1);
  };

  const handleBack = () => {
    if (activeIndex === null) return;
    if (activeIndex === 0) {
      setActiveIndex(null);
      return;
    }
    setActiveIndex(activeIndex - 1);
  };

  const handleStepSelect = (index: number) => {
    setActiveIndex(index);
  };

  const panel1Active = currentStep?.id === "pay";
  const panel2Active = currentStep?.id === "work";
  const guardActive = currentStep?.id === "guard";
  const panel3Active = currentStep?.id === "paid";

  const primaryButtonLabel =
    activeIndex === null ? "Start a job" : isLastStep ? "Start another job" : "Next step";

  return (
    <section className="first-screen" aria-label="How Kiriko works">
      {/* Quiet upside-down K top bar */}
      <div className="first-screen__bar" aria-hidden="true" />

      <div className="first-screen__inner">
        {/* Compact brand header */}
        <header className="first-screen__top">
          <div className="first-screen__brand">
            <img
              className="kiriko-wordmark"
              src="/wordmark.svg"
              alt="Kiriko"
              width={131}
              height={32}
            />
          </div>
          <a className="details-jump" href="#details">
            For judges: how it works ↓
          </a>
        </header>

        {/* Hero: real-life example + plain problem + single main action */}
        <div className="hero-block">
          <h1 className="hero-headline">
            You need a job done: a report, a translation, a design.
          </h1>
          <p className="hero-lead">
            Kiriko hires a small team of AI helpers for you. You pay once. Each helper is paid only
            after it finishes its part, and no helper can spend more than you allowed.
          </p>
          <p className="hero-lead hero-lead--quiet">
            These helpers are computer programs that can write, translate, or help with a design.
          </p>

          <p className="problem-callout">
            Today you cannot safely pay a team of AI helpers. You cannot be sure they did the work,
            or stop them overspending.
          </p>

          <div className="hero-actions">
            {onEnterTown && (
              <button type="button" className="enter-town-btn" onClick={onEnterTown}>
                Enter the town
              </button>
            )}

            <button type="button" className="start-job-btn" onClick={handlePrimaryAction}>
              {primaryButtonLabel}
            </button>

            {activeIndex !== null && (
              <button type="button" className="back-step-btn" onClick={handleBack}>
                Back
              </button>
            )}

            <div className="live-progress" aria-live="polite">
              {currentStep ? (
                <>
                  <strong className="live-progress__heading">{currentStep.heading}</strong>
                  <span className="live-progress__detail">{currentStep.detail}</span>
                </>
              ) : (
                <span className="live-progress__idle">
                  This is a practice walk-through. You will not be charged. No sign-up needed.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* 3-Part Visual Story */}
        <div className="story-grid" role="list" aria-label="How a job works in three parts">
          <article
            role="listitem"
            className={`story-card ${panel1Active ? "story-card--active" : ""}`}
          >
            <PayIllustration active={panel1Active} />
            <h2 className="story-card__title">1. You pay once — 120 dollars.</h2>
            <p className="story-card__body">
              One payment covers the whole team. You never have to pay each helper one by one.
            </p>
          </article>

          <article
            role="listitem"
            className={`story-card ${panel2Active ? "story-card--active" : ""}`}
          >
            <SplitIllustration active={panel2Active} />
            <h2 className="story-card__title">2. Your helpers do their parts.</h2>
            <p className="story-card__body">
              Kiriko splits the money and prepares each helper&apos;s preferred way to be paid.
            </p>
          </article>

          <article
            role="listitem"
            className={`story-card ${panel3Active ? "story-card--active story-card--paid" : ""}`}
          >
            <ProofAndPayIllustration paidActive={panel3Active} />
            <h2 className="story-card__title">3. They show they finished, then get paid.</h2>
            <p className="story-card__body">
              Your money stays safe until each helper&apos;s finished work is checked.
            </p>
          </article>
        </div>

        {/* Clear "Kiriko stops an overspend" moment */}
        <div
          className={`guard-beat ${guardActive ? "guard-beat--blocked" : ""}`}
          aria-label="Kiriko stops an overspend"
        >
          <div className="guard-beat__left">
            <GuardIllustration active={guardActive} />
            <div>
              <span className="guard-beat__eyebrow">Kiriko stops an overspend</span>
              <p className="guard-beat__copy">
                If a helper tries to spend more than you allowed, Kiriko stops it. A cheaper try is
                allowed.
              </p>
            </div>
          </div>

          <div className="guard-beat__pills">
            <span
              className={`guard-pill guard-pill--blocked ${guardActive ? "guard-pill--focus" : ""}`}
            >
              $14.50 try · Stopped
            </span>
            <span
              className={`guard-pill guard-pill--allowed ${guardActive ? "guard-pill--focus" : ""}`}
            >
              $4.20 try · Allowed
            </span>
          </div>
        </div>

        {/* Friendly 4-step progress bar */}
        <ol className="walkthrough-bar" aria-label="Guided job steps">
          {GUIDED_JOB_STEPS.map((step, index) => {
            const isCurrent = activeIndex === index;
            const isDone = activeIndex !== null && index < activeIndex;
            return (
              <li
                key={step.id}
                className={`walkthrough-step ${
                  isCurrent
                    ? "walkthrough-step--current"
                    : isDone
                      ? "walkthrough-step--done"
                      : ""
                }`}
              >
                <button
                  type="button"
                  className="walkthrough-step__btn"
                  onClick={() => handleStepSelect(index)}
                  aria-current={isCurrent ? "step" : undefined}
                >
                  <span className="walkthrough-step__num">{isDone ? "✓" : index + 1}</span>
                  <span className="walkthrough-step__text">{step.barLabel}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
