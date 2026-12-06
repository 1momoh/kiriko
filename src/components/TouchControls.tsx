import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent, ReactNode } from "react";

interface TouchControlsProps {
  disabled: boolean;
  donutsHeld: number;
  room: 1 | 2;
  nearInteractable: "none" | "door" | "stairs" | "exit";
  door1Open: boolean;
  hasCase: boolean;
  doorLockedOut: boolean;
  sprint: number;
  layout?: "deck" | "landscape";
  leftOverlay?: ReactNode;
  rightOverlay?: ReactNode;
  onMove: (x: number, y: number) => void;
  onSprintChange: (active: boolean) => void;
  onToss: () => void;
  onInteract: () => void;
}

const STICK_DEADZONE = 0.16;

export function TouchControls({
  disabled,
  donutsHeld,
  room,
  nearInteractable,
  door1Open,
  hasCase,
  doorLockedOut,
  sprint,
  layout = "deck",
  leftOverlay,
  rightOverlay,
  onMove,
  onSprintChange,
  onToss,
  onInteract,
}: TouchControlsProps) {
  const stickRef = useRef<HTMLDivElement | null>(null);
  const stickPointerIdRef = useRef<number | null>(null);
  const sprintPointerIdRef = useRef<number | null>(null);

  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [stickActive, setStickActive] = useState(false);
  const [sprintHeld, setSprintHeld] = useState(false);

  const resetStick = useCallback(() => {
    stickPointerIdRef.current = null;
    setStickActive(false);
    setKnob({ x: 0, y: 0 });
    onMove(0, 0);
  }, [onMove]);

  const resetSprint = useCallback(() => {
    sprintPointerIdRef.current = null;
    setSprintHeld(false);
    onSprintChange(false);
  }, [onSprintChange]);

  // Release virtual inputs whenever play pauses, ends, tab blurs, or component unmounts
  useEffect(() => {
    if (disabled) {
      resetStick();
      resetSprint();
    }
  }, [disabled, resetStick, resetSprint]);

  useEffect(() => {
    const releaseAll = () => {
      resetStick();
      resetSprint();
    };
    const onVisibility = () => {
      if (document.hidden) releaseAll();
    };
    window.addEventListener("blur", releaseAll);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("blur", releaseAll);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [resetStick, resetSprint]);

  useEffect(() => {
    return () => {
      onMove(0, 0);
      onSprintChange(false);
    };
  }, [onMove, onSprintChange]);

  const updateStickFromPoint = useCallback(
    (clientX: number, clientY: number) => {
      const el = stickRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const maxR = Math.max(24, rect.width * 0.34);

      const dx = clientX - cx;
      const dy = clientY - cy;
      const dist = Math.hypot(dx, dy);

      if (dist < 1) {
        setKnob({ x: 0, y: 0 });
        onMove(0, 0);
        return;
      }

      const clamped = Math.min(dist, maxR);
      const nx = dx / dist;
      const ny = dy / dist;
      setKnob({ x: nx * clamped, y: ny * clamped });

      if (dist / maxR < STICK_DEADZONE) {
        onMove(0, 0);
      } else {
        onMove(nx, ny);
      }
    },
    [onMove],
  );

  const handleStickDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0 || stickPointerIdRef.current !== null) return;
    e.preventDefault();
    stickPointerIdRef.current = e.pointerId;
    setStickActive(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture is unavailable
    }
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const handleStickMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== stickPointerIdRef.current) return;
    e.preventDefault();
    updateStickFromPoint(e.clientX, e.clientY);
  };

  const handleStickUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== stickPointerIdRef.current) return;
    e.preventDefault();
    resetStick();
  };

  const handleSprintDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (disabled || e.button !== 0 || sprintPointerIdRef.current !== null) return;
    e.preventDefault();
    sprintPointerIdRef.current = e.pointerId;
    setSprintHeld(true);
    onSprintChange(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture is unavailable
    }
  };

  const handleSprintUp = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerId !== sprintPointerIdRef.current) return;
    e.preventDefault();
    resetSprint();
  };

  const interactLabel =
    nearInteractable === "stairs" && room === 1
      ? "Take stairs"
      : nearInteractable === "door" && room === 1 && door1Open
        ? "Enter door"
        : nearInteractable === "exit" && hasCase
          ? "Escape"
          : "Open";

  const canInteractNow =
    (nearInteractable === "door" && ((room === 1 && door1Open) || !doorLockedOut)) ||
    (nearInteractable === "stairs" && room === 1) ||
    (nearInteractable === "exit" && hasCase);

  const canTossNow = room === 1 && donutsHeld > 0;

  return (
    <div
      className={`touch-deck ${layout === "landscape" ? "touch-deck--landscape" : ""} ${disabled ? "touch-deck--disabled" : ""}`}
      aria-label="Touch controls"
    >
      <div className="touch-side touch-side--left">
        {leftOverlay}
        <div className="touch-stick-wrap">
          <div
            ref={stickRef}
            className={`touch-stick ${stickActive ? "touch-stick--active" : ""}`}
            role="application"
            aria-label="Move joystick"
            onPointerDown={handleStickDown}
            onPointerMove={handleStickMove}
            onPointerUp={handleStickUp}
            onPointerCancel={handleStickUp}
            onLostPointerCapture={handleStickUp}
          >
            <span className="touch-stick__dir touch-stick__dir--n" aria-hidden="true">▲</span>
            <span className="touch-stick__dir touch-stick__dir--s" aria-hidden="true">▼</span>
            <span className="touch-stick__dir touch-stick__dir--w" aria-hidden="true">◄</span>
            <span className="touch-stick__dir touch-stick__dir--e" aria-hidden="true">►</span>
            <div
              className="touch-stick__knob"
              style={{ transform: `translate3d(${knob.x.toFixed(1)}px, ${knob.y.toFixed(1)}px, 0)` }}
            >
              <span className="touch-stick__label">Move</span>
            </div>
          </div>
        </div>
      </div>

      <div className="touch-side touch-side--right">
        {rightOverlay}
        <div className="touch-buttons">
          <button
            type="button"
            className={`touch-btn touch-btn--sprint ${sprintHeld ? "touch-btn--active" : ""}`}
            disabled={disabled}
            aria-pressed={sprintHeld}
            aria-label="Sprint (hold)"
            onPointerDown={handleSprintDown}
            onPointerUp={handleSprintUp}
            onPointerCancel={handleSprintUp}
            onLostPointerCapture={handleSprintUp}
          >
            <span className="touch-btn__title">Sprint</span>
            <span className="touch-sprint-bar" aria-hidden="true">
              <span
                className="touch-sprint-fill"
                style={{ width: `${Math.round(Math.max(0, Math.min(1, sprint)) * 100)}%` }}
              />
            </span>
          </button>

          <button
            type="button"
            className={`touch-btn touch-btn--toss ${canTossNow ? "touch-btn--ready" : "touch-btn--muted"}`}
            disabled={disabled || !canTossNow}
            aria-label={`Toss a donut (${donutsHeld} left)`}
            onClick={onToss}
          >
            <img src="/game/donut@2x.png" alt="" className="touch-btn__icon" width={20} height={20} />
            <span className="touch-btn__title">
              Toss{donutsHeld > 0 ? ` (${donutsHeld})` : ""}
            </span>
          </button>

          <button
            type="button"
            className={`touch-btn touch-btn--open ${canInteractNow ? "touch-btn--ready" : ""}`}
            disabled={disabled || !canInteractNow}
            aria-label={interactLabel}
            onClick={onInteract}
          >
            <span className="touch-btn__title">{interactLabel}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
