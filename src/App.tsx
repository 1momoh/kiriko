import { useCallback, useEffect, useRef, useState } from "react";
import { ActionPill } from "./components/ActionPill";
import { BudgetMeter } from "./components/BudgetMeter";
import { JudgeDrawer } from "./components/JudgeDrawer";
import { TouchControls } from "./components/TouchControls";
import {
  fetchBackendStatus,
  fetchLiveQuote,
  fetchSessionBudget,
  requestDoorCharge,
  requestFireFixer,
  startLiveSession,
  type BackendStatus,
  type ChargeProgress,
} from "./game/api";
import {
  computeBudgetMeter,
  computeHelperBooks,
  formatUsd,
  formatFeeUsd,
  payoutValueUsd,
} from "./game/budget";
import { KirikoEngine } from "./game/engine";
import {
  MUSIC_STORAGE_KEY,
  SFX_STORAGE_KEY,
  readInitialMusicOn,
  readInitialSfxOn,
  shouldPlayMusic,
  writeStoredPref,
} from "./game/audioPrefs";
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
  goalHint: "Free: take the stairs (-5s). Fast: pay the helper",
  score: 0,
  roomReached: 1,
  sprint: 1,
  sprinting: false,
};

const PHONE_MEDIA_QUERY =
  "(max-width: 768px), (pointer: coarse), ((max-height: 520px) and (max-width: 1024px))";
const PHONE_LANDSCAPE_QUERY = "(orientation: landscape) and (max-height: 540px)";

