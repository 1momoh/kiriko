/**
 * Minimal Web Audio arcade feedback for Kiriko.
 * Purely optional and muteable with M or the HUD toggle.
 */
class ArcadeSound {
  private ctx: AudioContext | null = null;
  public muted = false;

  private ensureContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, durationMs: number, type: OscillatorType = "square", gain = 0.06, delayMs = 0) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime + delayMs / 1000;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    amp.gain.setValueAtTime(gain, now);
    amp.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
    osc.connect(amp);
    amp.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationMs / 1000 + 0.01);
  }

  doorOpen() {
    this.tone(180, 90, "triangle", 0.12, 0);
    this.tone(520, 120, "square", 0.06, 60);
    this.tone(780, 140, "square", 0.05, 130);
  }

  chargeBlocked() {
    this.tone(150, 130, "sawtooth", 0.09, 0);
    this.tone(110, 200, "sawtooth", 0.09, 120);
  }

  fireFixer() {
    this.tone(420, 90, "sawtooth", 0.07, 0);
    this.tone(280, 100, "sawtooth", 0.07, 80);
    this.tone(130, 180, "triangle", 0.09, 170);
  }

  casePickup() {
    this.tone(587, 90, "triangle", 0.08, 0);
    this.tone(880, 140, "triangle", 0.08, 70);
  }

  caught() {
    this.tone(240, 140, "sawtooth", 0.1, 0);
    this.tone(170, 220, "sawtooth", 0.1, 120);
  }

  escape() {
    this.tone(523, 100, "triangle", 0.08, 0);
    this.tone(659, 100, "triangle", 0.08, 90);
    this.tone(784, 100, "triangle", 0.08, 180);
    this.tone(1046, 220, "triangle", 0.09, 270);
  }

  alarmTick() {
    this.tone(880, 45, "sine", 0.04, 0);
  }

  chaseStart() {
    this.tone(520, 70, "sawtooth", 0.08, 0);
    this.tone(660, 90, "sawtooth", 0.08, 70);
  }

  gotAway() {
    this.tone(440, 70, "triangle", 0.06, 0);
    this.tone(620, 110, "triangle", 0.06, 65);
  }

  donutPickup() {
    this.tone(660, 60, "sine", 0.07, 0);
    this.tone(880, 80, "sine", 0.07, 55);
  }

  donutToss() {
    this.tone(360, 70, "triangle", 0.06, 0);
    this.tone(520, 60, "triangle", 0.05, 50);
  }

  smokePop() {
    this.tone(200, 160, "sine", 0.09, 0);
    this.tone(130, 220, "triangle", 0.07, 60);
  }
}

export const arcadeSound = new ArcadeSound();
