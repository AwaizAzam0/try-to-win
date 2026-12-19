import type { DeathCause } from './types';

/** Zero-dependency procedural Web Audio synthesizer for crisp retro platformer SFX. */
export class SoundFX {
  private ctx: AudioContext | null = null;
  private muted = false;
  private deathNoiseBuffer: AudioBuffer | null = null;

  setMuted(muted: boolean): void {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  unlock(): void {
    if (typeof window === 'undefined') return;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  private getCtx(): AudioContext | null {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return null;
    return this.ctx;
  }

  playJump(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const pitchJitter = 0.94 + Math.random() * 0.12;
    osc.type = 'square';
    osc.frequency.setValueAtTime(220 * pitchJitter, t);
    osc.frequency.exponentialRampToValueAtTime(520 * pitchJitter, t + 0.11);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  playLand(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(125, t);
    osc.frequency.exponentialRampToValueAtTime(48, t + 0.06);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.08);
  }

  playStep(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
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
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.04);
  }

  playTrap(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(190, t);
    osc.frequency.exponentialRampToValueAtTime(410, t + 0.09);
    gain.gain.setValueAtTime(0.07, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  playDoorMove(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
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
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.17);
  }

  playButton(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(520, t);
    osc.frequency.setValueAtTime(760, t + 0.04);
    gain.gain.setValueAtTime(0.08, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  playGravity(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(240, t);
    osc.frequency.exponentialRampToValueAtTime(680, t + 0.18);
    gain.gain.setValueAtTime(0.11, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.21);
  }

  playDeath(cause: DeathCause = 'unknown'): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    // Retro crunch + downward pitch drop tailored by hazard type
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = cause === 'saw' ? 'sawtooth' : cause === 'spike' ? 'square' : 'triangle';
    const startFreq = cause === 'saw' ? 420 : cause === 'spike' ? 360 : 280;
    const endFreq = cause === 'saw' ? 68 : cause === 'spike' ? 84 : 44;
    const dur = cause === 'pit' ? 0.34 : 0.24;

    osc.frequency.setValueAtTime(startFreq, t);
    osc.frequency.exponentialRampToValueAtTime(endFreq, t + dur);
    gain.gain.setValueAtTime(cause === 'saw' ? 0.15 : 0.13, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + dur + 0.02);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + dur + 0.03);

    // Extra harmonic metallic slice for saw deaths
    if (cause === 'saw') {
      const buzz = ctx.createOscillator();
      const bGain = ctx.createGain();
      buzz.type = 'square';
      buzz.frequency.setValueAtTime(840, t);
      buzz.frequency.exponentialRampToValueAtTime(140, t + 0.13);
      bGain.gain.setValueAtTime(0.06, t);
      bGain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      buzz.connect(bGain);
      bGain.connect(ctx.destination);
      buzz.start(t);
      buzz.stop(t + 0.15);
    }

    const noiseLen = cause === 'pit' ? 0.08 : 0.13;
    const targetSamples = Math.floor(ctx.sampleRate * 0.14);
    if (!this.deathNoiseBuffer || this.deathNoiseBuffer.sampleRate !== ctx.sampleRate || this.deathNoiseBuffer.length !== targetSamples) {
      const buf = ctx.createBuffer(1, targetSamples, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) {
        data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
      }
      this.deathNoiseBuffer = buf;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = this.deathNoiseBuffer;
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(cause === 'pit' ? 0.05 : 0.1, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + noiseLen);
    noise.connect(nGain);
    nGain.connect(ctx.destination);
    noise.start(t);
    noise.stop(t + noiseLen + 0.01);
  }

  /** Sparkling rising arpeggio for collecting a level star (1st, 2nd, or 3rd). */
  playStar(starNumber = 1): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const base = starNumber >= 3 ? 659.25 : starNumber === 2 ? 587.33 : 523.25;
    const freqs = [base, base * 1.25, base * 1.5, base * 2];
    freqs.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const shimmer = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      shimmer.type = 'sine';
      const st = t + i * 0.055;
      osc.frequency.setValueAtTime(freq, st);
      shimmer.frequency.setValueAtTime(freq * 2, st);
      gain.gain.setValueAtTime(0.09, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.2);
      osc.connect(gain);
      shimmer.connect(gain);
      gain.connect(ctx.destination);
      osc.start(st);
      shimmer.start(st);
      osc.stop(st + 0.22);
      shimmer.stop(st + 0.22);
    });
  }

  playClear(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      const st = t + i * 0.065;
      osc.frequency.setValueAtTime(freq, st);
      gain.gain.setValueAtTime(0.075, st);
      gain.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.18);
    });
  }

  playVictory(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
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
      gain.connect(ctx.destination);
      osc.start(t + offset);
      osc.stop(t + offset + note.d + 0.1);
      offset += note.d;
    }
  }

  playUiClick(): void {
    const ctx = this.getCtx();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(620, t);
    gain.gain.setValueAtTime(0.045, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.06);
  }
}