function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => {
    if (typeof window === "undefined" || !window.matchMedia) return false;
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (typeof window === "undefined" || !window.matchMedia) return;
    const mq = window.matchMedia(query);
    const update = () => setMatches(mq.matches);
    update();
    if (mq.addEventListener) {
      mq.addEventListener("change", update);
      return () => mq.removeEventListener("change", update);
    }
    mq.addListener(update);
    return () => mq.removeListener(update);
  }, [query]);

  return matches;
}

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
  const [runSwaps, setRunSwaps] = useState<Record<string, NonNullable<ChargeProgress["uniswapTx"]>>>({});
  const [runPayouts, setRunPayouts] = useState<Record<string, number>>({});
  const [budgetBlockedFlash, setBudgetBlockedFlash] = useState(false);
  const blockedFlashTimerRef = useRef<number | null>(null);
  const [judgeOpen, setJudgeOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const isPhone = useMediaQuery(PHONE_MEDIA_QUERY);
  const isShortLandscape = useMediaQuery(PHONE_LANDSCAPE_QUERY);
  const isPhoneLandscape = isPhone && isShortLandscape;
  const menuRef = useRef<HTMLDialogElement>(null);
  const phoneModalOpen = isPhone && (menuOpen || judgeOpen);
  const [musicOn, setMusicOn] = useState(() => {
    const on = readInitialMusicOn();
    heistMusic.enabled = on;
    if (!on) heistMusic.stop();
    return on;
  });
  const [sfxOn, setSfxOn] = useState(() => {
    const on = readInitialSfxOn();
    arcadeSound.muted = !on;
    return on;
  });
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

  const clearBlockedFlash = useCallback(() => {
    if (blockedFlashTimerRef.current !== null) {
      window.clearTimeout(blockedFlashTimerRef.current);
      blockedFlashTimerRef.current = null;
    }
    setBudgetBlockedFlash(false);
  }, []);

  const triggerBlockedFlash = useCallback(() => {
    if (blockedFlashTimerRef.current !== null) {
      window.clearTimeout(blockedFlashTimerRef.current);
    }
    setBudgetBlockedFlash(true);
    blockedFlashTimerRef.current = window.setTimeout(() => {
      blockedFlashTimerRef.current = null;
      setBudgetBlockedFlash(false);
    }, 4500);
  }, []);

  useEffect(() => {
    return () => {
      if (blockedFlashTimerRef.current !== null) {
        window.clearTimeout(blockedFlashTimerRef.current);
      }
    };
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

  const recordChargeProgress = useCallback(({ agentState, uniswapTx, payoutTx }: ChargeProgress) => {
    if (agentState) setAgentState(agentState);
    if (uniswapTx) setRunSwaps((prev) => ({ ...prev, [uniswapTx.tx]: uniswapTx }));
    if (payoutTx) {
      const earned = payoutValueUsd(payoutTx, uniswapTx);
      setRunPayouts((prev) => ({ ...prev, [payoutTx.tx]: earned }));
    }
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

        const sessionId = sessionIdRef.current;
        let watching = true;
        let pollTimer: number;
        const watchBudget = async () => {
          if (!sessionId) return;
          try {
            const state = await fetchSessionBudget(sessionId);
            if (watching) {
              setAgentState((prev) => state.spentUsdc >= prev.spentUsdc ? state : prev);
            }
          } catch {
            // The charge response will also carry the latest budget.
          }
          if (watching) pollTimer = window.setTimeout(watchBudget, 1500);
        };
        pollTimer = window.setTimeout(watchBudget, 1500);

        try {
          // If the charge was approved but the swap or payout did not finish, the server keeps
          // the unfinished payment and finishes it on the next call (no second charge). Try up to 3 times.
          let res: Awaited<ReturnType<typeof requestDoorCharge>> | null = null;
          for (let attempt = 0; res === null; attempt += 1) {
            try {
              res = await requestDoorCharge({
                sessionId: sessionIdRef.current,
                room,
                amountUsdc: feeUsdc,
                reason,
                purpose,
              });
            } catch (e) {
              const failure = e as { retryable?: boolean; progress?: ChargeProgress };
              if (failure.progress) recordChargeProgress(failure.progress);
              if (!failure.retryable || attempt >= 2) throw e;
              setBusyMessage(`Charged, but the payment did not finish. Finishing it now (try ${attempt + 2} of 3)...`);
            }
          }

          if (res.sessionId) setSessionId(res.sessionId);
          recordChargeProgress(res);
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
            engine.onFixerChargeResolved((res.room as RoomId) ?? room, res.purpose ?? purpose, true, res.message);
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
            if (!res.agentState?.revoked) {
              triggerBlockedFlash();
            }
            engine.onFixerChargeResolved((res.room as RoomId) ?? room, res.purpose ?? purpose, false, res.message);
          }
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Testnet request failed";
          engine.onFixerChargeResolved(room, purpose, false, `Network error: ${msg}`);
        } finally {
          watching = false;
          window.clearTimeout(pollTimer);
          setBusyMessage(null);
        }
        return;
      }

      // Practice mode fallback (clearly labelled)
      const current = agentStateRef.current;
      if (current.revoked || feeUsdc > current.remainingUsdc) {
        if (!current.revoked) {
          triggerBlockedFlash();
        }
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
              : room === 2
                ? "Charge blocked: over your limit. Fire the helper and grab the case yourself."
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
    [pushProof, recordChargeProgress, triggerBlockedFlash],
  );

  const handleFireFixer = useCallback(async () => {
    const current = agentStateRef.current;
    if (current.revoked) return;
    clearBlockedFlash();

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
          setAgentState((prev) => ({ ...prev, revoked: true, remainingUsdc: 0 }));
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

    setAgentState((prev) => ({ ...prev, revoked: true, remainingUsdc: 0 }));
    pushProof([
      {
        label: "Practice: Helper fired (spend access off)",
        network: "Practice mode",
        tx: `practice-fire-${Date.now()}`,
        href: "",
        isPractice: true,
      },
    ]);
  }, [clearBlockedFlash, pushProof]);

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
      ensName: ens?.ensName || "kirikoscout.eth",
    });
  }, [agentState, quote, ens]);

  const setMusicPref = (on: boolean) => {
    heistMusic.enabled = on;
    if (!on) heistMusic.stop();
    writeStoredPref(MUSIC_STORAGE_KEY, on);
    setMusicOn(on);
  };

  const setSfxPref = (on: boolean) => {
    arcadeSound.muted = !on;
    writeStoredPref(SFX_STORAGE_KEY, on);
    setSfxOn(on);
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== "m" || e.metaKey || e.ctrlKey || e.altKey) return;
      e.preventDefault();
      setMusicPref(!heistMusic.enabled);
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

  // Music follows the Music pill, never restarts when it is off, and pauses with the game
  useEffect(() => {
    heistMusic.enabled = musicOn;
    if (shouldPlayMusic({ interacted, musicOn, paused: hud.paused })) {
      heistMusic.start();
    } else {
      heistMusic.stop();
    }
  }, [interacted, musicOn, hud.paused]);

  useEffect(() => () => heistMusic.stop(), []);

  useEffect(() => {
    if (!isPhone) setMenuOpen(false);
  }, [isPhone]);

  useEffect(() => {
    if (isPhone && menuOpen) menuRef.current?.showModal();
  }, [isPhone, menuOpen]);

  useEffect(() => {
    if (!phoneModalOpen) return;
    const engine = engineRef.current;
    engine?.setMenuActive(true);
    return () => engine?.setMenuActive(false);
  }, [phoneModalOpen]);

  const closePhoneMenu = () => {
    menuRef.current?.close();
    setMenuOpen(false);
  };

  const handleTouchMove = useCallback((x: number, y: number) => {
    engineRef.current?.setVirtualMove(x, y);
  }, []);

  const handleTouchSprint = useCallback((active: boolean) => {
    engineRef.current?.setVirtualSprint(active);
  }, []);

  const handleTouchToss = useCallback(() => {
    engineRef.current?.tossDonut();
  }, []);

  const handleTouchInteract = useCallback(() => {
    engineRef.current?.triggerPrimaryInteract();
  }, []);

  const startGame = async (preferPractice = false) => {
    setStartingSession(true);
    setProofs([]);
    setLatestReceipt(null);
    setRunSwaps({});
    setRunPayouts({});
    clearBlockedFlash();

    if (!preferPractice && backendStatus?.mode === "live") {
      try {
        setBusyMessage("Registering spend limit on Hedera...");
        const started = await startLiveSession();
        setMode("live");
        setSessionId(started.sessionId);
        setAgentState(started.agentState);
        setEns(started.ens);
        setQuote(started.quote);
        pushProof([
          {
            label: `Session ${formatUsd(started.agentState.capUsdc)} spend limit registered`,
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

  const playing = hud.phase === "playing" && !hud.paused;
  const busy = Boolean(busyMessage);
  const limitReceipt = proofs.find((p) => /limit registered/i.test(p.label)) ?? null;

  type Pill = Parameters<typeof ActionPill>[0] & { id: string };

  // The helper's paid offer, shown inside its speech bubble
  let offer: Pill | null = null;
  if (playing && !agentState.revoked) {
    if (hud.room === 1 && hud.guardMode === "chase") {
      offer = {
        id: "escape",
        tone: "main",
        verb: `Pay $${hud.fixer.chaseEscapeFeeUsdc.toFixed(2)}`,
        text: "to escape the chase",
        icon: "/game/smoke-bomb@2x.png",
        disabled: busy,
        onClick: () => engineRef.current?.triggerChaseEscape(),
      };
    } else if (hud.room === 1 && !hud.door1Open) {
      offer = {
        id: "door",
        tone: "main",
        verb: `Pay $${hud.fixer.feeUsdc.toFixed(2)}`,
        text: "to open the shortcut",
        icon: "/game/door-locked@2x.png",
        keyHint: "E",
        disabled: busy,
        onClick: () => engineRef.current?.triggerHudShortcutCharge(),
      };
    } else if (hud.room === 2 && !hud.room2Blocked) {
      offer = {
        id: "bypass",
        tone: "main",
        verb: `Try $${hud.fixer.feeUsdc.toFixed(2)}`,
        text: "to switch off the lasers",
        icon: "/game/door-locked@2x.png",
        keyHint: "E",
        disabled: busy,
        onClick: () => engineRef.current?.triggerHudShortcutCharge(),
      };
    }
  }

  // The player's own moves, as a neat list. Recommended move first and highlighted.
  const near = hud.nearInteractable;
  const stepPill: Pill =
    near === "stairs" && hud.room === 1
      ? { id: "step", verb: "Take", text: "the stairs to the laser room (-5s)", icon: "/game/stairs@2x.png", keyHint: "E" }
      : near === "door" && hud.room === 1 && hud.door1Open
        ? { id: "step", verb: "Go", text: "through the open door", icon: "/game/door-open@2x.png", keyHint: "E" }
        : near === "exit" && hud.hasCase
          ? { id: "step", verb: "Escape", text: "through the exit", icon: "/game/case@2x.png", keyHint: "E" }
          : {
              id: "step",
              verb: "Step",
              text: "",
              disabled: true,
              disabledReason: "Walk up to the stairs or an open door",
            };
  stepPill.onClick = () => engineRef.current?.triggerPrimaryInteract();
  if (!playing || busy) stepPill.disabled = true;

  const donutPill: Pill = {
    id: "donut",
    verb: "Toss",
    text: "a donut to distract the guard",
    icon: "/game/donut@2x.png",
    keyHint: "Click / F",
    label: `Toss a donut (${hud.donutsHeld})`,
    disabled: !playing || busy || hud.room !== 1 || hud.donutsHeld <= 0,
    disabledReason:
      hud.room !== 1 ? "No guards in this room" : hud.donutsHeld <= 0 ? "No donuts yet. Pick one up off the floor" : undefined,
    onClick: () => engineRef.current?.tossDonut(),
  };

  const smokePill: Pill =
    hud.smokeBombsHeld > 0
      ? {
          id: "smoke",
          verb: "Use smoke",
          text: `to hide from the guard (${hud.smokeBombsHeld} left)`,
          icon: "/game/smoke-bomb@2x.png",
          keyHint: "G",
          disabled: !playing || busy,
          onClick: () => engineRef.current?.useSmokeBomb(),
        }
      : {
          id: "smoke",
          verb: agentState.revoked || hud.room !== 1 ? "Buy smoke" : `Buy $${hud.fixer.smokeFeeUsdc.toFixed(2)}`,
          text: "smoke bomb from the helper",
          icon: "/game/smoke-bomb@2x.png",
          keyHint: "B",
          disabled: !playing || busy || agentState.revoked || hud.room !== 1,
          disabledReason: agentState.revoked
            ? "Helper is fired. No more smoke for sale"
            : hud.room !== 1
              ? "No guards in this room"
              : undefined,
          onClick: () => engineRef.current?.triggerBuySmokeBomb(),
        };

  const moves: Pill[] = [stepPill, donutPill, smokePill];
  const pick =
    !stepPill.disabled
      ? "step"
      : hud.guardMode === "chase" && hud.smokeBombsHeld > 0 && !smokePill.disabled
        ? "smoke"
        : !donutPill.disabled
          ? "donut"
          : null;
  if (pick) {
    const idx = moves.findIndex((m) => m.id === pick);
    const [m] = moves.splice(idx, 1);
    moves.unshift({ ...m, tone: "main" });
  }

  const firePill: Pill = {
    id: "fire",
    tone: "danger",
    verb: "Fire",
    text: "the helper and cancel its spending",
    keyHint: "X",
    label: agentState.revoked ? "Helper fired." : "Fire this helper.",
    disabled: agentState.revoked || hud.phase !== "playing" || Boolean(busyMessage),
    disabledReason: agentState.revoked ? "Helper fired. Its spending is off." : undefined,
    onClick: () => void handleFireFixer(),
  };

  let phoneAction: Pill | null = null;
  if (playing && !busy) {
    if (!stepPill.disabled) {
      phoneAction = { ...stepPill, tone: "main", keyHint: undefined };
    } else if (hud.room === 1 && hud.guardMode === "chase") {
      if (hud.smokeBombsHeld > 0 && !smokePill.disabled) {
        phoneAction = { ...smokePill, tone: "main", keyHint: undefined };
      } else if (offer && !offer.disabled) {
        phoneAction = { ...offer, tone: "main", keyHint: undefined };
      }
    } else if (hud.room === 2 && hud.room2Blocked && !firePill.disabled) {
      phoneAction = { ...firePill, keyHint: undefined };
    } else if (hud.room === 1 && hud.smokeBombsHeld > 0 && !smokePill.disabled) {
      phoneAction = { ...smokePill, tone: "main", keyHint: undefined };
    } else if (!smokePill.disabled && hud.room === 1 && near !== "door") {
      phoneAction = { ...smokePill, tone: "main", keyHint: undefined };
    } else if (offer && !offer.disabled) {
      phoneAction = { ...offer, tone: "main", keyHint: undefined };
    } else if (!smokePill.disabled) {
      phoneAction = { ...smokePill, tone: "main", keyHint: undefined };
    } else if (!firePill.disabled) {
      phoneAction = { ...firePill, keyHint: undefined };
    }
  }

  const phonePrompt = (hud.bannerText || hud.promptText)
    .replace("Press E to enter the laser room.", "Tap Enter door to enter the laser room.")
    .replace("Press G to use smoke.", "Tap Use smoke when you need it.");

  const isLowTime = hud.phase === "playing" && hud.alarmSecondsLeft <= 10;
  const isChased = hud.phase === "playing" && hud.room === 1 && hud.guardMode === "chase";
  const showFail = hud.phase === "caught" || hud.phase === "laser_hit" || hud.phase === "timeout";
  const showEscaped = hud.phase === "escaped";
  const runOver = showFail || showEscaped;
  const budgetMeter = computeBudgetMeter(agentState, budgetBlockedFlash);
  const helperBooks = computeHelperBooks({
    payoutsUsd: Object.values(runPayouts),
    swaps: Object.values(runSwaps).map(({ amountInUsdc, feeTier }) => ({
      amountInUsdc: Number(amountInUsdc),
      feeTier,
    })),
  });

  const stageElement = (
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
                limit you can revoke at any time. No wallet needed: it is test money, paid by Kiriko.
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
                {isPhone ? (
                  <span>Left thumb: Move · Right thumb: Sprint, Toss, Open</span>
                ) : (
                  <>
                    <span>WASD / Arrows: Move</span>
                    <span>Shift: Sprint</span>
                    <span>Click or F: Throw donut</span>
                    <span>E: Door / Stairs</span>
                    <span>G: Use smoke</span>
                    <span>B: Buy smoke</span>
                    <span>X: Fire helper</span>
                    <span>P / Esc: Pause</span>
                  </>
                )}
              </div>
            </div>
          </div>
        )}

        {/* PAUSED CARD */}
        {hud.paused && hud.phase === "playing" && (
          <div className="stage-overlay">
            <div className="result-card result-card--pause">
              <h2 className="result-title">Paused</h2>
              <p className="result-copy">
                {isPhone
                  ? "The alarm clock and the guards are frozen. Tap Resume to carry on."
                  : "The alarm clock and the guards are frozen. Press P or Esc to carry on."}
              </p>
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
                {isPhone ? "Retry" : "Retry (R)"}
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
              </dl>

              <div className="win-books" aria-label="Helper's books in USD">
                <div className="win-books__head">
                  <span>Helper&apos;s books (USD)</span>
                  <span className="win-books__status">
                    {agentState.revoked ? "Fired (revoked)" : "Active"}
                    {hud.room2Blocked ? " · $6.50 grab refused" : ""}
                  </span>
                </div>
                <dl className="win-books__grid">
                  <div>
                    <dt>Earned</dt>
                    <dd>{formatUsd(helperBooks.earnedUsd)}</dd>
                  </div>
                  <div>
                    <dt>Gas</dt>
                    <dd>{formatUsd(helperBooks.gasUsd)}</dd>
                  </div>
                  <div>
                    <dt>Fees</dt>
                    <dd>{formatFeeUsd(helperBooks.feesUsd)}</dd>
                  </div>
                  <div>
                    <dt>Net</dt>
                    <dd>{formatUsd(helperBooks.netUsd)}</dd>
                  </div>
                </dl>
              </div>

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
                  {isPhone ? "Play again" : "Play again (R)"}
                </button>
                <button type="button" className="btn-ghost" onClick={() => setJudgeOpen(true)}>
                  All receipts
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* PHONE LANDSCAPE SIDE OVERLAYS: joystick left edge, action buttons right edge */}
      {isPhoneLandscape && hud.phase !== "title" && !runOver && !hud.paused && (
        <TouchControls
          layout="landscape"
          disabled={!playing || busy || phoneModalOpen}
          donutsHeld={hud.donutsHeld}
          room={hud.room}
          nearInteractable={hud.nearInteractable}
          door1Open={hud.door1Open}
          hasCase={hud.hasCase}
          doorLockedOut={agentState.revoked || hud.room2Blocked}
          sprint={hud.sprint}
          leftOverlay={
            <div className={`landscape-helper-chip ${agentState.revoked ? "landscape-helper-chip--fired" : ""}`}>
              <div className="landscape-helper-chip__head">
                <img src="/game/fixer.png" alt="" width={18} height={18} className="fixer-icon" />
                <strong>{ens?.ensName || "kirikoscout.eth"}</strong>
              </div>
              <p className="landscape-helper-chip__msg">{phonePrompt}</p>
            </div>
          }
          rightOverlay={
            phoneAction ? (
              <div className="landscape-action-pill">
                <ActionPill {...phoneAction} />
              </div>
            ) : null
          }
          onMove={handleTouchMove}
          onSprintChange={handleTouchSprint}
          onToss={handleTouchToss}
          onInteract={handleTouchInteract}
        />
      )}
    </main>
  );

  return (
    <div
      className={`arcade-shell ${isPhone ? "arcade-shell--phone" : "arcade-shell--desktop"} ${
        isPhoneLandscape ? "arcade-shell--phone-landscape" : ""
      }`}
    >
      {/* TOP HUD PANEL */}
      {isPhone ? (
        <header className={`hud-top hud-top--phone ${isPhoneLandscape ? "hud-top--phone-landscape" : ""}`}>
          <div className="hud-phone-status">
            <div className={`hud-timer ${isLowTime ? "hud-timer--urgent" : ""}`} aria-live="polite">
              {hud.hasCase && (
                <img src="/game/case.png" alt="Case secured" className="hud-case-icon" width={18} height={18} />
              )}
              <span>{isChased ? formatAlarm(hud.alarmSecondsLeft) : `Alarm ${formatAlarm(hud.alarmSecondsLeft)}`}</span>
            </div>

            {isPhoneLandscape && hud.phase !== "title" && <BudgetMeter meter={budgetMeter} compact />}

            {isChased && (
              <div className="hud-chase-pill" role="alert">
                Hide {hud.chaseSecondsLeft.toFixed(1)}s
              </div>
            )}
          </div>

          <div className="hud-phone-controls">
            <button
              type="button"
              className={`phone-top-btn ${hud.paused ? "phone-top-btn--active" : ""}`}
              disabled={hud.phase !== "playing"}
              aria-pressed={hud.paused}
              onClick={() => engineRef.current?.togglePause()}
            >
              {hud.paused ? "Resume" : "Pause"}
            </button>
            <button
              type="button"
              className={`phone-top-btn ${menuOpen ? "phone-top-btn--active" : ""}`}
              aria-expanded={menuOpen}
              aria-haspopup="dialog"
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              Menu
            </button>
          </div>
        </header>
      ) : (
        <header className="hud-top">
          <div className="hud-brand">
            <img src="/logo.svg" alt="" className="hud-logo" width={26} height={26} />
            <span className="hud-title">Kiriko</span>
            <span className={`mode-pill mode-pill--${mode}`}>
              {mode === "live" ? "Live testnet" : "Practice mode"}
            </span>
          </div>

          <div className="hud-status-group">
            <div className={`hud-timer ${isLowTime ? "hud-timer--urgent" : ""}`} aria-live="polite">
              {hud.hasCase && (
                <img src="/game/case.png" alt="Case secured" className="hud-case-icon" width={22} height={22} />
              )}
              <span>Alarm {formatAlarm(hud.alarmSecondsLeft)}</span>
            </div>

            {hud.phase !== "title" && <BudgetMeter meter={budgetMeter} />}

            {isChased && (
              <div className="hud-chase-pill" role="alert">
                Chase {hud.chaseSecondsLeft.toFixed(1)}s — Hide!
              </div>
            )}
          </div>

          <div className="hud-actions">
            <ActionPill
              size="sm"
              verb={hud.paused ? "Resume" : "Pause"}
              text=""
              keyHint="P"
              disabled={hud.phase !== "playing"}
              pressed={hud.paused}
              label={hud.paused ? "Resume game" : "Pause game"}
              onClick={() => engineRef.current?.togglePause()}
            />
            <ActionPill
              size="sm"
              verb="Music"
              text={musicOn ? "on" : "off"}
              keyHint="M"
              pressed={musicOn}
              label={musicOn ? "Music on" : "Music off"}
              onClick={() => setMusicPref(!musicOn)}
            />
            <ActionPill
              size="sm"
              verb="Effects"
              text={sfxOn ? "on" : "off"}
              pressed={sfxOn}
              label={sfxOn ? "Sound effects on" : "Sound effects off"}
              onClick={() => setSfxPref(!sfxOn)}
            />
            <ActionPill
              size="sm"
              verb="For judges"
              text=""
              label="For judges: receipts"
              onClick={() => setJudgeOpen(true)}
            />
          </div>
        </header>
      )}

      {/* PHONE PORTRAIT BUDGET BAR: always on screen during play without changing portrait deck */}
      {isPhone && !isPhoneLandscape && hud.phase !== "title" && (
        <div className="phone-portrait-budget">
          <BudgetMeter meter={budgetMeter} compact />
        </div>
      )}

      {/* MAIN PLAYFIELD + CONTROLS */}
      <div className={isPhone ? "phone-workspace" : "desktop-workspace"}>
        {stageElement}
        {isPhone ? (
          !isPhoneLandscape && (
            <footer className="hud-bottom hud-bottom--phone">
              <TouchControls
                disabled={!playing || busy || phoneModalOpen}
                donutsHeld={hud.donutsHeld}
                room={hud.room}
                nearInteractable={hud.nearInteractable}
                door1Open={hud.door1Open}
                hasCase={hud.hasCase}
                doorLockedOut={agentState.revoked || hud.room2Blocked}
                sprint={hud.sprint}
                onMove={handleTouchMove}
                onSprintChange={handleTouchSprint}
                onToss={handleTouchToss}
                onInteract={handleTouchInteract}
              />

              <div className="phone-info">
                {hud.phase !== "title" && (
                  <div className={`hud-prompt hud-prompt--${hud.bannerTone}`} aria-live="polite">
                    {phonePrompt}
                  </div>
                )}

                {phoneAction && (
                  <div className="phone-current-action">
                    <ActionPill {...phoneAction} />
                  </div>
                )}

                <div className={`fixer-bubble ${agentState.revoked ? "fixer-bubble--fired" : ""}`}>
                  <div className="fixer-header">
                    <img src="/game/fixer.png" alt="" width={22} height={22} className="fixer-icon" />
                    <strong>{ens?.ensName || "kirikoscout.eth"}</strong>
                    <span className={`fixer-state fixer-state--${runOver ? "waiting" : hud.fixer.action.toLowerCase()}`}>
                      {runOver
                        ? "Run over"
                        : hud.fixer.action === "FAIR_OFFER"
                          ? "Fair offer"
                          : hud.fixer.action === "OVERCHARGE"
                            ? "Overcharging"
                            : hud.fixer.action === "FIRED"
                              ? "Fired"
                              : "Waiting"}
                    </span>
                    {hud.phase !== "title" && (
                      <span className="phone-limit-tag">${budgetMeter.leftUsdc.toFixed(2)} left</span>
                    )}
                  </div>
                  <p className="fixer-reason">
                    {agentState.revoked
                      ? "You fired me. I can't spend your money anymore."
                      : runOver
                        ? `Run over. I earned ${formatUsd(helperBooks.earnedUsd)} this time. Tap Retry to go again.`
                        : hud.fixer.reason.replace("pop your smoke bomb (G)", "tap Use smoke")}
                  </p>
                </div>
              </div>
            </footer>
          )
        ) : (
          <aside className="hud-bottom hud-sidebar" aria-label="Game controls and AI helper">
            <div className="hud-moves">
              <div className={`hud-prompt hud-prompt--${hud.bannerTone}`} aria-live="polite">
                {hud.bannerText || hud.promptText}
              </div>
              <div className="act-list">
                {moves.map((m) => (
                  <ActionPill key={m.id} {...m} />
                ))}
              </div>
            </div>

            <div className="hud-helper">
              <div className={`fixer-bubble ${agentState.revoked ? "fixer-bubble--fired" : ""}`}>
                <div className="fixer-header">
                  <img src="/game/fixer.png" alt="" width={26} height={26} className="fixer-icon" />
                  <strong>{ens?.ensName || "kirikoscout.eth"}</strong>
                  <span className={`fixer-state fixer-state--${runOver ? "waiting" : hud.fixer.action.toLowerCase()}`}>
                    {runOver
                      ? "Run over"
                      : hud.fixer.action === "FAIR_OFFER"
                        ? "Fair offer"
                        : hud.fixer.action === "OVERCHARGE"
                          ? "Overcharging"
                          : hud.fixer.action === "FIRED"
                            ? "Fired"
                            : "Waiting"}
                  </span>
                </div>
                <p className="fixer-reason">
                  {agentState.revoked
                    ? "You fired me. I can't spend your money anymore."
                    : runOver
                      ? `Run over. I earned ${formatUsd(helperBooks.earnedUsd)} this time. Press R to go again.`
                      : hud.fixer.reason}
                </p>
                {offer && !runOver && <ActionPill {...offer} />}
              </div>

              <ActionPill {...firePill} />

              {hud.phase !== "title" && (
                <p className="quiet-line">
                  Test money only, paid by Kiriko, not you. ${agentState.capUsdc.toFixed(2)} limit registered
                  {mode === "practice" ? " (practice)" : " on Hedera"}
                  {limitReceipt?.href ? (
                    <>
                      {" · "}
                      <a href={limitReceipt.href} target="_blank" rel="noreferrer">
                        view receipt
                      </a>
                    </>
                  ) : null}
                </p>
              )}
              {latestReceipt && latestReceipt !== limitReceipt && (
                <p className="quiet-line">
                  Last: {latestReceipt.label}
                  {latestReceipt.href ? (
                    <>
                      {" · "}
                      <a href={latestReceipt.href} target="_blank" rel="noreferrer">
                        view
                      </a>
                    </>
                  ) : null}
                </p>
              )}
            </div>
          </aside>
        )}
      </div>

      {isPhone && menuOpen && (
        <dialog
          ref={menuRef}
          className="phone-menu-backdrop"
          aria-label="Game menu"
          onCancel={(e) => {
            e.preventDefault();
            closePhoneMenu();
          }}
          onClick={closePhoneMenu}
        >
          <div className="phone-menu-sheet box" onClick={(e) => e.stopPropagation()}>
            <div className="phone-menu-header">
              <div className="hud-brand">
                <img src="/logo.svg" alt="" className="hud-logo" width={24} height={24} />
                <span className="hud-title">Kiriko</span>
                <span className={`mode-pill mode-pill--${mode}`}>
                  {mode === "live" ? "Live testnet" : "Practice"}
                </span>
              </div>
              <button type="button" className="btn-ghost phone-menu-close" onClick={closePhoneMenu}>
                Close
              </button>
            </div>

            <div className="phone-menu-list">
              <ActionPill
                verb="Music"
                text={musicOn ? "on" : "off"}
                pressed={musicOn}
                label={musicOn ? "Music on" : "Music off"}
                onClick={() => setMusicPref(!musicOn)}
              />
              <ActionPill
                verb="Effects"
                text={sfxOn ? "on" : "off"}
                pressed={sfxOn}
                label={sfxOn ? "Sound effects on" : "Sound effects off"}
                onClick={() => setSfxPref(!sfxOn)}
              />
              <ActionPill
                verb="For judges"
                text="receipts"
                onClick={() => {
                  closePhoneMenu();
                  setJudgeOpen(true);
                }}
              />
            </div>
          </div>
        </dialog>
      )}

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
        books={helperBooks}
        room2Blocked={hud.room2Blocked}
      />
    </div>
  );
}
export default App;
