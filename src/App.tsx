import { useCallback, useEffect, useRef, useState } from "react";
import { JudgeDrawer } from "./components/JudgeDrawer";
import {
  fetchBackendStatus,
  fetchLiveQuote,
  requestDoorCharge,
  requestFireFixer,
  startLiveSession,
  type BackendStatus,
} from "./game/api";
import { KirikoEngine } from "./game/engine";
import { arcadeSound, heistMusic } from "./game/sound";
import type {
  AgentGateState,
  ChargePurpose,
  EnsRecordInfo,
  HudSnapshot,
  ProofItem,
  QuoteInfo,
  RoomId,
} from "./game/types";

const INITIAL_HUD: HudSnapshot = {
  phase: "title",
  room: 1,
  alarmSecondsLeft: 65,
  hasCase: false,
  door1Open: false,
  room2Blocked: false,
  guardMode: "patrol",
  chaseSecondsLeft: 0,
  donutsHeld: 0,
  smokeBombsHeld: 0,
  smokeActive: false,
  nearInteractable: "none",
  fixer: {
    action: "FAIR_OFFER",
    feeUsdc: 1.5,
    smokeFeeUsdc: 1.2,
    chaseEscapeFeeUsdc: 1.25,
    reason: "Ready to open the lobby shortcut ($1.50) or sell a smoke bomb ($1.20).",
  },
  promptText: "Sneak past the guard, grab a donut, or pay for the shortcut.",
  bannerText: null,
  bannerTone: "neutral",
  runElapsedSeconds: 0,
  paused: false,
  goalStep: 1,
  goalText: "1. Reach the shortcut door",
  goalHint: "Or take the stairs (-5s)",
  score: 0,
  roomReached: 1,
  sprint: 1,
  sprinting: false,
};

