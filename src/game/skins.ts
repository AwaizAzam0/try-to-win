export type PlayerSkinId = 'classic' | 'ninja' | 'knight' | 'robot' | 'cat' | 'crown';

export interface PlayerSkinMeta {
  id: PlayerSkinId;
  label: string;
}

export const PLAYER_SKINS: readonly PlayerSkinMeta[] = [
  { id: 'classic', label: 'Classic' },
  { id: 'ninja', label: 'Ninja' },
  { id: 'knight', label: 'Knight' },
  { id: 'robot', label: 'Bot' },
  { id: 'cat', label: 'Cat' },
  { id: 'crown', label: 'King' },
];

export interface PlayerColorPreset {
  id: string;
  label: string;
  /** null means use the active theme's default runner color */
  hex: string | null;
  swatch: string;
}

export const PLAYER_COLOR_PRESETS: readonly PlayerColorPreset[] = [
  { id: 'default', label: 'Auto', hex: null, swatch: '#141418' },
  { id: 'crimson', label: 'Red', hex: '#DC2626', swatch: '#DC2626' },
  { id: 'cobalt', label: 'Blue', hex: '#2563EB', swatch: '#2563EB' },
  { id: 'emerald', label: 'Green', hex: '#16A34A', swatch: '#16A34A' },
  { id: 'amber', label: 'Gold', hex: '#D97706', swatch: '#D97706' },
  { id: 'violet', label: 'Purple', hex: '#7C3AED', swatch: '#7C3AED' },
  { id: 'cyan', label: 'Cyan', hex: '#0891B2', swatch: '#0891B2' },
  { id: 'white', label: 'White', hex: '#F8FAFC', swatch: '#F8FAFC' },
];

const VALID_SKINS = new Set<PlayerSkinId>(['classic', 'ninja', 'knight', 'robot', 'cat', 'crown']);

export function sanitizePlayerSkin(raw: unknown): PlayerSkinId {
  if (typeof raw === 'string' && VALID_SKINS.has(raw as PlayerSkinId)) {
    return raw as PlayerSkinId;
  }
  return 'classic';
}

export function sanitizePlayerColor(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  return null;
}

