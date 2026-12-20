export type GameMode = 'normal' | 'legend' | 'chaos';

export interface GameModeMeta {
  id: GameMode;
  label: string;
  tagline: string;
}

export const GAME_MODES: readonly GameModeMeta[] = [
  { id: 'normal', label: 'Classic', tagline: 'Original 100 levels × 3 stages' },
  { id: 'legend', label: 'Legend', tagline: '1.38× brutal speed across all 23 tiers' },
  { id: 'chaos', label: 'Chaos', tagline: 'Silent rule swaps, lying HUD & anti-AI noise' },
];

export function sanitizeGameMode(raw: unknown): GameMode {
  if (raw === 'legend' || raw === 'chaos' || raw === 'normal') return raw;
  return 'normal';
}

export type BoundaryChaosEffect = 'hud_corner' | 'shrink_tiny' | 'flip_room';

export interface ChaosState {
  /** Seconds remaining before the next silent rule mutation (3.0..6.0s). */
  nextScrambleTimer: number;
  /** When true, saws & spikes act as speed/jump boosts instead of lethal traps. */
  hazardIsBoost: boolean;
  /** Index of a tile currently mutated to behave like lethal spikes (-1 = none). */
  corruptTileIndex: number;
  /** When true, real exit door kills unless player enters facing left (backward). */
  backwardDoor: boolean;
  /** Silently swaps Left and Right controls. */
  controlsInverted: boolean;
  /** Jumping temporarily flips gravity direction. */
  jumpFlipsGravity: boolean;
  /** Standing still accelerates simulation speed. */
  idleAcceleratesTime: boolean;
  /** Moving left nudges camera shake/offset instead of full runner speed. */
  leftMovesCamera: boolean;
  /** False consistency counter: normal twice, inverted on the 3rd attempt. */
  trustCount: number;
  /** Lying health bar: starts at 0%, fills on damage/near-misses, kills at 100%. */
  lyingHealthPct: number;
  /** Random symbol string replacing level counter during surges (null = normal). */
  symbolLevelLabel: string | null;
  /** Whether the bait "YOU WIN!" trap popup is currently visible. */
  fakeWinOpen: boolean;
  fakeWinTimer: number;
  /** Seconds remaining for fake "GAME OVER" flash on stage clear/success. */
  fakeGameOverTimer: number;
  /** Seconds remaining for enemy crimson disguise swap. */
  enemySwapTimer: number;
  /** Cooldown before another edge-boundary betrayal can fire. */
  boundaryCooldown: number;
  /** Desyncs audio feedback (victory chime on death, trap chime on jump). */
  desyncAudio: boolean;
  /** Total keystrokes & pointer noise for non-deterministic anti-AI scrambling. */
  keystrokeCount: number;
  pointerX: number;
  pointerY: number;
}

export function createChaosState(): ChaosState {
  return {
    nextScrambleTimer: 3.8,
    hazardIsBoost: false,
    corruptTileIndex: -1,
    backwardDoor: false,
    controlsInverted: false,
    jumpFlipsGravity: false,
    idleAcceleratesTime: false,
    leftMovesCamera: false,
    trustCount: 0,
    lyingHealthPct: 0,
    symbolLevelLabel: null,
    fakeWinOpen: false,
    fakeWinTimer: 0,
    fakeGameOverTimer: 0,
    enemySwapTimer: 0,
    boundaryCooldown: 1.5,
    desyncAudio: false,
    keystrokeCount: 0,
    pointerX: 0,
    pointerY: 0,
  };
}

/** Mixes clock ms, keystrokes, and pointer coordinates into non-deterministic noise. */
export function mixEntropy(
  nowMs: number,
  keystrokeCount: number,
  pointerX: number,
  pointerY: number
): number {
  let h = (Math.floor(nowMs) ^ (keystrokeCount * 2654435761)) >>> 0;
  h = (h ^ ((Math.round(pointerX) * 374761393) >>> 0)) >>> 0;
  h = (h ^ ((Math.round(pointerY) * 668265263) >>> 0)) >>> 0;
  h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
  return h / 0x100000000;
}

