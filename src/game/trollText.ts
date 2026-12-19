import { WORLD_H, WORLD_W, type DeathCause } from './types';

export interface FloatingText {
  id: number;
  text: string;
  x: number;
  y: number;
  vy: number;
  life: number;
  maxLife: number;
  cause: DeathCause;
  tilt: number; // subtle radians tilt for cheeky comic feel
}

export const SAW_QUIPS: readonly string[] = [
  'SLICED!',
  'OH, SHINY!',
  'FREE HAIRCUT!',
  'BUZZED.',
  'OOPS, SPINNY!',
  'TOO SLOW!',
  'CARVED UP!',
  'NICE CATCH.',
  'WHO PUT THAT?',
  'SAW THAT COMING',
];

export const SPIKE_QUIPS: readonly string[] = [
  'POKE!',
  'POINTY, HUH?',
  'WATCH YOUR STEP',
  'SURPRISE!',
  'NAILED IT.',
  'NOT THAT WAY!',
  'BAITED.',
  'GOTCHA!',
  'SO SHARP!',
  'OOF. TRAP.',
];

export const PIT_QUIPS: readonly string[] = [
  'TIMBER!',
  'GRAVITY WINS',
  'BYE BYE!',
  'MIND THE GAP',
  'NICE DIVE!',
  'SO CLOSE!',
  'NO FLOOR THERE',
  'YEET.',
];

export const FALLBACK_QUIPS: readonly string[] = [
  'TRY AGAIN!',
  'DENIED.',
  'NOPE!',
  'HAHA, CLASSIC.',
];

let nextFloatingId = 1;

export function pickTrollQuip(
  cause: DeathCause,
  attemptIndex: number,
  levelQuips?: string[]
): string {
  // Blend level-specific quips on every other death when provided for extra variety
  if (levelQuips && levelQuips.length > 0 && attemptIndex % 2 === 1) {
    return levelQuips[Math.abs(attemptIndex) % levelQuips.length].toUpperCase();
  }
  const pool =
    cause === 'saw'
      ? SAW_QUIPS
      : cause === 'spike'
        ? SPIKE_QUIPS
        : cause === 'pit'
          ? PIT_QUIPS
          : FALLBACK_QUIPS;
  return pool[Math.abs(attemptIndex) % pool.length];
}

export function spawnFloatingText(
  list: FloatingText[],
  text: string,
  worldX: number,
  worldY: number,
  cause: DeathCause,
  maxLife = 1.75
): FloatingText {
  // Keep commentary strictly inside readable arena margins (below HUD, above bottom edge)
  const clampedX = Math.max(96, Math.min(WORLD_W - 96, worldX));
  const clampedY = Math.max(76, Math.min(WORLD_H - 48, worldY - 26));
  const entry: FloatingText = {
    id: nextFloatingId++,
    text,
    x: clampedX,
    y: clampedY,
    vy: -42,
    life: maxLife,
    maxLife,
    cause,
    tilt: ((nextFloatingId % 5) - 2) * 0.032,
  };
  list.push(entry);
  // Keep at most 4 simultaneous floating quips so the screen never gets cluttered
  if (list.length > 4) {
    list.splice(0, list.length - 4);
  }
  return entry;
}

export function updateFloatingTexts(list: FloatingText[], dt: number): void {
  for (let i = list.length - 1; i >= 0; i--) {
    const item = list[i];
    item.life -= dt;
    if (item.life <= 0) {
      list.splice(i, 1);
      continue;
    }
    item.y += item.vy * dt;
    // Gently decelerate upward drift so text hovers comfortably for reading
    item.vy *= Math.exp(-2.1 * dt);
    if (item.y < 64) {
      item.y = 64;
      item.vy = 0;
    }
  }
}

export function getFloatingTextStyle(item: FloatingText): { alpha: number; scale: number } {
  const age = item.maxLife - item.life;
  const popDuration = 0.14;
  let scale = 1;
  if (age < popDuration) {
    const t = age / popDuration;
    scale = 0.6 + Math.sin(t * Math.PI * 0.65) * 0.52;
  }
  const fadeStart = 0.45;
  const alpha = item.life < fadeStart ? Math.max(0, item.life / fadeStart) : 1;
  return { alpha, scale };
}
