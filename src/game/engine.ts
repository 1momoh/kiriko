import { evaluateFixer } from "./fixerAi";
import { arcadeSound } from "./sound";
import type { ChargePurpose, GamePhase, GuardMode, HudSnapshot, RoomId } from "./types";

export const COLS = 14;
export const ROWS = 10;
export const NATIVE_TILE = 32;
export const RENDER_SCALE = 2;
export const TILE = NATIVE_TILE * RENDER_SCALE; // 64px
export const CANVAS_W = COLS * TILE; // 896px
export const CANVAS_H = ROWS * TILE; // 640px

export const PALETTE = {
  ink: "#241B14",
  slate: "#7A6650",
  slateFloor: "#5C4B3B",
  slateStripe: "#65533F",
  slateWallTop: "#3A2C20",
  bone: "#F3EAD2",
  amber: "#F6BB53",
  seaGlass: "#76C6BA",
  alarmRed: "#F46B65",
  cream: "#F7EBC8",
  creamDeep: "#EBD9A3",
  gold: "#E0A526",
  orange: "#E8741E",
  text: "#1E1A14",
} as const;

// B = cover crate prop (blocks sight & movement, lets the raccoon hide during a chase)
const ROOM_1_MAP = [
  "##############",
  "#...C....D...#",
  "#...C........#",
  "#.....G..+...#",
  "#..##....+...#",
  "#.B......+...#",
  "#....C.B.....#",
  "#....C.....S.#",
  "#.P.F........#",
  "##############",
];

const ROOM_2_MAP = [
  "##############",
  "#..........E.#",
  "#......K.....#",
  "#............#",
  "#.LLLL..LLLL.#",
  "#............#",
  "#....LLLL....#",
  "#.S......D...#",
  "#............#",
  "##############",
];

const SPRITE_FILES = {
  player: ["/game/player@2x.png", "/game/player.png"],
  playerWalk1: ["/game/player-walk-1@2x.png", "/game/player-walk-1.png"],
  playerWalk2: ["/game/player-walk-2@2x.png", "/game/player-walk-2.png"],
  fixer: ["/game/fixer@2x.png", "/game/fixer.png"],
  guard: ["/game/guard@2x.png", "/game/guard.png"],
  guardWalk1: ["/game/guard-walk-1@2x.png", "/game/guard-walk-1.png"],
  case: ["/game/case@2x.png", "/game/case.png"],
  doorLocked: ["/game/door-locked@2x.png", "/game/door-locked.png"],
  doorOpen: ["/game/door-open@2x.png", "/game/door-open.png"],
  stairs: ["/game/stairs@2x.png", "/game/stairs.png"],
  donut: ["/game/donut@2x.png", "/game/donut.png"],
  smokeBomb: ["/game/smoke-bomb@2x.png", "/game/smoke-bomb.png"],
  cover: ["/game/cover@2x.png", "/game/cover.png"],
} as const;

type SpriteKey = keyof typeof SPRITE_FILES;

export interface ExternalGameState {
  capUsdc: number;
  spentUsdc: number;
  revoked: boolean;
  liveQuoteWeth: string | null;
  ensName?: string;
}

export interface EngineCallbacks {
  onHudUpdate: (hud: HudSnapshot) => void;
  onRequestFixerCharge: (
    room: RoomId,
    feeUsdc: number,
    reason: string,
    purpose: ChargePurpose,
  ) => void;
  onRequestFireFixer: () => void;
  onRequestRetry: () => void;
}

interface DonutItem {
  x: number;
  y: number;
  tossed: boolean;
  eaten: boolean;
}

interface SmokeCloud {
  x: number;
  y: number;
  radius: number;
  secondsLeft: number;
}

interface Waypoint {
  x: number;
  y: number;
  look: boolean;
}

// Guard walks a loop around the lobby: north aisle, east side, past the crates, back west.
// Every point stays more than 5 tiles from the player start (2.5, 8.5).
const GUARD_START = { x: 7.5, y: 3.5 };

const ALARM_START_SECONDS = 65;
const STAIRS_PENALTY_SECONDS = 5;
const CHASE_WINDOW_SECONDS = 6.0;
const HIDE_TO_ESCAPE_SECONDS = 1.0;
const WALK_SPEED = 4.45;
const SPRINT_SPEED = 6.9;
const SPRINT_DRAIN_SECONDS = 2.6;
const SPRINT_REFILL_SECONDS = 4.0;
const SPRINT_RESTART_LEVEL = 0.3;
const THROW_RANGE_TILES = 6.0;
const GUARD_TURN_RATE = 4.2;
const DONUT_EAT_SECONDS = 5.0;
const SMOKE_DURATION_SECONDS = 4.5;