/** Returns a random interval strictly between 3.0 and 6.0 seconds. */
export function nextScrambleDelay(entropy: number): number {
  const clamped = Math.max(0, Math.min(0.999999, entropy));
  return 3 + clamped * 3;
}

/**
 * False Consistency tracker: returns true (act normal) on the first 2 calls,
 * then false (invert rule!) on the 3rd call, resetting the cycle.
 */
export function applyFalseConsistency(state: ChaosState): boolean {
  state.trustCount += 1;
  if (state.trustCount >= 3) {
    state.trustCount = 0;
    return false;
  }
  return true;
}

const SYMBOL_GLYPHS = ['§', '¶', '‡', '◊', 'Δ', '⊗', 'Ψ', 'Ω', '≈', '¤', '¥', 'Ж'];

/** Generates a random symbol-corrupted level readout for the lying HUD. */
export function pickSymbolLevelLabel(entropy: number): string {
  const len = SYMBOL_GLYPHS.length;
  const i1 = Math.floor(entropy * 997) % len;
  const i2 = Math.floor(entropy * 613 + 3) % len;
  const i3 = Math.floor(entropy * 389 + 7) % len;
  return `${SYMBOL_GLYPHS[i1]}${SYMBOL_GLYPHS[i2]}·${SYMBOL_GLYPHS[i3]}/${SYMBOL_GLYPHS[(i1 + 5) % len]}`;
}

/**
 * Silently mutates active chaos rules without any visual countdown warning.
 */
export function mutateChaosRules(
  state: ChaosState,
  tileCount: number,
  entropy: number
): void {
  const r = (mul: number, add: number) => ((entropy * mul + add) % 1 + 1) % 1;

  state.hazardIsBoost = r(17.3, 0.11) < 0.24;
  state.backwardDoor = r(23.7, 0.37) < 0.28;
  state.controlsInverted = r(31.1, 0.53) < 0.28;
  state.jumpFlipsGravity = r(41.9, 0.19) < 0.24;
  state.idleAcceleratesTime = r(53.3, 0.71) < 0.4;
  state.leftMovesCamera = r(61.7, 0.29) < 0.22;
  state.desyncAudio = r(73.1, 0.41) < 0.45;
  state.corruptTileIndex =
    tileCount > 2 && r(89.3, 0.13) < 0.35
      ? Math.floor(r(97.7, 0.23) * (tileCount - 1)) + 1
      : -1;
  state.symbolLevelLabel = r(109.1, 0.67) < 0.55 ? pickSymbolLevelLabel(entropy) : null;

  // Occasionally pop the bait "YOU WIN!" trap modal mid-run
  if (!state.fakeWinOpen && r(127.9, 0.17) < 0.18) {
    state.fakeWinOpen = true;
    state.fakeWinTimer = 4.2;
  }

  state.nextScrambleTimer = nextScrambleDelay(r(151.3, 0.47));
}

/**
 * Updates the lying health bar (starts at 0%, fills upward on damage/danger, kills at 100%).
 */
export function tickLyingHealth(
  state: ChaosState,
  nearDanger: boolean,
  dt: number
): { killed: boolean } {
  const rate = nearDanger ? 14 : 2.1;
  state.lyingHealthPct = Math.min(100, state.lyingHealthPct + rate * dt);
  if (state.lyingHealthPct >= 100) {
    state.lyingHealthPct = 0;
    return { killed: true };
  }
  return { killed: false };
}

/** Selects a chaotic boundary betrayal outcome when hitting screen edges. */
export function pickBoundaryChaos(entropy: number): BoundaryChaosEffect {
  const idx = Math.floor(Math.max(0, Math.min(0.9999, entropy)) * 3);
  if (idx === 0) return 'hud_corner';
  if (idx === 1) return 'shrink_tiny';
  return 'flip_room';
}
