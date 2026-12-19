import type { DoorState, PlayerState, Vec2 } from './types';

export const GHOST_STORAGE_KEY = 'try_to_win_ghosts_v1';
export const GHOST_SAMPLE_INTERVAL_SEC = 1 / 30; // 30 Hz sampling
export const GHOST_MAX_FRAMES = 900; // cap memory/storage per stage (~30s at 30Hz, or longer via downsampling)
export const GHOST_MAX_STORED_STAGES = 60; // LRU-style cap so localStorage stays well under quota
export const GHOST_FADE_OUT_SEC = 0.4; // brief fade when an incomplete ghost ends

// Bit flags packed into frame[3]
const FLAG_FACING_LEFT = 1;
const FLAG_GRAVITY_UP = 2;
const FLAG_GROUNDED = 4;
const FLAG_MOVING = 8;

/**
 * Compact tuple for storage:
 * [timeMs, x*10, y*10, flags, walkDist*10]
 */
export type PackedGhostFrame = [number, number, number, number, number];

export interface GhostRecording {
  stageKey: string;
  completed: boolean;
  durationMs: number;
  bestDistToGoal: number;
  frames: PackedGhostFrame[];
  recordedAt: string;
}

export interface GhostSample {
  x: number;
  y: number;
  facing: 1 | -1;
  gravityDir: 1 | -1;
  grounded: boolean;
  moving: boolean;
  walkDist: number;
  alpha: number; // 1 = normal ghost opacity multiplier, fades to 0 after end of incomplete run
  completed: boolean;
  trail: Vec2[];
}

export type GhostStore = Record<string, GhostRecording>;

export function makeStageKey(levelIndex: number, stageIndex: number): string {
  return `${levelIndex}:${stageIndex}`;
}

export function computeDistToGoal(player: Pick<PlayerState, 'x' | 'y' | 'w' | 'h'>, doors: DoorState[]): number {
  const px = player.x + player.w / 2;
  const py = player.y + player.h / 2;
  let best = Infinity;
  for (const d of doors) {
    if (d.fake || !d.active) continue;
    const dx = d.x + d.w / 2 - px;
    const dy = d.y + d.h / 2 - py;
    const dist = Math.hypot(dx, dy);
    if (dist < best) best = dist;
  }
  return best;
}

export function packFrame(tSec: number, player: Pick<PlayerState, 'x' | 'y' | 'vx' | 'facing' | 'gravityDir' | 'grounded' | 'walkDist'>): PackedGhostFrame {
  const moving = player.grounded && Math.abs(player.vx) > 20;
  let flags = 0;
  if (player.facing === -1) flags |= FLAG_FACING_LEFT;
  if (player.gravityDir === -1) flags |= FLAG_GRAVITY_UP;
  if (player.grounded) flags |= FLAG_GROUNDED;
  if (moving) flags |= FLAG_MOVING;
  return [
    Math.max(0, Math.round(tSec * 1000)),
    Math.round(player.x * 10),
    Math.round(player.y * 10),
    flags,
    Math.round(player.walkDist * 10),
  ];
}

function isValidPackedFrame(raw: unknown): raw is PackedGhostFrame {
  return (
    Array.isArray(raw) &&
    raw.length === 5 &&
    raw.every((n) => typeof n === 'number' && Number.isFinite(n))
  );
}

function hasMeaningfulMovement(frames: PackedGhostFrame[]): boolean {
  if (frames.length < 2) return false;
  const x0 = frames[0][1];
  const y0 = frames[0][2];
  for (let i = 1; i < frames.length; i++) {
    if (Math.abs(frames[i][1] - x0) >= 80 || Math.abs(frames[i][2] - y0) >= 80) {
      return true; // moved at least 8px in world coords
    }
  }
  return false;
}

/**
 * Downsample evenly while always preserving the first and last frames.
 */
export function downsampleFrames(frames: PackedGhostFrame[], maxFrames = GHOST_MAX_FRAMES): PackedGhostFrame[] {
  if (frames.length <= maxFrames) return frames;
  const out: PackedGhostFrame[] = [];
  const step = (frames.length - 1) / (maxFrames - 1);
  for (let i = 0; i < maxFrames - 1; i++) {
    out.push(frames[Math.round(i * step)]);
  }
  out.push(frames[frames.length - 1]);
  return out;
}