function formatAlarm(seconds: number): string {
  const clamped = Math.max(0, Math.ceil(seconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
}

export function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<KirikoEngine | null>(null);

  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [backendStatus, setBackendStatus] = useState<BackendStatus | null>(null);
  const [mode, setMode] = useState<"live" | "practice">("practice");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const [startingSession, setStartingSession] = useState(false);
  const [busyMessage, setBusyMessage] = useState<string | null>(null);
  const [agentState, setAgentState] = useState<AgentGateState>({
    agentAddress: "practice-fixer",
    capUsdc: 5.0,
    spentUsdc: 0,
    remainingUsdc: 5.0,
    revoked: false,
    contractId: "0.0.11720604",
    contractHref: "https://hashscan.io/testnet/contract/0.0.11720604",
  });
  const [ens, setEns] = useState<EnsRecordInfo | null>(null);
  const [quote, setQuote] = useState<QuoteInfo | null>(null);
  const [proofs, setProofs] = useState<ProofItem[]>([]);
  const [latestReceipt, setLatestReceipt] = useState<ProofItem | null>(null);
  const [judgeOpen, setJudgeOpen] = useState(false);
  const [muted, setMuted] = useState(false);
  const [interacted, setInteracted] = useState(false);

  const retryRef = useRef<() => void>(() => {});
  const modeRef = useRef(mode);
  const sessionIdRef = useRef(sessionId);
  const agentStateRef = useRef(agentState);
  modeRef.current = mode;
  sessionIdRef.current = sessionId;
  agentStateRef.current = agentState;

  const pushProof = useCallback((items: ProofItem[]) => {
    setProofs((prev) => [...items, ...prev]);
    if (items.length > 0) {
      setLatestReceipt(items[0]);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const status = await fetchBackendStatus();
      if (cancelled) return;
      setBackendStatus(status);
      if (status && status.mode === "live") {
        setMode("live");
        if (status.ens) setEns(status.ens);
        try {
          const q = await fetchLiveQuote(1.5);
          if (!cancelled) {
            setEns(q.ens);
            setQuote(q.quote);
          }
        } catch {
          // quote will be fetched when session starts
        }
      } else {
        setMode("practice");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleFixerCharge = useCallback(
    async (room: RoomId, feeUsdc: number, reason: string, purpose: ChargePurpose) => {
      const engine = engineRef.current;
      if (!engine) return;

      const label =
        purpose === "smoke_bomb"
          ? "Smoke bomb"
          : purpose === "chase_escape"
            ? "Chase escape"
            : `Room ${room} shortcut`;

      if (modeRef.current === "live") {
        engine.setCharging(
          true,
          `Checking limit & converting $${feeUsdc.toFixed(2)} for ${label.toLowerCase()}...`,
        );
        setBusyMessage(
          `Checking Hedera spend limit & swapping $${feeUsdc.toFixed(2)} on Uniswap...`,
        );

        try {
          const res = await requestDoorCharge({
            sessionId: sessionIdRef.current,
            room,
            amountUsdc: feeUsdc,
            reason,
            purpose,
          });

          if (res.sessionId) setSessionId(res.sessionId);
          if (res.agentState) setAgentState(res.agentState);
          if (res.ens) setEns(res.ens);
          if (res.quote) setQuote(res.quote);

          const newProofs: ProofItem[] = [];
          if (res.allowed) {
            if (res.payoutTx) {
              newProofs.push({
                label: `${label}: paid ${res.ens?.ensName || "kirikoscout.eth"} (${res.payoutTx.token})`,
                network: "Sepolia",
                tx: res.payoutTx.tx,
                href: res.payoutTx.href,
              });
            }
            if (res.uniswapTx) {
              newProofs.push({
                label: `Uniswap swap $${res.uniswapTx.amountInUsdc} USDC -> ETH`,
                network: "Sepolia",
                tx: res.uniswapTx.tx,
                href: res.uniswapTx.href,
              });
            }
            if (res.spendGateTx) {
              newProofs.push({
                label: `Hedera spend-gate approved ($${res.spendGateTx.amountUsdc})`,
                network: "Hedera Testnet",
                tx: res.spendGateTx.tx,
                href: res.spendGateTx.href,
              });
            }
            if (res.hcsProof) {
              newProofs.push({
                label: `${label} stamped on HCS (#${res.hcsProof.sequence})`,
                network: "Hedera HCS",
                tx: `seq-${res.hcsProof.sequence}`,
                href: res.hcsProof.href,
              });
            }
            pushProof(newProofs);
            engine.onFixerChargeResolved(room, purpose, true, res.message);
          } else {
            if (res.spendGateTx) {
              newProofs.push({
                label: `${label} blocked ($${res.spendGateTx.amountUsdc})`,
                network: "Hedera Testnet",
                tx: res.spendGateTx.tx,
                href: res.spendGateTx.href,
              });
            }
            if (res.hcsProof) {
              newProofs.push({
                label: `Refusal stamped on HCS (#${res.hcsProof.sequence})`,
                network: "Hedera HCS",
                tx: `seq-${res.hcsProof.sequence}`,
                href: res.hcsProof.href,
              });
            }
            pushProof(newProofs);
            engine.onFixerChargeResolved(room, purpose, false, res.message);
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Testnet request failed";
          engine.onFixerChargeResolved(room, purpose, false, `Network error: ${msg}`);
        } finally {
          setBusyMessage(null);
        }
        return;
      }

      // Practice mode fallback (clearly labelled)
      const current = agentStateRef.current;
      if (current.revoked || feeUsdc > current.remainingUsdc) {
        pushProof([
          {
            label: `Practice: ${label} ($${feeUsdc.toFixed(2)}) blocked`,
            network: "Practice mode",
            tx: `practice-block-${Date.now()}`,
            href: "",
            isPractice: true,
          },
        ]);
        engine.onFixerChargeResolved(
          room,
          purpose,
          false,
          purpose === "smoke_bomb"
            ? "Charge blocked. No smoke bomb."
            : purpose === "chase_escape"
              ? "Charge blocked. Hide behind cover or hit FIRE."
              : "Charge blocked. Take the stairs.",
        );
      } else {
        const nextSpent = Number((current.spentUsdc + feeUsdc).toFixed(2));
        const nextRem = Number(Math.max(0, current.capUsdc - nextSpent).toFixed(2));
        setAgentState({
          ...current,
          spentUsdc: nextSpent,
          remainingUsdc: nextRem,
        });
        pushProof([
          {
            label: `Practice: ${label} ($${feeUsdc.toFixed(2)}) paid`,
            network: "Practice mode",
            tx: `practice-pay-${Date.now()}`,
            href: "",
            isPractice: true,
          },
        ]);
        engine.onFixerChargeResolved(room, purpose, true);
      }
    },
    [pushProof],
  );

  const handleFireFixer = useCallback(async () => {
    const current = agentStateRef.current;
    if (current.revoked) return;

    if (modeRef.current === "live" && sessionIdRef.current) {
      setBusyMessage("Revoking helper on Hedera spend-gate...");
      try {
        const res = await requestFireFixer({
          sessionId: sessionIdRef.current,
          reason: "Player clicked FIRE",
        });
        if (res.agentState) {
          setAgentState(res.agentState);
        } else {
          setAgentState((prev) => ({ ...prev, revoked: true }));
        }
        const items: ProofItem[] = [];
        if (res.revokeTx) {
          items.push({
            label: "Helper FIRED (revoked on-chain)",
            network: "Hedera Testnet",
            tx: res.revokeTx.tx,
            href: res.revokeTx.href,
          });
        }
        if (res.hcsProof) {
          items.push({
            label: `Revocation stamped on HCS (#${res.hcsProof.sequence})`,
            network: "Hedera HCS",
            tx: `seq-${res.hcsProof.sequence}`,
            href: res.hcsProof.href,
          });
        }
        pushProof(items);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Revoke failed";
        engineRef.current?.showBanner(`Revoke error: ${msg}`, "danger", 4000);
      } finally {
        setBusyMessage(null);
      }
      return;
    }

    setAgentState((prev) => ({ ...prev, revoked: true }));
    pushProof([
      {
        label: "Practice: Helper fired (spend access off)",
        network: "Practice mode",
        tx: `practice-fire-${Date.now()}`,
        href: "",
        isPractice: true,
      },
    ]);
  }, [pushProof]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const engine = new KirikoEngine(canvas, {
      onHudUpdate: (snapshot) => setHud(snapshot),
      onRequestFixerCharge: (room, fee, reason, purpose) => {
        void handleFixerCharge(room, fee, reason, purpose);
      },
      onRequestFireFixer: () => {
        void handleFireFixer();
      },
      onRequestRetry: () => {
        retryRef.current();
      },
    });
    engineRef.current = engine;
    engine.startLoop();
    if (import.meta.env.DEV) {
      // Dev only: lets browser tests read the game state. Removed from production builds.
      const w = window as unknown as { __kiriko?: KirikoEngine; __kirikoMusic?: typeof heistMusic };
      w.__kiriko = engine;
      w.__kirikoMusic = heistMusic;
    }

    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, [handleFixerCharge, handleFireFixer]);

  useEffect(() => {
    engineRef.current?.syncExternalState({
      capUsdc: agentState.capUsdc,
      spentUsdc: agentState.spentUsdc,
      revoked: agentState.revoked,
      liveQuoteWeth: quote?.amountOutWeth ?? null,
    });
  }, [agentState, quote]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "m") {
        setMuted((prev) => {
          const next = !prev;
          arcadeSound.muted = next;
          return next;
        });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Music may only start after the first click or key press (browser autoplay rules)
  useEffect(() => {
    if (interacted) return;
    const mark = () => setInteracted(true);
    window.addEventListener("pointerdown", mark, { once: true });
    window.addEventListener("keydown", mark, { once: true });
    return () => {
      window.removeEventListener("pointerdown", mark);
      window.removeEventListener("keydown", mark);
    };
  }, [interacted]);

  // Music follows Sound on/off and pauses with the game
  useEffect(() => {
    if (interacted && !muted && !hud.paused) {
      heistMusic.start();
    } else {
      heistMusic.stop();
    }
  }, [interacted, muted, hud.paused]);

  useEffect(() => () => heistMusic.stop(), []);

  const startGame = async (preferPractice = false) => {
    setStartingSession(true);
    setProofs([]);
    setLatestReceipt(null);

    if (!preferPractice && backendStatus?.mode === "live") {
      try {
        setBusyMessage("Registering $5.00 spend limit on Hedera...");
        const started = await startLiveSession(5.0);
        setMode("live");
        setSessionId(started.sessionId);
        setAgentState(started.agentState);
        setEns(started.ens);
        setQuote(started.quote);
        pushProof([
          {
            label: "Session $5.00 spend limit registered",
            network: "Hedera Testnet",
            tx: started.registerTx.tx,
            href: started.registerTx.href,
          },
        ]);
        engineRef.current?.startNewRun();
        setStartingSession(false);
        setBusyMessage(null);
        return;
      } catch {
        // Fall back gracefully to practice mode if testnet RPC times out
      }
    }

    setMode("practice");
    setSessionId(null);
    setAgentState({
      agentAddress: "practice-fixer",
      capUsdc: 5.0,
      spentUsdc: 0,
      remainingUsdc: 5.0,
      revoked: false,
      contractId: "0.0.11720604",
      contractHref: "https://hashscan.io/testnet/contract/0.0.11720604",
    });
    engineRef.current?.startNewRun();
    setStartingSession(false);
    setBusyMessage(null);
  };

  const retryRun = () => {
    if (startingSession) return;
    if (mode === "live" && (agentState.revoked || agentState.spentUsdc > 0)) {
      void startGame(false);
    } else if (mode === "practice" && (agentState.revoked || agentState.spentUsdc > 0)) {
      void startGame(true);
    } else {
      engineRef.current?.startNewRun();
    }
  };

  retryRef.current = retryRun;

  const roomName = hud.room === 1 ? "Room 1 · Lobby" : "Room 2 · Laser room";
  const roomReachedName = hud.roomReached === 1 ? "Room 1 · Lobby" : "Room 2 · Laser room";
  const lootText = hud.hasCase ? "The case" : "Nothing yet";
  const spentText = `$${agentState.spentUsdc.toFixed(2)} of $${agentState.capUsdc.toFixed(2)}`;

  const isLowTime = hud.phase === "playing" && hud.alarmSecondsLeft <= 10;
  const isChased = hud.phase === "playing" && hud.room === 1 && hud.guardMode === "chase";
  const showFail = hud.phase === "caught" || hud.phase === "laser_hit" || hud.phase === "timeout";
  const showEscaped = hud.phase === "escaped";

  return (
    <div className="arcade-shell">
      {/* TOP HUD PANEL — solid Ink, off the playfield */}
      <header className="hud-top">
        <div className="hud-brand">
          <img src="/logo.svg" alt="" className="hud-logo" width={28} height={28} />
          <span className="hud-title">Kiriko</span>
          <span className={`mode-pill mode-pill--${mode}`}>
            {mode === "live" ? "Live testnet" : "Practice mode"}
          </span>
        </div>

        <div className="hud-status-group">
          <div className={`hud-timer ${isLowTime ? "hud-timer--urgent" : ""}`} aria-live="polite">
            {hud.hasCase && (
              <img src="/game/case.png" alt="Case secured" className="hud-case-icon" width={24} height={24} />
            )}
            <span>Alarm in {formatAlarm(hud.alarmSecondsLeft)}</span>
          </div>

          {isChased && (
            <div className="hud-chase-pill" role="alert">
              Chase {hud.chaseSecondsLeft.toFixed(1)}s — Hide!
            </div>
          )}

          <div className="hud-budget">
            <span>
              ${agentState.remainingUsdc.toFixed(2)} left of ${agentState.capUsdc.toFixed(2)} limit
            </span>
          </div>
        </div>

        <div className="hud-actions">
          <button
            type="button"
            className="btn-ghost"
            disabled={hud.phase !== "playing"}
            aria-pressed={hud.paused}
            onClick={(e) => {
              e.currentTarget.blur();
              engineRef.current?.togglePause();
            }}
          >
            {hud.paused ? "Resume" : "Pause"}
          </button>
          <button
            type="button"
            className="btn-ghost"
            onClick={() => {
              const next = !muted;
              setMuted(next);
              arcadeSound.muted = next;
            }}
          >
            {muted ? "Sound off" : "Sound on"}
          </button>
          <button type="button" className="btn-ghost" onClick={() => setJudgeOpen(true)}>
            For judges
          </button>
        </div>
      </header>

      {/* PLAYFIELD STAGE */}
      <main className="stage-wrap">
        <div className="canvas-frame">
          <canvas ref={canvasRef} className="game-canvas" aria-label="Kiriko 2D arcade playfield" />

          {/* GOAL LINE: always on screen, top left */}
          {hud.phase !== "title" && (
            <div className="goal-box" aria-live="polite">
              <div className="goal-line">{hud.goalText}</div>
              <div className="goal-meta">
                {roomName} · Score {hud.score}
              </div>
              <div className="goal-hint">{hud.goalHint}</div>
            </div>
          )}

          {/* TITLE OVERLAY */}
          {hud.phase === "title" && (
            <div className="stage-overlay">
              <div className="title-card">
                <img
                  src="/game/title@2x.png"
                  alt="Kiriko"
                  className="title-lockup"
                  width={360}
                  height={88}
                />
                <p className="title-pitch">
                  Play a clumsy raccoon in an oversized trench coat. Duck behind cover, toss donuts,
                  grab the case, and escape before the alarm runs out.
                </p>
                <p className="title-goal">Your goal: reach the door, grab the loot, get to the exit.</p>
                <p className="title-sub">
                  Your AI helper can unlock shortcuts or sell smoke bombs — under a real spending
                  limit you can revoke at any time. No wallet needed.
                </p>

                <div className="title-buttons">
                  <button
                    type="button"
                    className="btn-primary"
                    disabled={startingSession}
                    onClick={() => void startGame(false)}
                  >
                    {startingSession
                      ? "Starting session..."
                      : backendStatus?.mode === "live"
                        ? "Play Kiriko (Live testnet)"
                        : "Play Kiriko"}
                  </button>
                  {backendStatus?.mode === "live" && (
                    <button
                      type="button"
                      className="btn-ghost"
                      disabled={startingSession}
                      onClick={() => void startGame(true)}
                    >
                      Practice mode
                    </button>
                  )}
                </div>

                <div className="controls-legend">
                  <span>WASD / Arrows: Move</span>
                  <span>Shift: Sprint</span>
                  <span>Click or F: Throw donut</span>
                  <span>E: Door / Stairs</span>
                  <span>G: Use smoke</span>
                  <span>B: Buy smoke</span>
                  <span>X: Fire helper</span>
                  <span>P / Esc: Pause</span>
                </div>
              </div>
            </div>
          )}

          {/* PAUSED CARD */}
          {hud.paused && hud.phase === "playing" && (
            <div className="stage-overlay">
              <div className="result-card result-card--pause">
                <h2 className="result-title">Paused</h2>
                <p className="result-copy">The alarm clock and the guards are frozen. Press P or Esc to carry on.</p>
                <div className="title-buttons">
                  <button type="button" className="btn-big" onClick={() => engineRef.current?.setPaused(false)}>
                    Resume
                  </button>
                  <button type="button" className="btn-ghost btn-ghost--lg" onClick={retryRun}>
                    Restart
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* CHARGING / ON-CHAIN WAIT TOAST */}
          {busyMessage && hud.phase !== "title" && (
            <div className="stage-toast" role="status" aria-live="polite">
              <span className="spinner-dot" />
              <span>{busyMessage}</span>
            </div>
          )}

          {/* BUSTED CARD */}
          {showFail && (
            <div className="stage-overlay">
              <div className="result-card result-card--fail">
                <h2 className="result-title">Busted!</h2>
                <p className="result-copy">
                  {hud.phase === "caught"
                    ? "A guard got you. Next time, duck behind a crate or throw a donut."
                    : hud.phase === "laser_hit"
                      ? "You tripped a laser. Cross it while the beam is dark."
                      : "The alarm went off. The shortcut door saves time."}
                </p>
                <dl className="result-stats">
                  <div>
                    <dt>Loot</dt>
                    <dd>{lootText}</dd>
                  </div>
                  <div>
                    <dt>Money spent</dt>
                    <dd>{spentText}</dd>
                  </div>
                  <div>
                    <dt>Room reached</dt>
                    <dd>{roomReachedName}</dd>
                  </div>
                  <div>
                    <dt>Score</dt>
                    <dd>{hud.score}</dd>
                  </div>
                </dl>
                <button type="button" className="btn-big" onClick={retryRun}>
                  Retry (R)
                </button>
              </div>
            </div>
          )}

          {/* ESCAPE OVERLAY */}
          {showEscaped && (
            <div className="stage-overlay">
              <div className="result-card result-card--win">
                <h2 className="result-title">Escaped with the case!</h2>
                <p className="result-copy">You got away clean. Nice work, raccoon.</p>
                <dl className="result-stats">
                  <div>
                    <dt>Loot</dt>
                    <dd>{lootText}</dd>
                  </div>
                  <div>
                    <dt>Money spent</dt>
                    <dd>{spentText}</dd>
                  </div>
                  <div>
                    <dt>Time left</dt>
                    <dd>{formatAlarm(hud.alarmSecondsLeft)}</dd>
                  </div>
                  <div>
                    <dt>Score</dt>
                    <dd>{hud.score}</dd>
                  </div>
                  <div>
                    <dt>Helper</dt>
                    <dd>{agentState.revoked ? "Fired (revoked)" : "Active"}</dd>
                  </div>
                </dl>

                {proofs.length > 0 && (
                  <div className="win-proofs">
                    {proofs.slice(0, 5).map((p, idx) => (
                      <div key={`${p.tx}-${idx}`} className="win-proof-row">
                        <span>{p.label}</span>
                        {p.href ? (
                          <a href={p.href} target="_blank" rel="noreferrer">
                            View tx ↗
                          </a>
                        ) : (
                          <span>Practice</span>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                <div className="title-buttons">
                  <button type="button" className="btn-big" onClick={retryRun}>
                    Play again (R)
                  </button>
                  <button type="button" className="btn-ghost" onClick={() => setJudgeOpen(true)}>
                    All receipts
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* BOTTOM HUD PANEL — solid Ink, 18px+ plain words, fixed FIRE control */}
      <footer className="hud-bottom">
        <div className="hud-prompt-col">
          <div className={`hud-prompt hud-prompt--${hud.bannerTone}`}>
            {hud.bannerText || hud.promptText}
          </div>

          <div className="hud-context-buttons">
            {hud.phase === "playing" && isChased && !agentState.revoked && (
              <button
                type="button"
                className="btn-amber-sm"
                disabled={Boolean(busyMessage)}
                onClick={() => engineRef.current?.triggerChaseEscape()}
              >
                Pay ${hud.fixer.chaseEscapeFeeUsdc.toFixed(2)} to escape chase
              </button>
            )}

            {hud.phase === "playing" && hud.room === 1 && !hud.door1Open && (
              <button
                type="button"
                className="btn-amber-sm"
                disabled={Boolean(busyMessage)}
                onClick={() => engineRef.current?.triggerHudShortcutCharge()}
              >
                Pay ${hud.fixer.feeUsdc.toFixed(2)} &amp; open shortcut [E]
              </button>
            )}

            {hud.phase === "playing" && hud.room === 2 && !hud.room2Blocked && !agentState.revoked && (
              <button
                type="button"
                className="btn-amber-sm"
                disabled={Boolean(busyMessage)}
                onClick={() => engineRef.current?.triggerHudShortcutCharge()}
              >
                Try ${hud.fixer.feeUsdc.toFixed(2)} bypass [E]
              </button>
            )}

            {hud.phase === "playing" && hud.room === 1 && (
              <button
                type="button"
                className="btn-gadget"
                disabled={hud.donutsHeld <= 0 || Boolean(busyMessage)}
                onClick={() => engineRef.current?.tossDonut()}
              >
                Toss a donut ({hud.donutsHeld}) [F]
              </button>
            )}

            {hud.phase === "playing" &&
              (hud.smokeBombsHeld > 0 ? (
                <button
                  type="button"
                  className="btn-smoke"
                  disabled={Boolean(busyMessage)}
                  onClick={() => engineRef.current?.useSmokeBomb()}
                >
                  Use smoke ({hud.smokeBombsHeld}) [G]
                </button>
              ) : (
                !agentState.revoked && (
                  <button
                    type="button"
                    className="btn-gadget"
                    disabled={Boolean(busyMessage)}
                    onClick={() => engineRef.current?.triggerBuySmokeBomb()}
                  >
                    Buy smoke (${hud.fixer.smokeFeeUsdc.toFixed(2)}) [B]
                  </button>
                )
              ))}

            {latestReceipt &&
              (latestReceipt.href ? (
                <a
                  href={latestReceipt.href}
                  target="_blank"
                  rel="noreferrer"
                  className="receipt-pill"
                >
                  {latestReceipt.label} ↗
                </a>
              ) : (
                <span className="receipt-pill receipt-pill--practice">{latestReceipt.label}</span>
              ))}
          </div>
        </div>

        <div className="hud-fixer-col">
          <div className="fixer-header">
            <img src="/game/fixer.png" alt="" width={24} height={24} className="fixer-icon" />
            <strong>AI helper ({ens?.ensName || "kirikoscout.eth"})</strong>
            <span className={`fixer-state fixer-state--${hud.fixer.action.toLowerCase()}`}>
              {hud.fixer.action === "FAIR_OFFER"
                ? `Offer $${hud.fixer.feeUsdc.toFixed(2)}`
                : hud.fixer.action === "OVERCHARGE"
                  ? `Demands $${hud.fixer.feeUsdc.toFixed(2)}`
                  : hud.fixer.action === "FIRED"
                    ? "Fired"
                    : "Waiting"}
            </span>
          </div>
          <p className="fixer-reason">{hud.fixer.reason}</p>
        </div>

        <div className="hud-fire-col">
          <button
            type="button"
            className={`btn-fire ${hud.room2Blocked && !agentState.revoked ? "btn-fire--pulse" : ""}`}
            disabled={agentState.revoked || hud.phase === "title" || Boolean(busyMessage)}
            onClick={() => void handleFireFixer()}
          >
            <span className="btn-fire__label">FIRE</span>
            <span className="btn-fire__sub">
              {agentState.revoked ? "Helper fired." : "Fire this helper."}
            </span>
          </button>
        </div>
      </footer>

      <JudgeDrawer
        open={judgeOpen}
        onClose={() => setJudgeOpen(false)}
        mode={mode}
        backendStatus={backendStatus}
        sessionId={sessionId}
        agentState={agentState}
        ens={ens}
        quote={quote}
        proofs={proofs}
      />
    </div>
  );
}
export default App;