export class KirikoEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private callbacks: EngineCallbacks;
  private sprites: Partial<Record<SpriteKey, HTMLImageElement>> = {};
  private rafId: number | null = null;
  private lastTs = 0;

  // Input state
  private keys = new Set<string>();
  private virtualMove = { x: 0, y: 0 };
  private virtualSprint = false;
  private canvasTap: { pointerId: number; clientX: number; clientY: number } | null = null;
  private mouse = { tx: 0, ty: 0, inside: false };
  private paused = false;
  private menuActive = false;

  // Sprint, score and run stats
  private sprint = 1;
  private sprintExhausted = false;
  private sprinting = false;
  private score = 0;
  private maxRoom: RoomId = 1;
  private lastGuardMode: GuardMode = "patrol";

  // External chain state synced from React
  private ext: ExternalGameState = {
    capUsdc: 5.0,
    spentUsdc: 0,
    revoked: false,
    liveQuoteWeth: null,
  };

  // Core game state
  private phase: GamePhase = "title";
  private room: RoomId = 1;
  private alarmSecondsLeft = ALARM_START_SECONDS;
  private runElapsedSeconds = 0;
  private hasCase = false;
  private door1Open = false;
  private room2Blocked = false;

  // Player & Fixer
  private player = { x: 2.5, y: 8.5, facingX: 1, facingY: 0, moving: false, walkTimer: 0 };
  private fixer = { x: 4.5, y: 8.5, bobPhase: 0 };

  // Guard + Chase + Donut distraction state
  private guard: {
    x: number;
    y: number;
    dir: number;
    facingAngle: number;
    patrolSpeed: number;
    chaseSpeed: number;
    walkTimer: number;
    mode: GuardMode;
    chaseSecondsLeft: number;
    hiddenSeconds: number;
    lastSeenX: number;
    lastSeenY: number;
    targetDonutIdx: number | null;
    donutEatLeft: number;
    route: Waypoint[];
    routeIdx: number;
    lap: number;
    pauseLeft: number;
    lookClock: number;
    lookBase: number;
    stuckClock: number;
  } = {
    x: GUARD_START.x,
    y: GUARD_START.y,
    dir: 1,
    facingAngle: 0,
    patrolSpeed: 2.25,
    chaseSpeed: 3.1,
    walkTimer: 0,
    mode: "patrol",
    chaseSecondsLeft: 0,
    hiddenSeconds: 0,
    lastSeenX: GUARD_START.x,
    lastSeenY: GUARD_START.y,
    targetDonutIdx: null,
    donutEatLeft: 0,
    route: [],
    routeIdx: 0,
    lap: 0,
    pauseLeft: 0,
    lookClock: 0,
    lookBase: 0,
    stuckClock: 0,
  };

  // Donuts & Smoke Bomb
  private donuts: DonutItem[] = [];
  private donutsHeld = 0;
  private smokeBombsHeld = 0;
  private smokeCloud: SmokeCloud | null = null;

  // Lasers (Room 2)
  private laserClock = 0;

  // Feedback / juiciness timers (ms)
  private shakeMs = 0;
  private shakeIntensity = 0;
  private playerHitFlashMs = 0;
  private fixerHitFlashMs = 0;
  private doorSlamMs = 0;
  private caseLiftMs = 0;
  private stairsTransitMs = 0;
  private lastAlarmSecondTick = -1;

  // HUD banner
  private bannerText: string | null = null;
  private bannerTone: "neutral" | "good" | "danger" = "neutral";
  private bannerTimerMs = 0;

  // Reduced motion preference
  private reducedMotion = false;
  private lastHudPushTs = 0;

  constructor(canvas: HTMLCanvasElement, callbacks: EngineCallbacks) {
    this.canvas = canvas;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Could not acquire 2D canvas context");
    this.ctx = ctx;
    this.callbacks = callbacks;

    this.canvas.width = CANVAS_W;
    this.canvas.height = CANVAS_H;
    this.ctx.imageSmoothingEnabled = false;

    if (typeof window !== "undefined" && window.matchMedia) {
      this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    }

    this.loadSprites();
    this.attachInput();
    this.resetRun("title");
  }

  private loadSprites() {
    (Object.keys(SPRITE_FILES) as SpriteKey[]).forEach((key) => {
      const candidates = SPRITE_FILES[key];
      const tryLoad = (idx: number) => {
        if (idx >= candidates.length) return;
        const img = new Image();
        img.src = candidates[idx];
        img.onload = () => {
          this.sprites[key] = img;
        };
        img.onerror = () => {
          tryLoad(idx + 1);
        };
      };
      tryLoad(0);
    });
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    if (this.menuActive) return;
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) {
      if (this.phase === "playing" || this.phase === "charging") {
        e.preventDefault();
      }
    }
    if (k === "p" || k === "escape") {
      if (this.phase === "playing") {
        e.preventDefault();
        this.togglePause();
        return;
      }
    }
    if (this.paused) return;
    this.keys.add(k);

    if (this.phase === "playing") {
      if (k === "e" || k === " ") {
        this.triggerPrimaryInteract();
      } else if (k === "f") {
        this.tossDonut();
      } else if (k === "g") {
        this.useSmokeBomb();
      } else if (k === "b") {
        this.triggerBuySmokeBomb();
      } else if (k === "x" && !this.ext.revoked) {
        this.callbacks.onRequestFireFixer();
      }
    } else if (k === "r") {
      if (
        this.phase === "caught" ||
        this.phase === "laser_hit" ||
        this.phase === "timeout" ||
        this.phase === "escaped"
      ) {
        this.callbacks.onRequestRetry();
      }
    }
  };

  private clearVirtualInput() {
    this.canvasTap = null;
    this.virtualMove.x = 0;
    this.virtualMove.y = 0;
    this.virtualSprint = false;
  }

  public setVirtualMove(x: number, y: number) {
    const mag = Math.hypot(x, y);
    if (mag < 0.05) {
      this.virtualMove.x = 0;
      this.virtualMove.y = 0;
      return;
    }
    if (mag > 1) {
      this.virtualMove.x = x / mag;
      this.virtualMove.y = y / mag;
    } else {
      this.virtualMove.x = x;
      this.virtualMove.y = y;
    }
  }

  public setVirtualSprint(active: boolean) {
    this.virtualSprint = active;
  }

  public setMenuActive(active: boolean) {
    this.menuActive = active;
    this.keys.clear();
    this.clearVirtualInput();
  }

  private handleBlur = () => {
    this.keys.clear();
    this.clearVirtualInput();
  };

  private handleVisibility = () => {
    if (document.hidden && this.phase === "playing" && !this.paused) {
      this.setPaused(true);
    }
  };

  public setPaused(paused: boolean) {
    if (paused && this.phase !== "playing") return;
    if (this.paused === paused) return;
    this.paused = paused;
    this.keys.clear();
    this.clearVirtualInput();
    this.pushHud(true);
  }

  public togglePause() {
    this.setPaused(!this.paused);
  }

  private updatePointer(e: { clientX: number; clientY: number }) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const px = ((e.clientX - rect.left) * CANVAS_W) / rect.width;
    const py = ((e.clientY - rect.top) * CANVAS_H) / rect.height;
    this.mouse.tx = px / TILE;
    this.mouse.ty = py / TILE;
  }

  private handlePointerMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    this.updatePointer(e);
    this.mouse.inside = true;
  };

  private handlePointerLeave = () => {
    this.mouse.inside = false;
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (this.paused || this.menuActive || e.button !== 0 || this.phase !== "playing") return;
    if (e.pointerType === "touch") {
      this.canvasTap = { pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY };
      this.mouse.inside = false;
      return;
    }
    this.updatePointer(e);
    this.tossDonut(this.mouse.tx, this.mouse.ty);
  };

  private handlePointerUp = (e: PointerEvent) => {
    const tap = this.canvasTap;
    if (tap?.pointerId !== e.pointerId) return;
    this.canvasTap = null;
    if (this.paused || this.menuActive || this.donutsHeld <= 0) return;
    if (Math.hypot(tap.clientX - e.clientX, tap.clientY - e.clientY) > 10) return;
    this.updatePointer(e);
    this.tossDonut(this.mouse.tx, this.mouse.ty);
  };

  private handlePointerCancel = (e: PointerEvent) => {
    if (this.canvasTap?.pointerId === e.pointerId) this.canvasTap = null;
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.key.toLowerCase());
  };

  private attachInput() {
    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("blur", this.handleBlur);
    document.addEventListener("visibilitychange", this.handleVisibility);
    this.canvas.addEventListener("pointermove", this.handlePointerMove);
    this.canvas.addEventListener("pointerleave", this.handlePointerLeave);
    this.canvas.addEventListener("pointerdown", this.handlePointerDown);
    this.canvas.addEventListener("pointerup", this.handlePointerUp);
    this.canvas.addEventListener("pointercancel", this.handlePointerCancel);
  }

  public destroy() {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("blur", this.handleBlur);
    document.removeEventListener("visibilitychange", this.handleVisibility);
    this.canvas.removeEventListener("pointermove", this.handlePointerMove);
    this.canvas.removeEventListener("pointerleave", this.handlePointerLeave);
    this.canvas.removeEventListener("pointerdown", this.handlePointerDown);
    this.canvas.removeEventListener("pointerup", this.handlePointerUp);
    this.canvas.removeEventListener("pointercancel", this.handlePointerCancel);
  }

  public startLoop() {
    if (this.rafId !== null) return;
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      this.update(dt, ts);
      this.render(ts);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public syncExternalState(ext: ExternalGameState) {
    const wasRevoked = this.ext.revoked;
    this.ext = { ...ext };
    if (!wasRevoked && ext.revoked) {
      this.fixerHitFlashMs = 120;
      this.triggerShake(4, 140);
      this.showBanner("Helper fired.", "good", 3500);
      arcadeSound.fireFixer();
    }
    this.pushHud(true);
  }

  public startNewRun() {
    this.resetRun("playing");
    this.pushHud(true);
  }

  public resetRun(initialPhase: GamePhase = "playing") {
    this.phase = initialPhase;
    this.paused = false;
    this.room = 1;
    this.alarmSecondsLeft = ALARM_START_SECONDS;
    this.runElapsedSeconds = 0;
    this.hasCase = false;
    this.door1Open = false;
    this.room2Blocked = false;
    this.player = { x: 2.5, y: 8.5, facingX: 1, facingY: 0, moving: false, walkTimer: 0 };
    this.fixer = { x: 4.5, y: 8.5, bobPhase: 0 };
    this.sprint = 1;
    this.sprintExhausted = false;
    this.sprinting = false;
    this.score = 0;
    this.maxRoom = 1;
    this.lastGuardMode = "patrol";
    this.guard = {
      x: GUARD_START.x,
      y: GUARD_START.y,
      dir: 1,
      facingAngle: 0,
      patrolSpeed: 2.25,
      chaseSpeed: 3.1,
      walkTimer: 0,
      mode: "patrol",
      chaseSecondsLeft: 0,
      hiddenSeconds: 0,
      lastSeenX: GUARD_START.x,
      lastSeenY: GUARD_START.y,
      targetDonutIdx: null,
      donutEatLeft: 0,
      route: [],
      routeIdx: 0,
      lap: 0,
      pauseLeft: 0,
      lookClock: 0,
      lookBase: 0,
      stuckClock: 0,
    };
    this.donuts = [
      { x: 2.5, y: 6.5, tossed: false, eaten: false },
      { x: 10.5, y: 6.5, tossed: false, eaten: false },
    ];
    this.donutsHeld = 0;
    this.smokeBombsHeld = 0;
    this.smokeCloud = null;
    this.laserClock = 0;
    this.shakeMs = 0;
    this.playerHitFlashMs = 0;
    this.fixerHitFlashMs = 0;
    this.doorSlamMs = 0;
    this.caseLiftMs = 0;
    this.stairsTransitMs = 0;
    this.lastAlarmSecondTick = -1;
    this.bannerText = null;
    this.bannerTimerMs = 0;
    this.keys.clear();
    this.clearVirtualInput();
  }

  public setCharging(active: boolean, message?: string) {
    if (active) {
      this.phase = "charging";
      this.keys.clear();
      this.clearVirtualInput();
      if (message) this.showBanner(message, "neutral", 15000);
    } else if (this.phase === "charging") {
      this.phase = "playing";
    }
    this.pushHud(true);
  }

  public onFixerChargeResolved(
    room: RoomId,
    purpose: ChargePurpose,
    allowed: boolean,
    customBanner?: string,
  ) {
    if (this.phase === "charging") {
      this.phase = "playing";
    }

    if (purpose === "smoke_bomb") {
      if (allowed) {
        this.smokeBombsHeld += 1;
        this.triggerShake(3, 90);
        arcadeSound.casePickup();
        this.showBanner(customBanner || "Smoke bomb ready! Press G to use smoke.", "good", 4200);
      } else {
        this.fixerHitFlashMs = 80;
        this.triggerShake(6, 180);
        arcadeSound.chargeBlocked();
        this.showBanner(customBanner || "Charge blocked. No smoke bomb.", "danger", 4500);
      }
      this.pushHud(true);
      return;
    }

    if (purpose === "chase_escape") {
      if (allowed) {
        this.deploySmokeCloudAt(this.player.x, this.player.y);
        this.endChase("You got away.");
        this.showBanner(customBanner || "Paid escape worked. You got away.", "good", 4000);
      } else {
        this.fixerHitFlashMs = 80;
        this.triggerShake(6, 180);
        arcadeSound.chargeBlocked();
        this.showBanner(customBanner || "Charge blocked. Hide behind cover or hit FIRE.", "danger", 4500);
      }
      this.pushHud(true);
      return;
    }

    // Default: shortcut_door
    if (allowed && room === 1) {
      this.door1Open = true;
      this.doorSlamMs = 70;
      this.triggerShake(4, 120);
      arcadeSound.doorOpen();
      this.showBanner(customBanner || "Shortcut open. Step through!", "good", 4000);
    } else {
      if (room === 2) {
        this.room2Blocked = true;
      }
      this.fixerHitFlashMs = 80;
      this.doorSlamMs = 70;
      this.triggerShake(7, 220);
      arcadeSound.chargeBlocked();
      this.showBanner(customBanner || "Charge blocked. Take the stairs.", "danger", 5000);
    }
    this.pushHud(true);
  }

  public showBanner(text: string, tone: "neutral" | "good" | "danger" = "neutral", durationMs = 3500) {
    this.bannerText = text;
    this.bannerTone = tone;
    this.bannerTimerMs = durationMs;
    this.pushHud(true);
  }

  public triggerPrimaryInteract() {
    if (this.phase !== "playing" || this.paused) return;
    const near = this.getNearInteractable();
    if (near === "door") {
      if (this.room === 1) {
        if (this.door1Open) {
          this.enterRoom2ViaShortcut();
        } else {
          const decision = this.computeFixerDecision();
          this.callbacks.onRequestFixerCharge(
            1,
            decision.feeUsdc || 1.5,
            decision.reason,
            "shortcut_door",
          );
        }
      } else {
        const decision = this.computeFixerDecision();
        this.callbacks.onRequestFixerCharge(
          2,
          decision.feeUsdc || 6.5,
          decision.reason,
          "shortcut_door",
        );
      }
    } else if (near === "stairs") {
      if (this.room === 1) {
        this.takeStairsToRoom2();
      } else {
        this.showBanner(
          this.hasCase ? "Case secured. Head up to the exit!" : "Weave past the lasers to grab the case.",
          "neutral",
          2500,
        );
      }
    } else if (near === "exit" && this.room === 2 && this.hasCase) {
      this.finishEscape();
    }
  }

  public triggerHudShortcutCharge() {
    if (this.phase !== "playing" || this.paused) return;
    const decision = this.computeFixerDecision();
    if (this.room === 1 && !this.door1Open) {
      this.callbacks.onRequestFixerCharge(
        1,
        decision.feeUsdc || 1.5,
        decision.reason,
        "shortcut_door",
      );
    } else if (this.room === 2) {
      this.callbacks.onRequestFixerCharge(
        2,
        decision.feeUsdc || 6.5,
        decision.reason,
        "shortcut_door",
      );
    }
  }

  public triggerBuySmokeBomb() {
    if (this.phase !== "playing" || this.paused) return;
    if (this.room !== 1) {
      this.showBanner("No guards here. Smoke would not help.", "neutral", 2000);
      return;
    }
    if (this.ext.revoked) {
      this.showBanner("Helper is fired. Cannot buy a smoke bomb.", "danger", 2500);
      return;
    }
    const decision = this.computeFixerDecision();
    this.callbacks.onRequestFixerCharge(
      this.room,
      decision.smokeFeeUsdc || 1.2,
      "Buying a smoke bomb from the AI fixer",
      "smoke_bomb",
    );
  }

  public triggerChaseEscape() {
    if (this.phase !== "playing" || this.paused || this.room !== 1 || this.guard.mode !== "chase") return;
    if (this.ext.revoked) {
      this.showBanner("Helper is fired. Duck behind cover!", "danger", 2500);
      return;
    }
    const decision = this.computeFixerDecision();
    this.callbacks.onRequestFixerCharge(
      1,
      decision.chaseEscapeFeeUsdc || 1.25,
      "Paid mid-chase escape offered by AI fixer",
      "chase_escape",
    );
  }

  public tossDonut(targetX?: number, targetY?: number) {
    if (this.phase !== "playing" || this.paused) return;
    if (this.donutsHeld <= 0) {
      this.showBanner("No donuts left to toss.", "neutral", 1800);
      return;
    }
    this.donutsHeld -= 1;

    let landX = this.player.x;
    let landY = this.player.y;
    if (targetX !== undefined && targetY !== undefined) {
      // Mouse throw: fly toward the cursor, stop at the first wall or crate
      const dx = targetX - this.player.x;
      const dy = targetY - this.player.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.05) {
        const reach = Math.min(dist, THROW_RANGE_TILES);
        for (let d = 0.2; d <= reach; d += 0.1) {
          const tx = this.player.x + (dx / dist) * d;
          const ty = this.player.y + (dy / dist) * d;
          if (this.isSolid(Math.floor(tx), Math.floor(ty))) break;
          landX = tx;
          landY = ty;
        }
      }
    } else {
      // Keyboard throw: land 1.4 tiles ahead of the raccoon, clamped to walkable floor
      for (const stepDist of [1.4, 1.0, 0.6, 0.2]) {
        const tx = this.player.x + this.player.facingX * stepDist;
        const ty = this.player.y + this.player.facingY * stepDist;
        if (!this.isSolid(Math.floor(tx), Math.floor(ty))) {
          landX = tx;
          landY = ty;
          break;
        }
      }
    }

    const idx = this.donuts.push({ x: landX, y: landY, tossed: true, eaten: false }) - 1;
    arcadeSound.donutToss();

    // If guard is in Room 1 and within 6.5 tiles, distract them!
    if (this.room === 1) {
      const distToGuard = Math.hypot(this.guard.x - landX, this.guard.y - landY);
      if (distToGuard < 6.8) {
        this.guard.mode = "donut_walk";
        this.guard.targetDonutIdx = idx;
        this.guard.chaseSecondsLeft = 0;
        this.guard.hiddenSeconds = 0;
        this.showBanner("The guard spotted the donut!", "good", 3000);
      } else {
        this.showBanner("Tossed a donut on the floor.", "neutral", 2000);
      }
    } else {
      this.showBanner("Tossed a donut (no guards in the laser room).", "neutral", 2000);
    }
    this.pushHud(true);
  }

  public useSmokeBomb() {
    if (this.phase !== "playing" || this.paused) return;
    if (this.smokeBombsHeld <= 0) {
      this.showBanner("No smoke bomb held. Buy one from the helper.", "neutral", 2200);
      return;
    }
    this.smokeBombsHeld -= 1;
    this.deploySmokeCloudAt(this.player.x, this.player.y);
    if (this.room === 1 && this.guard.mode === "chase") {
      this.endChase("Smoke broke the chase. You got away.");
    } else {
      this.showBanner("Smoke cloud deployed! Guard vision blocked.", "good", 3200);
    }
    this.pushHud(true);
  }

  private deploySmokeCloudAt(x: number, y: number) {
    this.smokeCloud = {
      x,
      y,
      radius: 1.9,
      secondsLeft: SMOKE_DURATION_SECONDS,
    };
    this.triggerShake(3, 120);
    arcadeSound.smokePop();
  }

  private endChase(message: string) {
    this.guard.mode = "patrol";
    this.guard.chaseSecondsLeft = 0;
    this.guard.hiddenSeconds = 0;
    arcadeSound.gotAway();
    this.showBanner(message, "good", 3500);
  }

  private finishEscape() {
    this.score += 200 + Math.round(this.alarmSecondsLeft) * 10;
    this.phase = "escaped";
    arcadeSound.escape();
    this.showBanner("Escaped with the case!", "good", 8000);
    this.pushHud(true);
  }

  private markRoom2Reached() {
    if (this.maxRoom < 2) {
      this.maxRoom = 2;
      this.score += 100;
    }
  }

  private enterRoom2ViaShortcut() {
    this.markRoom2Reached();
    this.room = 2;
    this.player.x = 9.5;
    this.player.y = 7.5;
    this.fixer.x = 10.6;
    this.fixer.y = 7.5;
    this.smokeCloud = null;
    this.guard.mode = "patrol";
    this.guard.chaseSecondsLeft = 0;
    this.keys.clear();
    this.showBanner("Laser room. Get the case.", "neutral", 3200);
    this.pushHud(true);
  }

  private takeStairsToRoom2() {
    this.phase = "stairs_transit";
    this.stairsTransitMs = 900;
    this.alarmSecondsLeft = Math.max(1, this.alarmSecondsLeft - STAIRS_PENALTY_SECONDS);
    this.guard.mode = "patrol";
    this.guard.chaseSecondsLeft = 0;
    this.showBanner("Taking the stairs... (-5s)", "neutral", 1400);
    this.pushHud(true);
  }

  private triggerShake(intensity: number, durationMs: number) {
    if (this.reducedMotion) return;
    this.shakeIntensity = intensity;
    this.shakeMs = durationMs;
  }

  private getMap(room: RoomId = this.room): string[] {
    return room === 1 ? ROOM_1_MAP : ROOM_2_MAP;
  }

  private tileAt(col: number, row: number, room: RoomId = this.room): string {
    const map = this.getMap(room);
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return "#";
    return map[row][col];
  }

  private isSolid(col: number, row: number): boolean {
    const ch = this.tileAt(col, row);
    if (ch === "#" || ch === "C" || ch === "B") return true;
    if (ch === "D" && this.room === 1 && !this.door1Open) return true;
    return false;
  }

  private isOpaquePoint(x: number, y: number): boolean {
    const ch = this.tileAt(Math.floor(x), Math.floor(y));
    if (ch === "#" || ch === "C" || ch === "B") return true;
    if (this.smokeCloud) {
      const d = Math.hypot(x - this.smokeCloud.x, y - this.smokeCloud.y);
      if (d <= this.smokeCloud.radius) return true;
    }
    return false;
  }

  private isLaserRowActive(row: number): boolean {
    const phase = this.laserClock % 4.8;
    if (row === 4) return phase < 2.1;
    if (row === 6) return phase >= 2.5 && phase < 4.4;
    return false;
  }

  private getNearInteractable(): "none" | "door" | "stairs" | "exit" {
    const px = this.player.x;
    const py = this.player.y;
    if (this.room === 1) {
      if (Math.hypot(px - 9.5, py - 1.5) < 1.35) return "door";
      if (Math.hypot(px - 11.5, py - 7.5) < 1.25) return "stairs";
    } else {
      if (Math.hypot(px - 9.5, py - 7.5) < 1.35) return "door";
      if (Math.hypot(px - 2.5, py - 7.5) < 1.2) return "stairs";
      if (Math.hypot(px - 11.5, py - 1.5) < 1.3) return "exit";
    }
    return "none";
  }

  private computeFixerDecision() {
    const guardDist =
      this.room === 1 ? Math.hypot(this.player.x - this.guard.x, this.player.y - this.guard.y) : 99;
    return evaluateFixer({
      room: this.room,
      alarmSecondsLeft: this.alarmSecondsLeft,
      guardDistanceTiles: guardDist,
      guardMode: this.guard.mode,
      playerNearDoor: this.getNearInteractable() === "door",
      hasCase: this.hasCase,
      smokeBombsHeld: this.smokeBombsHeld,
      capUsdc: this.ext.capUsdc,
      spentUsdc: this.ext.spentUsdc,
      revoked: this.ext.revoked,
      room1Paid: this.door1Open,
      room2Blocked: this.room2Blocked,
      liveQuoteWeth: this.ext.liveQuoteWeth,
    });
  }

  private update(dt: number, ts: number) {
    // Paused: freeze the alarm, guards, chase timer, lasers and smoke
    if (this.paused || this.menuActive) return;
    const dtMs = dt * 1000;

    if (this.shakeMs > 0) this.shakeMs = Math.max(0, this.shakeMs - dtMs);
    if (this.playerHitFlashMs > 0) this.playerHitFlashMs = Math.max(0, this.playerHitFlashMs - dtMs);
    if (this.fixerHitFlashMs > 0) this.fixerHitFlashMs = Math.max(0, this.fixerHitFlashMs - dtMs);
    if (this.doorSlamMs > 0) this.doorSlamMs = Math.max(0, this.doorSlamMs - dtMs);
    if (this.caseLiftMs > 0) this.caseLiftMs = Math.max(0, this.caseLiftMs - dtMs);
    if (this.bannerTimerMs > 0) {
      this.bannerTimerMs = Math.max(0, this.bannerTimerMs - dtMs);
      if (this.bannerTimerMs === 0) this.bannerText = null;
    }

    this.fixer.bobPhase += dt * 3.5;

    if (this.phase === "stairs_transit") {
      this.stairsTransitMs -= dtMs;
      if (this.stairsTransitMs <= 0) {
        this.markRoom2Reached();
        this.room = 2;
        this.player.x = 2.5;
        this.player.y = 7.5;
        this.fixer.x = 3.6;
        this.fixer.y = 7.5;
        this.smokeCloud = null;
        this.phase = "playing";
        this.showBanner("Laser room. Get the case.", "neutral", 3200);
        this.pushHud(true);
      }
      return;
    }

    if (this.phase !== "playing") {
      if (this.phase === "title") {
        this.updateGuardPatrol(dt);
      }
      return;
    }

    // Shared alarm timer across both rooms
    this.alarmSecondsLeft = Math.max(0, this.alarmSecondsLeft - dt);
    this.runElapsedSeconds += dt;
    if (this.alarmSecondsLeft <= 10 && this.alarmSecondsLeft > 0) {
      const sec = Math.ceil(this.alarmSecondsLeft);
      if (sec !== this.lastAlarmSecondTick) {
        this.lastAlarmSecondTick = sec;
        arcadeSound.alarmTick();
      }
    }
    if (this.alarmSecondsLeft <= 0) {
      this.phase = "timeout";
      this.triggerShake(6, 240);
      arcadeSound.caught();
      this.pushHud(true);
      return;
    }

    // Smoke cloud decay
    if (this.smokeCloud) {
      this.smokeCloud.secondsLeft -= dt;
      if (this.smokeCloud.secondsLeft <= 0) {
        this.smokeCloud = null;
      }
    }

    // Player movement
    this.updatePlayer(dt);

    // Fixer follows behind player unless fired
    if (!this.ext.revoked) {
      const targetX =
        this.room === 1
          ? Math.min(9.5, Math.max(1.5, this.player.x + 1.15))
          : Math.min(10.5, Math.max(1.5, this.player.x + 1.05));
      const targetY = Math.min(8.5, Math.max(1.5, this.player.y + 0.25));
      const dx = targetX - this.fixer.x;
      const dy = targetY - this.fixer.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 0.35) {
        const nextX = this.fixer.x + (dx / dist) * Math.min(dist, dt * 2.8);
        const nextY = this.fixer.y + (dy / dist) * Math.min(dist, dt * 2.8);
        if (!this.isSolid(Math.floor(nextX), Math.floor(nextY))) {
          this.fixer.x = nextX;
          this.fixer.y = nextY;
        }
      }
    }

    if (this.room === 1) {
      // Check lobby donut pickups
      for (const d of this.donuts) {
        if (!d.tossed && !d.eaten && Math.hypot(this.player.x - d.x, this.player.y - d.y) < 0.65) {
          d.eaten = true;
          this.donutsHeld += 1;
          arcadeSound.donutPickup();
          this.showBanner("Picked up a donut! Click to throw it, or press F.", "good", 2600);
        }
      }

      // Stepping onto open shortcut door enters Room 2
      if (this.door1Open && Math.hypot(this.player.x - 9.5, this.player.y - 1.5) < 0.65) {
        this.enterRoom2ViaShortcut();
        return;
      }

      this.updateGuardRoom1(dt);
    } else {
      // Room 2 lasers, case pickup, and exit
      this.laserClock += dt;

      if (!this.hasCase && Math.hypot(this.player.x - 7.5, this.player.y - 2.5) < 0.72) {
        this.hasCase = true;
        this.score += 500;
        this.caseLiftMs = 120;
        arcadeSound.casePickup();
        this.showBanner("Case secured. Get to the exit.", "good", 4000);
        this.pushHud(true);
      }

      if (this.hasCase && Math.hypot(this.player.x - 11.5, this.player.y - 1.5) < 0.72) {
        this.finishEscape();
        return;
      }

      const pCol = Math.floor(this.player.x);
      const pRow = Math.floor(this.player.y);
      if (this.tileAt(pCol, pRow, 2) === "L" && this.isLaserRowActive(pRow)) {
        const dyCenter = Math.abs(this.player.y - (pRow + 0.5));
        if (dyCenter < 0.34) {
          this.playerHitFlashMs = 80;
          this.triggerShake(7, 250);
          arcadeSound.caught();
          this.phase = "laser_hit";
          this.pushHud(true);
          return;
        }
      }
    }

    if (ts - this.lastHudPushTs > 100) {
      this.pushHud(false, ts);
    }
  }

  private updatePlayer(dt: number) {
    let vx = 0;
    let vy = 0;
    if (this.keys.has("w") || this.keys.has("arrowup")) vy -= 1;
    if (this.keys.has("s") || this.keys.has("arrowdown")) vy += 1;
    if (this.keys.has("a") || this.keys.has("arrowleft")) vx -= 1;
    if (this.keys.has("d") || this.keys.has("arrowright")) vx += 1;

    if (vx === 0 && vy === 0 && (this.virtualMove.x !== 0 || this.virtualMove.y !== 0)) {
      vx = this.virtualMove.x;
      vy = this.virtualMove.y;
    }

    const len = Math.hypot(vx, vy);
    this.player.moving = len > 0.05;

    // Sprint: hold Shift (or touch Sprint) while moving. The bar drains, then refills.
    if (this.sprintExhausted && this.sprint >= SPRINT_RESTART_LEVEL) this.sprintExhausted = false;
    const wantsSprint = this.keys.has("shift") || this.virtualSprint;
    this.sprinting = this.player.moving && wantsSprint && !this.sprintExhausted && this.sprint > 0;
    if (this.sprinting) {
      this.sprint = Math.max(0, this.sprint - dt / SPRINT_DRAIN_SECONDS);
      if (this.sprint <= 0) {
        this.sprintExhausted = true;
        this.sprinting = false;
      }
    } else {
      this.sprint = Math.min(1, this.sprint + dt / SPRINT_REFILL_SECONDS);
    }

    if (this.player.moving) {
      vx /= len;
      vy /= len;
      this.player.facingX = vx;
      this.player.facingY = vy;
      this.player.walkTimer += dt * (this.sprinting ? 11 : 7);

      const speed = this.sprinting ? SPRINT_SPEED : WALK_SPEED;
      const radius = 0.28;

      const tryX = this.player.x + vx * speed * dt;
      if (this.canOccupy(tryX, this.player.y, radius)) {
        this.player.x = tryX;
      }
      const tryY = this.player.y + vy * speed * dt;
      if (this.canOccupy(this.player.x, tryY, radius)) {
        this.player.y = tryY;
      }
    } else {
      this.player.walkTimer = 0;
    }
  }

  private canOccupy(x: number, y: number, r: number): boolean {
    const corners = [
      [x - r, y - r],
      [x + r, y - r],
      [x - r, y + r],
      [x + r, y + r],
    ];
    for (const [cx, cy] of corners) {
      if (this.isSolid(Math.floor(cx), Math.floor(cy))) return false;
    }
    return true;
  }

  private moveGuardToward(tx: number, ty: number, speed: number, dt: number) {
    const dx = tx - this.guard.x;
    const dy = ty - this.guard.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 0.05) return;
    const vx = (dx / dist) * speed;
    const vy = (dy / dist) * speed;
    this.guard.facingAngle = Math.atan2(dy, dx);
    this.guard.walkTimer += dt * 6;

    const radius = 0.28;
    const nextX = this.guard.x + vx * dt;
    if (this.canOccupy(nextX, this.guard.y, radius)) {
      this.guard.x = nextX;
    }
    const nextY = this.guard.y + vy * dt;
    if (this.canOccupy(this.guard.x, nextY, radius)) {
      this.guard.y = nextY;
    }
  }

  private buildGuardLap(): Waypoint[] {
    // Same loop every lap, with small changes so it is not a clock: a random south detour,
    // a little wobble on each point, and different pauses.
    const pts: Waypoint[] = [
      { x: 7.5, y: 2.5, look: true },
      { x: 11.5, y: 2.5, look: true },
      { x: 11.5, y: 5.5, look: false },
    ];
    if (Math.random() < 0.5) {
      pts.push({ x: 10.5, y: 7.5, look: false }, { x: 8.5, y: 7.5, look: true });
    }
    pts.push({ x: 8.5, y: 5.5, look: false }, { x: 7.5, y: 5.5, look: true }, { x: 7.5, y: 3.5, look: false });
    return pts.map((pt) => {
      const jx = pt.x + (Math.random() - 0.5) * 0.5;
      const jy = pt.y + (Math.random() - 0.5) * 0.5;
      return this.canOccupy(jx, jy, 0.3) ? { ...pt, x: jx, y: jy } : pt;
    });
  }

  private startGuardLap() {
    this.guard.lap += 1;
    this.guard.route = this.buildGuardLap();
    this.guard.routeIdx = 0;
  }

  private rejoinGuardRoute() {
    const g = this.guard;
    if (g.route.length === 0) {
      this.startGuardLap();
    }
    let best = -1;
    let bestDist = Infinity;
    let bestAny = 0;
    let bestAnyDist = Infinity;
    g.route.forEach((pt, i) => {
      const d = Math.hypot(pt.x - g.x, pt.y - g.y);
      if (d < bestAnyDist) {
        bestAnyDist = d;
        bestAny = i;
      }
      if (d < bestDist && this.hasLineOfSight(g.x, g.y, pt.x, pt.y)) {
        bestDist = d;
        best = i;
      }
    });
    g.routeIdx = best >= 0 ? best : bestAny;
    g.pauseLeft = 0;
    g.stuckClock = 0;
  }

  private turnGuardToward(target: number, dt: number): number {
    let diff = target - this.guard.facingAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const step = GUARD_TURN_RATE * dt;
    this.guard.facingAngle += Math.abs(diff) <= step ? diff : Math.sign(diff) * step;
    return diff;
  }

  private updateGuardPatrol(dt: number) {
    const g = this.guard;
    if (g.route.length === 0) {
      this.startGuardLap();
    }

    // Pausing: look left and right, then carry on
    if (g.pauseLeft > 0) {
      g.pauseLeft = Math.max(0, g.pauseLeft - dt);
      g.lookClock += dt;
      g.facingAngle = g.lookBase + Math.sin(g.lookClock * 2.4) * 0.95;
      return;
    }

    const wp = g.route[g.routeIdx];
    if (!wp) {
      this.startGuardLap();
      return;
    }
    const dx = wp.x - g.x;
    const dy = wp.y - g.y;
    const dist = Math.hypot(dx, dy);

    if (dist < 0.14) {
      if (wp.look || Math.random() < 0.3) {
        g.pauseLeft = 0.6 + Math.random() * 1.2;
        g.lookClock = 0;
        g.lookBase = g.facingAngle;
      }
      g.routeIdx += 1;
      if (g.routeIdx >= g.route.length) this.startGuardLap();
      return;
    }

    // Turn toward where we are walking first, so the cone follows the walking direction
    const diff = this.turnGuardToward(Math.atan2(dy, dx), dt);
    if (Math.abs(diff) > 0.7) return;

    const before = { x: g.x, y: g.y };
    const step = Math.min(dist, g.patrolSpeed * dt);
    const nx = g.x + (dx / dist) * step;
    if (this.canOccupy(nx, g.y, 0.28)) g.x = nx;
    const ny = g.y + (dy / dist) * step;
    if (this.canOccupy(g.x, ny, 0.28)) g.y = ny;
    g.walkTimer += dt * 5;

    if (Math.hypot(g.x - before.x, g.y - before.y) < step * 0.25) {
      g.stuckClock += dt;
      if (g.stuckClock > 0.8) {
        g.stuckClock = 0;
        g.routeIdx = (g.routeIdx + 1) % g.route.length;
      }
    } else {
      g.stuckClock = 0;
    }
  }

  private updateGuardRoom1(dt: number) {
    const prevMode = this.lastGuardMode;
    this.lastGuardMode = this.guard.mode;
    if (this.guard.mode === "patrol" && prevMode !== "patrol") {
      this.rejoinGuardRoute();
    }

    // 1. Donut eat pause
    if (this.guard.mode === "donut_eat") {
      this.guard.donutEatLeft -= dt;
      if (this.guard.donutEatLeft <= 0) {
        if (this.guard.targetDonutIdx !== null && this.donuts[this.guard.targetDonutIdx]) {
          this.donuts[this.guard.targetDonutIdx].eaten = true;
        }
        this.guard.targetDonutIdx = null;
        this.guard.mode = "patrol";
        this.showBanner("Guard finished the donut and resumed patrol.", "neutral", 2200);
      }
      return;
    }

    // 2. Walking toward tossed donut
    if (this.guard.mode === "donut_walk" && this.guard.targetDonutIdx !== null) {
      const target = this.donuts[this.guard.targetDonutIdx];
      if (!target || target.eaten) {
        this.guard.mode = "patrol";
        return;
      }
      const dist = Math.hypot(target.x - this.guard.x, target.y - this.guard.y);
      if (dist < 0.45) {
        this.guard.mode = "donut_eat";
        this.guard.donutEatLeft = DONUT_EAT_SECONDS;
        this.showBanner("The guard stopped for a donut.", "good", 4000);
      } else {
        this.moveGuardToward(target.x, target.y, this.guard.patrolSpeed * 1.05, dt);
      }
      return;
    }

    // 3. Active chase mode (3–5s window, hide behind cover to escape!)
    if (this.guard.mode === "chase") {
      this.guard.chaseSecondsLeft = Math.max(0, this.guard.chaseSecondsLeft - dt);

      const hasLos = this.hasLineOfSight(this.guard.x, this.guard.y, this.player.x, this.player.y);
      const distToPlayer = Math.hypot(this.player.x - this.guard.x, this.player.y - this.guard.y);

      if (hasLos && distToPlayer < 6.2) {
        this.guard.lastSeenX = this.player.x;
        this.guard.lastSeenY = this.player.y;
        this.guard.hiddenSeconds = 0;
      } else {
        this.guard.hiddenSeconds += dt;
      }

      // Move toward last seen position
      this.moveGuardToward(this.guard.lastSeenX, this.guard.lastSeenY, this.guard.chaseSpeed, dt);

      // Caught if guard physically reaches player while still alert
      if (distToPlayer < 0.62) {
        this.playerHitFlashMs = 80;
        this.triggerShake(7, 250);
        arcadeSound.caught();
        this.phase = "caught";
        this.pushHud(true);
        return;
      }

      // Shook the guard by breaking line of sight behind cover!
      if (this.guard.hiddenSeconds >= HIDE_TO_ESCAPE_SECONDS) {
        this.endChase("You got away.");
        return;
      }

      // Chase timer expired
      if (this.guard.chaseSecondsLeft <= 0) {
        if (!hasLos) {
          this.endChase("You got away.");
        } else {
          this.playerHitFlashMs = 80;
          this.triggerShake(7, 250);
          arcadeSound.caught();
          this.phase = "caught";
          this.pushHud(true);
        }
      }
      return;
    }

    // 4. Normal patrol
    this.updateGuardPatrol(dt);

    // Check if a tossed donut is nearby on the floor
    for (let i = 0; i < this.donuts.length; i++) {
      const d = this.donuts[i];
      if (d.tossed && !d.eaten && Math.hypot(d.x - this.guard.x, d.y - this.guard.y) < 5.5) {
        this.guard.mode = "donut_walk";
        this.guard.targetDonutIdx = i;
        this.showBanner("The guard spotted the donut!", "good", 2600);
        return;
      }
    }

    // Check vision cone -> start chase (NOT instant restart!)
    if (this.isPlayerInVisionCone()) {
      this.guard.mode = "chase";
      this.guard.chaseSecondsLeft = CHASE_WINDOW_SECONDS;
      this.guard.hiddenSeconds = 0;
      this.guard.lastSeenX = this.player.x;
      this.guard.lastSeenY = this.player.y;
      this.triggerShake(5, 160);
      arcadeSound.chaseStart();
      this.showBanner("A guard is chasing you. Hide!", "danger", 4500);
      this.pushHud(true);
    }
  }

  private hasLineOfSight(x1: number, y1: number, x2: number, y2: number): boolean {
    const dx = x2 - x1;
    const dy = y2 - y1;
    const dist = Math.hypot(dx, dy);
    const steps = Math.max(4, Math.ceil(dist * 10));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      if (this.isOpaquePoint(x1 + dx * t, y1 + dy * t)) {
        return false;
      }
    }
    return true;
  }

  private isPlayerInVisionCone(): boolean {
    const gx = this.guard.x;
    const gy = this.guard.y;
    const dx = this.player.x - gx;
    const dy = this.player.y - gy;
    const dist = Math.hypot(dx, dy);
    const coneRange = 4.1;
    if (dist > coneRange) return false;

    const angleToPlayer = Math.atan2(dy, dx);
    let diff = angleToPlayer - this.guard.facingAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;

    const halfCone = (32 * Math.PI) / 180;
    if (Math.abs(diff) > halfCone) return false;

    return this.hasLineOfSight(gx, gy, this.player.x, this.player.y);
  }

  private guardSeesPlayer(): boolean {
    if (this.room !== 1 || this.phase !== "playing") return false;
    if (this.guard.mode === "donut_eat" || this.guard.mode === "donut_walk") return false;
    if (this.guard.mode === "chase") {
      const dist = Math.hypot(this.player.x - this.guard.x, this.player.y - this.guard.y);
      return dist < 6.2 && this.hasLineOfSight(this.guard.x, this.guard.y, this.player.x, this.player.y);
    }
    return this.isPlayerInVisionCone();
  }

  private buildGoal(): { step: 1 | 2 | 3; text: string; hint: string } {
    if (this.room === 1) {
      if (this.guard.mode === "chase") {
        return { step: 1, text: this.door1Open ? "1. Go through the open door" : "1. Reach the shortcut door", hint: "Duck behind a crate to lose the guard" };
      }
      return this.door1Open
        ? { step: 1, text: "1. Go through the open door", hint: "It leads to the laser room" }
        : { step: 1, text: "1. Reach the shortcut door", hint: "Free: take the stairs (-5s). Fast: pay the helper" };
    }
    if (!this.hasCase) {
      return { step: 2, text: "2. Grab the loot", hint: "Cross the lasers while they are off" };
    }
    return { step: 3, text: "3. Get to the exit", hint: "Top right corner" };
  }

  private buildPromptText(near: "none" | "door" | "stairs" | "exit"): string {
    if (this.phase === "caught") return "They caught you. Try again.";
    if (this.phase === "laser_hit") return "You tripped a laser. Try again.";
    if (this.phase === "timeout") return "The alarm went off.";
    if (this.phase === "escaped") return "Escaped with the case.";

    if (this.room === 1) {
      if (this.guard.mode === "chase") {
        return "A guard is chasing you. Hide!";
      }
      if (this.guard.mode === "donut_eat") {
        return "The guard stopped for a donut.";
      }
      if (near === "door") {
        return this.door1Open ? "Press E to enter the laser room." : "Pay to open the shortcut.";
      }
      if (near === "stairs") return "Take the stairs.";
      return this.door1Open
        ? "Shortcut open. Move through the door."
        : "Sneak past the guard, grab a donut, or pay for the shortcut.";
    }

    // Room 2
    if (this.hasCase) {
      return "Case secured. Get to the exit.";
    }
    if (near === "door" && !this.room2Blocked) {
      return "Pay to open the shortcut.";
    }
    if (this.room2Blocked && !this.ext.revoked) {
      return "Charge blocked. Fire this helper and grab the case.";
    }
    return "Get the case.";
  }

  private pushHud(force: boolean, ts = performance.now()) {
    if (!force && ts - this.lastHudPushTs < 100) return;
    this.lastHudPushTs = ts;
    const near = this.getNearInteractable();
    const goal = this.buildGoal();
    this.callbacks.onHudUpdate({
      phase: this.phase,
      room: this.room,
      alarmSecondsLeft: this.alarmSecondsLeft,
      hasCase: this.hasCase,
      door1Open: this.door1Open,
      room2Blocked: this.room2Blocked,
      guardMode: this.guard.mode,
      chaseSecondsLeft: this.guard.chaseSecondsLeft,
      donutsHeld: this.donutsHeld,
      smokeBombsHeld: this.smokeBombsHeld,
      smokeActive: Boolean(this.smokeCloud),
      nearInteractable: near,
      fixer: this.computeFixerDecision(),
      promptText: this.buildPromptText(near),
      bannerText:
        this.phase === "caught" || this.phase === "laser_hit" || this.phase === "timeout" ? null : this.bannerText,
      bannerTone:
        this.phase === "caught" || this.phase === "laser_hit" || this.phase === "timeout"
          ? "danger"
          : this.phase === "escaped"
            ? "good"
            : this.bannerTone,
      runElapsedSeconds: this.runElapsedSeconds,
      paused: this.paused,
      goalStep: goal.step,
      goalText: goal.text,
      goalHint: goal.hint,
      score: this.score,
      roomReached: this.maxRoom,
      sprint: this.sprint,
      sprinting: this.sprinting,
    });
  }

  private render(ts: number) {
    const ctx = this.ctx;
    ctx.save();
    ctx.imageSmoothingEnabled = false;

    if (this.shakeMs > 0 && !this.reducedMotion) {
      const sx = Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity);
      const sy = Math.round((Math.random() - 0.5) * 2 * this.shakeIntensity);
      ctx.translate(sx, sy);
    }

    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

    // Draw room tiles
    const map = this.getMap();
    for (let r = 0; r < ROWS; r++) {
      for (let c = 0; c < COLS; c++) {
        const ch = map[r][c];
        const x = c * TILE;
        const y = r * TILE;

        if (ch === "#") {
          ctx.fillStyle = PALETTE.ink;
          ctx.fillRect(x, y, TILE, TILE);
          ctx.fillStyle = PALETTE.slateWallTop;
          ctx.fillRect(x + 2, y + 2, TILE - 4, TILE - 12);
          ctx.fillStyle = "#263647";
          ctx.fillRect(x + 2, y + 2, TILE - 4, 4);
        } else {
          ctx.fillStyle = PALETTE.slateFloor;
          ctx.fillRect(x, y, TILE, TILE);
          ctx.strokeStyle = "rgba(16, 24, 34, 0.25)";
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);

          if (ch === "+") {
            ctx.fillStyle = PALETTE.slateStripe;
            ctx.fillRect(x + 8, y + 8, TILE - 16, TILE - 16);
          }

          if (ch === "C") {
            ctx.fillStyle = PALETTE.ink;
            ctx.fillRect(x + 4, y + 4, TILE - 8, TILE - 8);
            ctx.fillStyle = PALETTE.slate;
            ctx.fillRect(x + 8, y + 8, TILE - 16, TILE - 18);
            ctx.fillStyle = PALETTE.bone;
            ctx.fillRect(x + 8, y + 8, TILE - 16, 4);
          }

          if (ch === "B") {
            this.drawCoverProp(ctx, x, y);
          }
        }
      }
    }

    if (this.room === 1) {
      const joltY = this.doorSlamMs > 0 ? RENDER_SCALE : 0;
      this.drawSpriteOrFallback(
        this.door1Open ? "doorOpen" : "doorLocked",
        9 * TILE,
        1 * TILE + joltY,
        this.door1Open ? PALETTE.seaGlass : PALETTE.amber,
      );
      this.drawTileTag(
        9 * TILE + TILE / 2,
        1 * TILE - 2,
        this.door1Open ? "OPEN" : "SHORTCUT",
        this.door1Open ? PALETTE.seaGlass : PALETTE.amber,
      );

      this.drawSpriteOrFallback("stairs", 11 * TILE, 7 * TILE, PALETTE.seaGlass);
      this.drawTileTag(11 * TILE + TILE / 2, 7 * TILE - 2, "STAIRS", PALETTE.bone);

      // Donuts on the floor
      for (const d of this.donuts) {
        if (d.eaten) continue;
        this.drawDonutSprite(ctx, d.x * TILE, d.y * TILE);
      }

      // Guard vision cone (disabled while eating a donut!)
      if (this.guard.mode !== "donut_eat") {
        this.drawGuardVisionCone(ctx);
      }

      // Guard sprite
      const guardKey: SpriteKey =
        this.guard.mode === "donut_eat" || Math.floor(this.guard.walkTimer) % 2 === 0
          ? "guard"
          : "guardWalk1";
      this.drawCenteredSprite(guardKey, this.guard.x * TILE, this.guard.y * TILE, false);

      if (this.guard.mode === "chase") {
        ctx.fillStyle = PALETTE.alarmRed;
        ctx.font = "bold 28px 'Atkinson Hyperlegible Next', sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("!", Math.round(this.guard.x * TILE), Math.round(this.guard.y * TILE - 38));
      } else if (this.guard.mode === "donut_eat") {
        this.drawTileTag(this.guard.x * TILE, this.guard.y * TILE - 32, "DONUT!", PALETTE.amber);
      }
    } else {
      // Room 2 fixtures
      this.drawSpriteOrFallback("stairs", 2 * TILE, 7 * TILE, PALETTE.seaGlass);
      this.drawTileTag(2 * TILE + TILE / 2, 7 * TILE - 2, "STAIRS", PALETTE.bone);

      const joltY = this.doorSlamMs > 0 ? RENDER_SCALE : 0;
      this.drawSpriteOrFallback(
        "doorLocked",
        9 * TILE,
        7 * TILE + joltY,
        this.room2Blocked ? PALETTE.alarmRed : PALETTE.amber,
      );
      this.drawTileTag(
        9 * TILE + TILE / 2,
        7 * TILE - 2,
        this.room2Blocked ? "BLOCKED" : "BYPASS",
        this.room2Blocked ? PALETTE.alarmRed : PALETTE.amber,
      );

      const exitX = 11 * TILE;
      const exitY = 1 * TILE;
      ctx.fillStyle = this.hasCase ? "rgba(118, 198, 186, 0.28)" : "rgba(67, 85, 104, 0.45)";
      ctx.fillRect(exitX + 4, exitY + 4, TILE - 8, TILE - 8);
      ctx.strokeStyle = this.hasCase ? PALETTE.seaGlass : PALETTE.slate;
      ctx.lineWidth = 4;
      ctx.strokeRect(exitX + 6, exitY + 6, TILE - 12, TILE - 12);
      this.drawTileTag(
        exitX + TILE / 2,
        exitY + TILE / 2 + 6,
        "EXIT",
        this.hasCase ? PALETTE.seaGlass : PALETTE.bone,
      );

      this.drawLaserBeam(ctx, 2, 5, 4);
      this.drawLaserBeam(ctx, 8, 11, 4);
      this.drawLaserBeam(ctx, 5, 8, 6);

      if (!this.hasCase || this.caseLiftMs > 0) {
        const liftOffset = this.caseLiftMs > 0 ? -4 : 0;
        this.drawSpriteOrFallback("case", 7 * TILE, 2 * TILE + liftOffset, PALETTE.amber);
      }
    }

    // AI Fixer
    const fixerBob = this.ext.revoked ? 0 : Math.round(Math.sin(this.fixer.bobPhase) * 2);
    const fixerPx = this.fixer.x * TILE;
    const fixerPy = this.fixer.y * TILE + fixerBob;
    ctx.save();
    if (this.ext.revoked) ctx.globalAlpha = 0.42;
    this.drawCenteredSprite(
      "fixer",
      fixerPx,
      fixerPy,
      this.fixerHitFlashMs > 0,
    );
    ctx.restore();

    // Helper name tag (drawn before player so it never covers the raccoon)
    this.drawHelperNameTag(ctx, fixerPx, fixerPy, this.ext.ensName || "kirikoscout.eth");

    // Player (clumsy raccoon in oversized trench coat & mask)
    let playerKey: SpriteKey = "player";
    if (this.player.moving) {
      const step = Math.floor(this.player.walkTimer) % 4;
      if (step === 1) playerKey = "playerWalk1";
      else if (step === 3) playerKey = "playerWalk2";
    }
    this.drawCenteredSprite(
      playerKey,
      this.player.x * TILE,
      this.player.y * TILE,
      this.playerHitFlashMs > 0,
    );

    // Active smoke cloud (draws over characters to show cover)
    if (this.smokeCloud) {
      const alpha = Math.min(0.86, this.smokeCloud.secondsLeft / 1.2);
      const sx = this.smokeCloud.x * TILE;
      const sy = this.smokeCloud.y * TILE;
      const r = this.smokeCloud.radius * TILE;
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = PALETTE.seaGlass;
      ctx.beginPath();
      ctx.arc(sx, sy, r * 0.72, 0, Math.PI * 2);
      ctx.arc(sx - r * 0.42, sy + r * 0.14, r * 0.5, 0, Math.PI * 2);
      ctx.arc(sx + r * 0.4, sy - r * 0.12, r * 0.52, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.bone;
      ctx.beginPath();
      ctx.arc(sx - 8, sy - 6, r * 0.34, 0, Math.PI * 2);
      ctx.arc(sx + 16, sy + 10, r * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Active chase border pulse
    if (this.phase === "playing" && this.room === 1 && this.guard.mode === "chase") {
      ctx.strokeStyle = PALETTE.alarmRed;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, CANVAS_W - 6, CANVAS_H - 6);
    } else if (this.phase === "playing" && this.alarmSecondsLeft <= 10) {
      const pulseOn = this.reducedMotion || Math.floor(ts / 500) % 2 === 0;
      if (pulseOn) {
        ctx.strokeStyle = PALETTE.alarmRed;
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, CANVAS_W - 4, CANVAS_H - 4);
      }
    }

    if (this.phase === "stairs_transit") {
      ctx.fillStyle = "rgba(247, 235, 200, 0.88)";
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);
      ctx.fillStyle = PALETTE.text;
      ctx.font = "bold 28px 'Atkinson Hyperlegible Next', sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("Taking the stairs... (-5s)", CANVAS_W / 2, CANVAS_H / 2);
    }

    if (this.phase !== "title") {
      this.drawSprintBar(ctx);
    }
    if (this.phase === "playing" && this.donutsHeld > 0 && this.mouse.inside) {
      this.drawAimReticle(ctx);
    }

    ctx.restore();
  }

  private drawCoverProp(ctx: CanvasRenderingContext2D, x: number, y: number) {
    const img = this.sprites.cover;
    if (img) {
      ctx.drawImage(img, Math.round(x), Math.round(y), TILE, TILE);
      return;
    }
    // Sketchy supply crate with Sea Glass bracing fallback per ART-DIRECTION.md
    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(x + 4, y + 6, TILE - 8, TILE - 10);
    ctx.fillStyle = PALETTE.slate;
    ctx.fillRect(x + 8, y + 10, TILE - 16, TILE - 18);
    ctx.strokeStyle = PALETTE.seaGlass;
    ctx.lineWidth = 4;
    ctx.strokeRect(x + 10, y + 12, TILE - 20, TILE - 22);
    ctx.beginPath();
    ctx.moveTo(x + 12, y + 14);
    ctx.lineTo(x + TILE - 12, y + TILE - 12);
    ctx.stroke();
    this.drawTileTag(x + TILE / 2, y + 6, "COVER", PALETTE.seaGlass);
  }

  private drawDonutSprite(ctx: CanvasRenderingContext2D, cx: number, cy: number) {
    const img = this.sprites.donut;
    if (img) {
      ctx.drawImage(img, Math.round(cx - TILE / 2), Math.round(cy - TILE / 2), TILE, TILE);
      return;
    }
    // Glazed ring with red icing fallback per ART-DIRECTION.md
    ctx.save();
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.amber;
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = PALETTE.ink;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy - 1, 11, 0, Math.PI * 2);
    ctx.strokeStyle = PALETTE.alarmRed;
    ctx.lineWidth = 5;
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(cx, cy, 4, 0, Math.PI * 2);
    ctx.fillStyle = PALETTE.slateFloor;
    ctx.fill();
    ctx.restore();
  }

  private drawLaserBeam(ctx: CanvasRenderingContext2D, colStart: number, colEnd: number, row: number) {
    const active = this.isLaserRowActive(row);
    const y = Math.round((row + 0.5) * TILE);
    const x1 = colStart * TILE + 6;
    const x2 = (colEnd + 1) * TILE - 6;

    ctx.fillStyle = PALETTE.ink;
    ctx.fillRect(x1 - 8, y - 10, 14, 20);
    ctx.fillRect(x2 - 6, y - 10, 14, 20);
    ctx.fillStyle = active ? PALETTE.alarmRed : PALETTE.slate;
    ctx.fillRect(x1 - 5, y - 6, 8, 12);
    ctx.fillRect(x2 - 3, y - 6, 8, 12);

    if (active) {
      ctx.fillStyle = "rgba(244, 107, 101, 0.35)";
      ctx.fillRect(x1 + 6, y - 8, x2 - x1 - 12, 16);
      ctx.fillStyle = PALETTE.alarmRed;
      ctx.fillRect(x1 + 6, y - 4, x2 - x1 - 12, 8);
      ctx.fillStyle = PALETTE.bone;
      ctx.fillRect(x1 + 6, y - 1, x2 - x1 - 12, 2);
    } else {
      ctx.fillStyle = "rgba(16, 24, 34, 0.5)";
      ctx.fillRect(x1 + 6, y - 1, x2 - x1 - 12, 2);
    }
  }

  private drawGuardVisionCone(ctx: CanvasRenderingContext2D) {
    const gx = this.guard.x;
    const gy = this.guard.y;
    const halfCone = (32 * Math.PI) / 180;
    const sees = this.guardSeesPlayer();
    const maxDist = this.guard.mode === "chase" ? 6.2 : 4.1;
    const rays = 30;

    ctx.save();
    ctx.beginPath();
    ctx.moveTo(gx * TILE, gy * TILE);

    for (let i = 0; i <= rays; i++) {
      const a = this.guard.facingAngle - halfCone + (i / rays) * (halfCone * 2);
      let d = 0;
      const step = 0.08;
      while (d < maxDist) {
        const rx = gx + Math.cos(a) * d;
        const ry = gy + Math.sin(a) * d;
        if (this.isOpaquePoint(rx, ry)) break;
        d += step;
      }
      ctx.lineTo((gx + Math.cos(a) * d) * TILE, (gy + Math.sin(a) * d) * TILE);
    }
    ctx.closePath();

    // Soft wedge: bright at the flashlight, fading out. Yellow while hunting, red when it sees you.
    const grad = ctx.createRadialGradient(gx * TILE, gy * TILE, 4, gx * TILE, gy * TILE, maxDist * TILE);
    if (sees) {
      grad.addColorStop(0, "rgba(240, 62, 54, 0.66)");
      grad.addColorStop(1, "rgba(240, 62, 54, 0.14)");
    } else {
      grad.addColorStop(0, "rgba(255, 228, 110, 0.62)");
      grad.addColorStop(1, "rgba(255, 228, 110, 0.10)");
    }
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.setLineDash([7, 6]);
    ctx.lineWidth = 2;
    ctx.strokeStyle = sees ? "rgba(255, 220, 215, 0.9)" : "rgba(255, 244, 190, 0.55)";
    ctx.stroke();
    ctx.restore();
  }

  private drawSpriteOrFallback(key: SpriteKey, x: number, y: number, fallbackColor: string) {
    const img = this.sprites[key];
    if (img) {
      this.ctx.drawImage(img, Math.round(x), Math.round(y), TILE, TILE);
    } else {
      this.ctx.fillStyle = fallbackColor;
      this.ctx.fillRect(Math.round(x + 8), Math.round(y + 8), TILE - 16, TILE - 16);
    }
  }

  private drawCenteredSprite(key: SpriteKey, cx: number, cy: number, hitFlash: boolean) {
    const x = Math.round(cx - TILE / 2);
    const y = Math.round(cy - TILE / 2);
    if (hitFlash) {
      this.ctx.fillStyle = PALETTE.bone;
      this.ctx.fillRect(x + 12, y + 10, TILE - 24, TILE - 18);
      return;
    }
    const img = this.sprites[key];
    if (img) {
      this.ctx.drawImage(img, x, y, TILE, TILE);
    } else {
      this.ctx.fillStyle = key.startsWith("player")
        ? PALETTE.amber
        : key.startsWith("guard")
          ? PALETTE.alarmRed
          : PALETTE.seaGlass;
      this.ctx.fillRect(x + 12, y + 10, TILE - 24, TILE - 18);
    }
  }

  private drawHelperNameTag(ctx: CanvasRenderingContext2D, fx: number, fy: number, label: string) {
    ctx.save();
    if (this.ext.revoked) ctx.globalAlpha = 0.7;

    const scale = CANVAS_W / Math.max(1, this.canvas.clientWidth);
    const fontSize = Math.max(16, Math.min(34, Math.ceil(12 * scale)));
    ctx.font = `bold ${fontSize}px 'Atkinson Hyperlegible Next', sans-serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";

    const padX = 10;
    const w = Math.ceil(ctx.measureText(label).width) + padX * 2;
    const h = fontSize + 10;
    const arrowH = 6;
    const arrowHalfW = 6;
    const radius = h / 2;

    // Default: above the helper sprite, clamped within the playfield bounds
    let pillX = Math.round(Math.max(8, Math.min(CANVAS_W - w - 8, fx - w / 2)));
    let pillY = Math.round(fy - TILE / 2 - h - arrowH - 2);
    let placeBelow = false;

    // Avoid overlapping the player sprite if the raccoon walks directly above the helper
    const px = this.player.x * TILE;
    const py = this.player.y * TILE;
    const playerHalfW = TILE / 2;
    const playerHalfH = TILE / 2;
    const overlapsPlayer = (rx: number, ry: number) =>
      rx < px + playerHalfW &&
      rx + w > px - playerHalfW &&
      ry - arrowH < py + playerHalfH &&
      ry + h + arrowH > py - playerHalfH;

    if (pillY < 8 || overlapsPlayer(pillX, pillY)) {
      const belowY = Math.round(fy + TILE / 2 + arrowH + 2);
      if (belowY + h <= CANVAS_H - 8 && !overlapsPlayer(pillX, belowY)) {
        pillY = belowY;
        placeBelow = true;
      } else {
        // Shift horizontally away from the player while staying above the helper
        const shiftRight = px <= fx;
        const shiftedX = shiftRight
          ? Math.min(CANVAS_W - w - 8, Math.round(px + playerHalfW + 6))
          : Math.max(8, Math.round(px - playerHalfW - w - 6));
        pillX = shiftedX;
        pillY = Math.max(8, pillY);
      }
    }

    const tipX = Math.round(Math.max(pillX + radius + 4, Math.min(pillX + w - radius - 4, fx)));
    const fill = this.ext.revoked ? "#E7DFC8" : PALETTE.cream;

    // Subtle offset drop shadow matching the Hark cream/ink style
    ctx.fillStyle = "rgba(30, 26, 20, 0.35)";
    ctx.beginPath();
    ctx.roundRect(pillX + 2, pillY + 2, w, h, radius);
    ctx.fill();

    // Pill body + pointer arrow drawn as a single crisp outline
    ctx.fillStyle = fill;
    ctx.strokeStyle = PALETTE.text;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, w, h, radius);
    ctx.fill();
    ctx.stroke();

    // Thin gold inner ring inside the pill
    ctx.strokeStyle = this.ext.revoked ? "#C2B38A" : PALETTE.gold;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(pillX + 2.5, pillY + 2.5, w - 5, h - 5, Math.max(4, radius - 2));
    ctx.stroke();

    // Pointer triangle pointing at the helper sprite
    ctx.fillStyle = fill;
    ctx.strokeStyle = PALETTE.text;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    if (!placeBelow) {
      const baseY = pillY + h - 1;
      ctx.moveTo(tipX - arrowHalfW, baseY);
      ctx.lineTo(tipX, baseY + arrowH);
      ctx.lineTo(tipX + arrowHalfW, baseY);
    } else {
      const baseY = pillY + 1;
      ctx.moveTo(tipX - arrowHalfW, baseY);
      ctx.lineTo(tipX, baseY - arrowH);
      ctx.lineTo(tipX + arrowHalfW, baseY);
    }
    ctx.fill();
    ctx.stroke();

    // Clean seam cover so the triangle joins the pill seamlessly
    ctx.fillStyle = fill;
    if (!placeBelow) {
      ctx.fillRect(tipX - arrowHalfW + 1, pillY + h - 3.5, arrowHalfW * 2 - 2, 3.5);
    } else {
      ctx.fillRect(tipX - arrowHalfW + 1, pillY, arrowHalfW * 2 - 2, 3.5);
    }

    // Label text
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(label, Math.round(pillX + w / 2), Math.round(pillY + h / 2 + 0.5));
    ctx.restore();
  }

  private drawTileTag(cx: number, y: number, text: string, color: string) {
    const ctx = this.ctx;
    ctx.save();
    ctx.font = "bold 12px 'Atkinson Hyperlegible Next', sans-serif";
    ctx.textAlign = "center";
    const w = ctx.measureText(text).width + 14;
    const fill =
      color === PALETTE.seaGlass ? "#CFEBE3" : color === PALETTE.alarmRed ? "#F9CCC8" : PALETTE.cream;
    ctx.fillStyle = fill;
    ctx.strokeStyle = PALETTE.text;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(Math.round(cx - w / 2), Math.round(y - 13), Math.round(w), 18, 5);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = PALETTE.text;
    ctx.fillText(text, Math.round(cx), Math.round(y));
    ctx.restore();
  }

  private drawSprintBar(ctx: CanvasRenderingContext2D) {
    const x = 14;
    const y = CANVAS_H - 46;
    const w = 214;
    const h = 30;
    ctx.save();
    ctx.fillStyle = PALETTE.cream;
    ctx.strokeStyle = PALETTE.text;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 8);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = PALETTE.gold;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(x + 3, y + 3, w - 6, h - 6, 6);
    ctx.stroke();

    ctx.fillStyle = PALETTE.text;
    ctx.font = "bold 13px 'Atkinson Hyperlegible Next', sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("SPRINT", x + 12, y + 20);

    const bx = x + 74;
    const bw = w - 74 - 12;
    ctx.fillStyle = PALETTE.creamDeep;
    ctx.strokeStyle = PALETTE.text;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(bx, y + 9, bw, 12, 4);
    ctx.fill();
    ctx.stroke();
    if (this.sprint > 0.01) {
      ctx.fillStyle = this.sprintExhausted ? "#C9473F" : PALETTE.orange;
      ctx.beginPath();
      ctx.roundRect(bx + 1, y + 10, Math.max(4, (bw - 2) * this.sprint), 10, 3);
      ctx.fill();
    }
    ctx.restore();
  }

  private drawAimReticle(ctx: CanvasRenderingContext2D) {
    const px = this.mouse.tx * TILE;
    const py = this.mouse.ty * TILE;
    ctx.save();
    ctx.setLineDash([5, 4]);
    ctx.lineWidth = 3;
    ctx.strokeStyle = "rgba(247, 235, 200, 0.9)";
    ctx.beginPath();
    ctx.arc(px, py, 15, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = "rgba(247, 235, 200, 0.9)";
    ctx.beginPath();
    ctx.arc(px, py, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
