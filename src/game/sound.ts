/**
 * Minimal Web Audio arcade feedback for Kiriko.
 * Purely optional. The Effects pill mutes these; Music is separate.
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

/**
 * Background music: a quiet, looping "tiptoe" heist tune.
 * Self-made: every note is played live by Web Audio code in this file. No audio file, no samples,
 * so there is nothing to license beyond this repo's own MIT licence.
 * It starts only after the player's first click or key press (browser autoplay rules).
 */
const BPM = 104;
const STEP = 60 / BPM / 2; // eighth notes
// Walking pizzicato bass in D minor, 16 steps per bar, 2 bars. 0 = rest.
const BASS = [
  38, 0, 41, 0, 45, 0, 44, 0, 43, 0, 41, 0, 40, 0, 37, 0,
  38, 0, 41, 0, 45, 0, 46, 0, 45, 0, 43, 0, 41, 40, 38, 0,
];
// Sneaky high plucks on off-beats
const LEAD = [
  0, 0, 0, 74, 0, 0, 0, 0, 0, 0, 0, 77, 0, 76, 0, 0,
  0, 0, 0, 74, 0, 0, 0, 81, 0, 0, 0, 79, 0, 0, 77, 0,
];

function midiToHz(m: number): number {
  return 440 * Math.pow(2, (m - 69) / 12);
}

class HeistMusic {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private noise: AudioBuffer | null = null;

  get playing(): boolean {
    return this.timer !== null;
  }

  private ensure(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.master = this.ctx.createGain();
      this.master.gain.value = 0.32;
      this.master.connect(this.ctx.destination);
      const len = Math.floor(this.ctx.sampleRate * 0.05);
      this.noise = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noise.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === "suspended") this.ctx.resume().catch(() => {});
    return this.ctx;
  }

  private pluck(at: number, midi: number, type: OscillatorType, gain: number, length: number) {
    if (!this.ctx || !this.master) return;
    const osc = this.ctx.createOscillator();
    const amp = this.ctx.createGain();
    const filter = this.ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = type === "triangle" ? 900 : 1800;
    osc.type = type;
    osc.frequency.setValueAtTime(midiToHz(midi), at);
    amp.gain.setValueAtTime(0.0001, at);
    amp.gain.exponentialRampToValueAtTime(gain, at + 0.01);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + length);
    osc.connect(filter);
    filter.connect(amp);
    amp.connect(this.master);
    osc.start(at);
    osc.stop(at + length + 0.02);
  }

  private hat(at: number, gain: number) {
    if (!this.ctx || !this.master || !this.noise) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const filter = this.ctx.createBiquadFilter();
    filter.type = "highpass";
    filter.frequency.value = 6000;
    const amp = this.ctx.createGain();
    amp.gain.setValueAtTime(gain, at);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + 0.04);
    src.connect(filter);
    filter.connect(amp);
    amp.connect(this.master);
    src.start(at);
  }

  private schedule = () => {
    if (!this.ctx) return;
    while (this.nextTime < this.ctx.currentTime + 0.2) {
      const i = this.step % BASS.length;
      if (BASS[i]) this.pluck(this.nextTime, BASS[i], "triangle", 0.22, 0.22);
      if (LEAD[i]) this.pluck(this.nextTime, LEAD[i], "square", 0.035, 0.12);
      this.hat(this.nextTime, i % 2 === 1 ? 0.05 : 0.025);
      this.nextTime += STEP;
      this.step += 1;
    }
  };

  /** When false, start() is a no-op so music cannot restart itself. */
  enabled = true;

  start() {
    if (!this.enabled) return;
    if (this.timer !== null) return;
    const ctx = this.ensure();
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(0.32, now);
    this.nextTime = now + 0.08;
    this.timer = window.setInterval(this.schedule, 50);
    this.schedule();
  }

  stop() {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (this.master && this.ctx) {
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.setValueAtTime(this.master.gain.value, now);
      this.master.gain.linearRampToValueAtTime(0.0001, now + 0.05);
    }
  }
}

export const heistMusic = new HeistMusic();

if (typeof window !== "undefined") {
  const w = window as unknown as {
    __kirikoAudio?: {
      readonly musicPlaying: boolean;
      readonly musicEnabled: boolean;
      readonly sfxMuted: boolean;
    };
  };
  Object.defineProperty(w, "__kirikoAudio", {
    configurable: true,
    get() {
      return {
        get musicPlaying() {
          return heistMusic.playing;
        },
        get musicEnabled() {
          return heistMusic.enabled;
        },
        get sfxMuted() {
          return arcadeSound.muted;
        },
      };
    },
  });
}