function isLightHex(hex: string): boolean {
  const m = /^#([0-9a-fA-F]{2})([0-9a-fA-F]{2})([0-9a-fA-F]{2})$/.exec(hex);
  if (!m) return false;
  const r = parseInt(m[1], 16);
  const g = parseInt(m[2], 16);
  const b = parseInt(m[3], 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 175;
}

export interface RunnerSpriteOptions {
  skin: PlayerSkinId;
  color: string;
  moving: boolean;
  air: boolean;
  walkDist: number;
  timeSec: number;
}

/**
 * Draws the runner sprite anchored at foot center (0, 0), facing +X, extending upward to ~-29px.
 * Used identically on the live gameplay canvas and the Settings customizer preview.
 */
export function drawRunnerSprite(ctx: CanvasRenderingContext2D, opts: RunnerSpriteOptions): void {
  const { skin, color, moving, air, walkDist, timeSec } = opts;
  const stride = moving ? Math.sin(walkDist * 0.24) : 0;
  const lean = moving ? 1 : 0;
  const lightBody = isLightHex(color);
  const outlineCol = lightBody ? '#18181B' : 'transparent';

  // Cat tail behind body
  if (skin === 'cat') {
    const wag = Math.round(Math.sin(timeSec * 8) * 1.5);
    ctx.fillStyle = color;
    ctx.fillRect(-8 + lean, -13 + wag, 4, 2);
    ctx.fillRect(-10 + lean, -15 + wag, 3, 3);
  }

  // Ninja trailing scarf behind head
  if (skin === 'ninja') {
    const flutter = moving ? Math.round(Math.sin(timeSec * 18) * 1.6) : Math.round(Math.sin(timeSec * 5) * 0.8);
    ctx.fillStyle = '#EF4444';
    ctx.fillRect(-9 + lean, -24 + flutter, 5, 2);
    ctx.fillRect(-12 + lean, -23 - flutter, 4, 2);
  }

  // Crisp silhouette outline for light colors so white runners stay readable on bright backgrounds
  if (lightBody) {
    ctx.fillStyle = outlineCol;
    ctx.fillRect(-6 + lean, -20, 12, 12);
    ctx.fillRect(-5 + lean, -27, 10, 9);
  }

  ctx.fillStyle = color;

  // Legs
  if (air) {
    ctx.fillRect(-5, -9, 4, 7);
    ctx.fillRect(2, -7, 4, 6);
  } else if (moving) {
    const lOff = Math.round(stride * 3.5);
    const rOff = -lOff;
    ctx.fillRect(-4 + lOff, -9, 4, 9);
    ctx.fillRect(1 + rOff, -9, 4, 9);
  } else {
    ctx.fillRect(-4, -9, 3, 9);
    ctx.fillRect(1, -9, 3, 9);
  }

  // Torso
  ctx.fillRect(-5 + lean, -19, 10, 11);

  // Arms
  if (air) {
    ctx.fillRect(-8, -20, 3, 6);
    ctx.fillRect(5, -20, 3, 6);
  } else if (moving) {
    const armSwing = Math.round(stride * 2.5);
    ctx.fillRect(-7 - armSwing, -18, 2, 7);
    ctx.fillRect(5 + armSwing, -18, 2, 7);
  } else {
    ctx.fillRect(-7, -18, 2, 7);
    ctx.fillRect(5, -18, 2, 7);
  }

  // Head
  ctx.fillRect(-4 + lean, -26, 8, 7);

  // Skin-specific pixel accessories
  switch (skin) {
    case 'classic':
      break;
    case 'ninja':
      // Red headband & sharp eyes
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(-4 + lean, -24, 8, 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0 + lean, -22, 2, 1);
      ctx.fillRect(-2 + lean, -22, 1, 1);
      break;
    case 'knight':
      // Steel visor helmet & crimson plume
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(-2 + lean, -30, 5, 3);
      ctx.fillRect(-4 + lean, -29, 3, 2);
      ctx.fillStyle = '#94A3B8';
      ctx.fillRect(-4 + lean, -27, 9, 4);
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0 + lean, -24, 4, 2);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(-3 + lean, -26, 2, 1);
      break;
    case 'robot':
      // Antenna with pulsing tip + glowing cyan visor
      ctx.fillStyle = '#64748B';
      ctx.fillRect(0 + lean, -30, 2, 4);
      ctx.fillStyle = Math.sin(timeSec * 8) > 0 ? '#22D3EE' : '#FACC15';
      ctx.fillRect(-1 + lean, -32, 4, 2);
      ctx.fillStyle = '#22D3EE';
      ctx.fillRect(-1 + lean, -24, 5, 2);
      // Chest core dot
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(-1 + lean, -16, 3, 2);
      break;
    case 'cat':
      // Pointed ears & glowing amber eyes
      ctx.fillStyle = color;
      ctx.fillRect(-4 + lean, -29, 2, 3);
      ctx.fillRect(2 + lean, -29, 2, 3);
      ctx.fillStyle = '#F472B6';
      ctx.fillRect(-3 + lean, -28, 1, 1);
      ctx.fillRect(2 + lean, -28, 1, 1);
      ctx.fillStyle = '#FDE047';
      ctx.fillRect(1 + lean, -23, 2, 2);
      ctx.fillRect(-2 + lean, -23, 2, 2);
      break;
    case 'crown':
      // Royal 3-point golden crown + chest sash
      ctx.fillStyle = '#FACC15';
      ctx.fillRect(-4 + lean, -28, 8, 2);
      ctx.fillRect(-4 + lean, -30, 2, 2);
      ctx.fillRect(-1 + lean, -31, 2, 3);
      ctx.fillRect(2 + lean, -30, 2, 2);
      ctx.fillStyle = '#EF4444';
      ctx.fillRect(0 + lean, -28, 1, 1);
      ctx.fillRect(-1 + lean, -18, 2, 8);
      break;
  }
}
