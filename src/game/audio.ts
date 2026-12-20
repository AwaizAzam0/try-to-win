import type { DeathCause } from './types';

type AudioContextCtor = new () => AudioContext;

/** Zero-dependency procedural Web Audio synthesizer for crisp retro platformer SFX. */
export class SoundFX {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private outputNode: AudioNode | null = null;
  private muted = false;
  private warmedUp = false;
  private deathNoiseBuffer: AudioBuffer | null = null;
  private readonly customCtor?: AudioContextCtor;

  constructor(customCtor?: AudioContextCtor) {
    this.customCtor = customCtor;
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      const target = muted ? 0 : 0.85;
      try {
        this.masterGain.gain.setValueAtTime(target, this.ctx.currentTime);
      } catch {
        this.masterGain.gain.value = target;
      }
    }
  }

  isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (!this.ctx) {
      const AC =
        this.customCtor ??
        (typeof window !== 'undefined'
          ? window.AudioContext ||
            (window as unknown as { webkitAudioContext?: AudioContextCtor }).webkitAudioContext
          : undefined);
      if (!AC) return null;

      try {
        const ctx = new AC();
        this.ctx = ctx;

        // Route all voices through a soft master bus + limiter when available so chords never clip.
        const master = ctx.createGain();
        master.gain.value = this.muted ? 0 : 0.85;

        if (typeof ctx.createDynamicsCompressor === 'function') {
          const comp = ctx.createDynamicsCompressor();
          comp.threshold.value = -10;
          comp.knee.value = 12;
          comp.ratio.value = 6;
          comp.attack.value = 0.004;
          comp.release.value = 0.12;
          master.connect(comp);
          comp.connect(ctx.destination);
        } else {
          master.connect(ctx.destination);
        }

        this.masterGain = master;
        this.outputNode = master;
      } catch {
        return null;
      }
    }
    return this.ctx;
  }

  unlock(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    if (ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      ctx.resume().catch(() => {});
    }

    // Play a 1-sample silent buffer once so iOS Safari unlocks Web Audio on first gesture.
    if (!this.warmedUp && typeof ctx.createBuffer === 'function' && typeof ctx.createBufferSource === 'function') {
      try {
        const buf = ctx.createBuffer(1, 1, ctx.sampleRate || 44100);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.connect(ctx.destination);
        src.start(0);
        this.warmedUp = true;
      } catch {
        // Ignore environments that restrict early silent playback
      }
    }
  }

  close(): void {
    if (!this.ctx) return;
    const ctx = this.ctx;
    this.ctx = null;
    this.masterGain = null;
    this.outputNode = null;
    this.warmedUp = false;
    this.deathNoiseBuffer = null;
    if (typeof ctx.close === 'function') {
      ctx.close().catch(() => {});
    }
  }

  private getBus(): { ctx: AudioContext; out: AudioNode } | null {
    if (this.muted || !this.ctx || !this.outputNode) return null;
    if (this.ctx.state === 'closed') return null;
    if (this.ctx.state === 'suspended' && typeof this.ctx.resume === 'function') {
      this.ctx.resume().catch(() => {});
    }
    return { ctx: this.ctx, out: this.outputNode };
  }

  /** Crisp dual-layer 8-bit retro hop: stepped square sweep + warm triangle snap. */
  playJump(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const jitter = 0.95 + Math.random() * 0.1;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(196 * jitter, t);
    osc.frequency.exponentialRampToValueAtTime(620 * jitter, t + 0.11);
    gain.gain.setValueAtTime(0.085, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.14);

    // Classic 8-bit triangle bass punch underneath
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'triangle';
    sub.frequency.setValueAtTime(130 * jitter, t);
    sub.frequency.exponentialRampToValueAtTime(340 * jitter, t + 0.085);
    subGain.gain.setValueAtTime(0.095, t);
    subGain.gain.exponentialRampToValueAtTime(0.001, t + 0.095);
    sub.connect(subGain);
    subGain.connect(out);
    sub.start(t);
    sub.stop(t + 0.105);
  }

  playLand(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.06);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  playStep(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const j = 0.9 + Math.random() * 0.2;
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180 * j, t);
    osc.frequency.exponentialRampToValueAtTime(70 * j, t + 0.03);
    gain.gain.setValueAtTime(0.035, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  playTrap(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(410, t + 0.09);
    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  playDoorMove(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(440, t);
    osc.frequency.exponentialRampToValueAtTime(220, t + 0.06);
    osc.frequency.exponentialRampToValueAtTime(660, t + 0.14);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  playButton(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.setValueAtTime(760, t + 0.04);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  playGravity(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(680, t + 0.18);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.21);
  }

  /** Hazard-tailored retro crunch + downward pitch drop + lowpass noise burst. */
  playDeath(cause: DeathCause = 'unknown'): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;

    // Main descending body tailored to hazard type
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = cause === 'saw' ? 'sawtooth' : cause === 'spike' ? 'square' : 'triangle';
    const startFreq = cause === 'saw' ? 440 : cause === 'spike' ? 370 : 280;
    const endFreq = cause === 'saw' ? 62 : cause === 'spike' ? 78 : 42;
    const dur = cause === 'pit' ? 0.36 : 0.25;

    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    gain.gain.setValueAtTime(cause === 'saw' ? 0.14 : 0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.02);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.03);

    // Resonant low thump for impact weight
    const thump = ctx.createOscillator();
    const tGain = ctx.createGain();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(115, t);
    thump.frequency.exponentialRampToValueAtTime(36, t + 0.16);
    tGain.gain.setValueAtTime(0.16, t);
    tGain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
    thump.connect(tGain);
    tGain.connect(out);
    thump.start(t);
    thump.stop(t + 0.19);

    // Extra metallic harmonic slice for saw deaths
    if (cause === 'saw') {
      const buzz = ctx.createOscillator();
      const bGain = ctx.createGain();
      buzz.type = 'square';
      buzz.frequency.setValueAtTime(860, t);
      buzz.frequency.exponentialRampToValueAtTime(135, t + 0.14);
      bGain.gain.setValueAtTime(0.065, t);
      bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      buzz.connect(bGain);
      bGain.connect(out);
      buzz.start(t);
      buzz.stop(t + 0.16);
    }

    // Filtered noise burst for crisp retro crunch
    const noiseLen = cause === 'pit' ? 0.09 : 0.14;
    const sampleRate = ctx.sampleRate || 44100;
    const targetSamples = Math.max(1, Math.floor(sampleRate * 0.15));
    if (
      !this.deathNoiseBuffer ||
      this.deathNoiseBuffer.sampleRate !== sampleRate ||
      this.deathNoiseBuffer.length !== targetSamples
    ) {
      const buf = ctx.createBuffer(1, targetSamples, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      }
      this.deathNoiseBuffer = buf;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = this.deathNoiseBuffer;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(cause === 'pit' ? 0.06 : 0.11, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + noiseLen);

    if (typeof ctx.createBiquadFilter === 'function') {
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cause === 'saw' ? 2600 : cause === 'spike' ? 1900 : 850, t);
      filter.frequency.exponentialRampToValueAtTime(280, t + noiseLen);
      noise.connect(filter);
      filter.connect(nGain);
    } else {
      noise.connect(nGain);
    }

    nGain.connect(out);
    noise.start(t);
    noise.stop(t + noiseLen + 0.01);
  }

  /** Sparkling rising arpeggio for collecting a level star (1st, 2nd, or 3rd). */
  playStar(starNumber = 1): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const base = starNumber >= 3 ? 659.25 : starNumber === 2 ? 587.33 : 523.25;
    const freqs = [base, base * 1.25, base * 1.5, base * 2];

    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const shimmer = ctx.createOscillator();
      const gain = ctx.createGain();
      const st = t + i * 0.055;

      osc.type = 'triangle';
      shimmer.type = 'sine';
      osc.frequency.setValueAtTime(freq, st);
      shimmer.frequency.setValueAtTime(freq * 2, st);

      const peak = i === freqs.length - 1 ? 0.11 : 0.09;
      const tail = i === freqs.length - 1 ? 0.3 : 0.2;
      gain.gain.setValueAtTime(peak, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + tail);

      osc.connect(gain);
      shimmer.connect(gain);
      gain.connect(out);
      osc.start(st);
      shimmer.start(st);
      osc.stop(st + tail + 0.02);
      shimmer.stop(st + tail + 0.02);
    });
  }

  /** Triumphant retro 8-bit ascending fanfare when completing a stage or level. */
  playClear(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];

    notes.forEach((freq, i) => {
      const isFinal = i === notes.length - 1;
      const st = t + i * 0.062;
      const dur = isFinal ? 0.36 : 0.14;

      const lead = ctx.createOscillator();
      const harmony = ctx.createOscillator();
      const gain = ctx.createGain();
      lead.type = 'square';
      harmony.type = 'triangle';
      lead.frequency.setValueAtTime(freq, st);
      harmony.frequency.setValueAtTime(isFinal ? freq / 2 : freq * 1.25, st);

      gain.gain.setValueAtTime(isFinal ? 0.095 : 0.075, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + dur);

      lead.connect(gain);
      harmony.connect(gain);
      gain.connect(out);
      lead.start(st);
      harmony.start(st);
      lead.stop(st + dur + 0.02);
      harmony.stop(st + dur + 0.02);
    });
  }

  /** Alias for reaching the goal door. */
  playGoal(): void {
    this.playClear();
  }

  /** Crisp 8-bit 3-note chirp for runner customizations and toggles. */
  playPowerup(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const notes = [440, 587.33, 880];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const st = t + i * 0.04;
      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, st);
      gain.gain.setValueAtTime(0.065, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.09);
      osc.connect(gain);
      gain.connect(out);
      osc.start(st);
      osc.stop(st + 0.1);
    });
  }

  /** Synthesized firework launch pop, resonant boom, and high-frequency crackle tail. */
  playFireworkBurst(pitchScale = 1): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const p = Math.max(0.7, Math.min(1.5, pitchScale));

    // Low boom thump
    const boom = ctx.createOscillator();
    const bGain = ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(160 * p, t);
    boom.frequency.exponentialRampToValueAtTime(42, t + 0.24);
    bGain.gain.setValueAtTime(0.14, t);
    bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);
    boom.connect(bGain);
    bGain.connect(out);
    boom.start(t);
    boom.stop(t + 0.28);

    // Filtered noise burst for crisp firework crackle
    const sampleRate = ctx.sampleRate || 44100;
    const len = Math.max(1, Math.floor(sampleRate * 0.28));
    if (
      typeof ctx.createBuffer === 'function' &&
      typeof ctx.createBufferSource === 'function'
    ) {
      const buf = ctx.createBuffer(1, len, sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        const env = Math.pow(1 - i / data.length, 1.8);
        data[i] = (Math.random() * 2 - 1) * env;
      }
      const noise = ctx.createBufferSource();
      noise.buffer = buf;
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.1, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.26);

      if (typeof ctx.createBiquadFilter === 'function') {
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(2200 * p, t);
        filter.Q.value = 1.2;
        noise.connect(filter);
        filter.connect(nGain);
      } else {
        noise.connect(nGain);
      }
      nGain.connect(out);
      noise.start(t);
      noise.stop(t + 0.28);
    }

    // Sparkling high shimmer pings
    const sparkleFreqs = [987.77 * p, 1318.51 * p, 1567.98 * p];
    sparkleFreqs.forEach((freq, idx) => {
      const st = t + 0.04 + idx * 0.045;
      const osc = ctx.createOscillator();
      const sGain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, st);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.18, st + 0.11);
      sGain.gain.setValueAtTime(0.055, st);
      sGain.gain.exponentialRampToValueAtTime(0.001, st + 0.13);
      osc.connect(sGain);
      sGain.connect(out);
      osc.start(st);
      osc.stop(st + 0.14);
    });
  }

  playVictory(supercharged = false): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const melody = [
      { f: 523.25, d: 0.1 },
      { f: 659.25, d: 0.1 },
      { f: 783.99, d: 0.1 },
      { f: 1046.5, d: 0.18 },
      { f: 783.99, d: 0.1 },
      { f: 1046.5, d: 0.36 },
    ];
    let offset = 0;
    for (const note of melody) {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(note.f, t + offset);
      gain.gain.setValueAtTime(0.085, t + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, t + offset + note.d + 0.08);
      osc.connect(gain);
      gain.connect(out);
      osc.start(t + offset);
      osc.stop(t + offset + note.d + 0.1);

      if (supercharged) {
        const harm = ctx.createOscillator();
        const hGain = ctx.createGain();
        harm.type = 'triangle';
        harm.frequency.setValueAtTime(note.f * 1.5, t + offset);
        hGain.gain.setValueAtTime(0.055, t + offset);
        hGain.gain.exponentialRampToValueAtTime(0.001, t + offset + note.d + 0.14);
        harm.connect(hGain);
        hGain.connect(out);
        harm.start(t + offset);
        harm.stop(t + offset + note.d + 0.16);
      }

      offset += note.d;
    }

    if (supercharged) {
      this.playFireworkBurst(1.1);
    }
  }

  /** Snappy two-step retro 8-bit UI button click blip. */
  playUiClick(): void {
    const bus = this.getBus();
    if (!bus) return;
    const { ctx, out } = bus;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(587.33, t);
    osc.frequency.setValueAtTime(880, t + 0.024);
    gain.gain.setValueAtTime(0.055, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
    osc.connect(gain);
    gain.connect(out);
    osc.start(t);
    osc.stop(t + 0.065);
  }
}