export function isBetterGhost(candidate: GhostRecording, existing: GhostRecording | null | undefined): boolean {
  if (!hasMeaningfulMovement(candidate.frames)) return false;
  if (!existing || !hasMeaningfulMovement(existing.frames)) return true;

  if (candidate.completed && !existing.completed) return true;
  if (!candidate.completed && existing.completed) return false;

  if (candidate.completed && existing.completed) {
    return candidate.durationMs < existing.durationMs;
  }

  // Both incomplete: must beat closest distance to real exit door by at least 6px
  if (Number.isFinite(candidate.bestDistToGoal) && Number.isFinite(existing.bestDistToGoal)) {
    return candidate.bestDistToGoal + 6 < existing.bestDistToGoal;
  }
  return candidate.durationMs > existing.durationMs + 250;
}

export class GhostRecorder {
  private frames: PackedGhostFrame[] = [];
  private lastSampleSec = -Infinity;
  private bestDistToGoal = Infinity;
  private sampleIntervalSec = GHOST_SAMPLE_INTERVAL_SEC;

  reset(): void {
    this.frames = [];
    this.lastSampleSec = -Infinity;
    this.bestDistToGoal = Infinity;
    this.sampleIntervalSec = GHOST_SAMPLE_INTERVAL_SEC;
  }

  record(tSec: number, player: PlayerState, doors: DoorState[], force = false): void {
    const dist = computeDistToGoal(player, doors);
    if (dist < this.bestDistToGoal) {
      this.bestDistToGoal = dist;
    }

    if (!force && tSec - this.lastSampleSec + 0.001 < this.sampleIntervalSec) return;

    this.frames.push(packFrame(tSec, player));
    this.lastSampleSec = tSec;

    // If an attempt drags on, compact frames in-place and double interval to bound memory
    if (this.frames.length >= GHOST_MAX_FRAMES) {
      const compacted: PackedGhostFrame[] = [];
      for (let i = 0; i < this.frames.length; i += 2) {
        compacted.push(this.frames[i]);
      }
      const last = this.frames[this.frames.length - 1];
      if (compacted[compacted.length - 1] !== last) {
        compacted.push(last);
      }
      this.frames = compacted;
      this.sampleIntervalSec *= 2;
    }
  }

  finish(stageKey: string, completed: boolean, tSec: number, player: PlayerState, doors: DoorState[]): GhostRecording {
    // Capture final position so ghost reaches the exact death point or exit door
    this.record(tSec, player, doors, true);
    const durationMs = Math.max(0, Math.round(tSec * 1000));
    const bestDist = completed ? 0 : Math.round(this.bestDistToGoal * 10) / 10;
    return {
      stageKey,
      completed,
      durationMs,
      bestDistToGoal: bestDist,
      frames: downsampleFrames(this.frames, GHOST_MAX_FRAMES),
      recordedAt: new Date().toISOString(),
    };
  }

  getFrameCount(): number {
    return this.frames.length;
  }
}

export function sampleGhostFrame(recording: GhostRecording | null | undefined, elapsedSec: number): GhostSample | null {
  if (!recording || recording.frames.length < 2) return null;
  const frames = recording.frames;
  const tMs = Math.max(0, elapsedSec * 1000);
  const lastFrame = frames[frames.length - 1];
  const endMs = Math.max(recording.durationMs, lastFrame[0]);

  let alpha = 1;
  if (tMs > endMs) {
    // Completed ghosts vanish cleanly at the door; incomplete ghosts fade out briefly where they fell
    if (recording.completed) return null;
    const overSec = (tMs - endMs) / 1000;
    if (overSec >= GHOST_FADE_OUT_SEC) return null;
    alpha = Math.max(0, 1 - overSec / GHOST_FADE_OUT_SEC);
  }

  // Binary search for largest index where frames[i][0] <= tMs
  let lo = 0;
  let hi = frames.length - 1;
  if (tMs >= lastFrame[0]) {
    lo = hi;
  } else {
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (frames[mid][0] <= tMs) lo = mid;
      else hi = mid;
    }
  }

  const a = frames[lo];
  const b = frames[Math.min(frames.length - 1, lo + 1)];
  const span = b[0] - a[0];
  const ratio = span > 0 && tMs > a[0] ? Math.min(1, (tMs - a[0]) / span) : 0;

  const x = (a[1] + (b[1] - a[1]) * ratio) / 10;
  const y = (a[2] + (b[2] - a[2]) * ratio) / 10;
  const walkDist = (a[4] + (b[4] - a[4]) * ratio) / 10;
  const flags = ratio <= 0.5 ? a[3] : b[3];

  // Collect up to 5 recent trail positions for subtle ghost motion readability
  const trail: Vec2[] = [];
  const trailOffsetsMs = [80, 160, 240, 320, 400];
  for (const backMs of trailOffsetsMs) {
    const target = tMs - backMs;
    if (target < 0) continue;
    let tIdx = lo;
    while (tIdx > 0 && frames[tIdx][0] > target) {
      tIdx -= 1;
    }
    const tf = frames[tIdx];
    trail.push({ x: tf[1] / 10 + 8, y: tf[2] / 10 + 13 });
  }

  return {
    x,
    y,
    facing: (flags & FLAG_FACING_LEFT) !== 0 ? -1 : 1,
    gravityDir: (flags & FLAG_GRAVITY_UP) !== 0 ? -1 : 1,
    grounded: (flags & FLAG_GROUNDED) !== 0,
    moving: (flags & FLAG_MOVING) !== 0,
    walkDist,
    alpha,
    completed: recording.completed,
    trail,
  };
}

export function sanitizeGhostStore(raw: unknown): GhostStore {
  const out: GhostStore = {};
  if (!raw || typeof raw !== 'object') return out;
  const entries = Object.entries(raw as Record<string, unknown>);
  for (const [key, value] of entries) {
    if (!value || typeof value !== 'object') continue;
    const rec = value as Partial<GhostRecording>;
    if (
      typeof rec.stageKey === 'string' &&
      typeof rec.completed === 'boolean' &&
      typeof rec.durationMs === 'number' &&
      typeof rec.bestDistToGoal === 'number' &&
      Array.isArray(rec.frames) &&
      rec.frames.length >= 2 &&
      rec.frames.every(isValidPackedFrame)
    ) {
      out[key] = {
        stageKey: rec.stageKey,
        completed: rec.completed,
        durationMs: Math.max(0, rec.durationMs),
        bestDistToGoal: rec.bestDistToGoal,
        frames: downsampleFrames(rec.frames, GHOST_MAX_FRAMES),
        recordedAt: typeof rec.recordedAt === 'string' ? rec.recordedAt : '',
      };
    }
  }
  return out;
}

export function trimGhostStore(store: GhostStore, maxStages = GHOST_MAX_STORED_STAGES): GhostStore {
  const entries = Object.entries(store);
  if (entries.length <= maxStages) return store;
  // Prefer keeping completed PB ghosts and most recently updated entries
  entries.sort((a, b) => {
    if (a[1].completed !== b[1].completed) return a[1].completed ? -1 : 1;
    return (b[1].recordedAt || '').localeCompare(a[1].recordedAt || '');
  });
  const trimmed: GhostStore = {};
  for (let i = 0; i < maxStages; i++) {
    trimmed[entries[i][0]] = entries[i][1];
  }
  return trimmed;
}

export function loadGhosts(): GhostStore {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(GHOST_STORAGE_KEY);
    if (!raw) return {};
    return sanitizeGhostStore(JSON.parse(raw));
  } catch {
    return {};
  }
}

export function persistGhosts(store: GhostStore): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const trimmed = trimGhostStore(store);
    window.localStorage.setItem(GHOST_STORAGE_KEY, JSON.stringify(trimmed));
  } catch {
    // Gracefully prune oldest half if quota is tight
    try {
      const pruned = trimGhostStore(store, Math.max(10, Math.floor(Object.keys(store).length / 2)));
      window.localStorage.setItem(GHOST_STORAGE_KEY, JSON.stringify(pruned));
    } catch {
      // Ignore storage errors in restricted private contexts
    }
  }
}
