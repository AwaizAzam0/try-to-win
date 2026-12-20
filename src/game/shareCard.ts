import type { ThemeId } from './types';

export const GAME_URL = 'https://awaizazam0.github.io/try-to-win';
export const OVERVIEW_URL = 'https://awaizazam0.github.io/try-to-win/overview';
export const AUTHOR_URL = 'https://awaizazam0.github.io';
export const AUTHOR_HANDLE = 'awaizazam0';
export const AUTHOR_USERNAME = '@awaizazam0';

export function formatDurationMs(ms: number): string {
  const totalSec = Math.floor(Math.max(0, ms) / 1000);
  const hours = Math.floor(totalSec / 3600);
  const min = Math.floor((totalSec % 3600) / 60);
  const sec = totalSec % 60;
  if (hours > 0) {
    return `${hours}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export const MAX_CHAMPION_NAME_LEN = 24;

export function sanitizeChampionName(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_CHAMPION_NAME_LEN);
}

export function buildShareMessage(
  deaths: number,
  timeMs: number,
  finishes: number,
  championName?: string
): string {
  const cleanName = sanitizeChampionName(championName);
  const opener = cleanName
    ? `${cleanName} conquered all 100 brutal levels`
    : 'I conquered all 100 brutal levels';
  return `${opener} of "try to win" with ${deaths} deaths in ${formatDurationMs(timeMs)}! (Clear #${Math.max(1, finishes)}) Think you can beat it? ${GAME_URL}`;
}

export function buildFacebookShareUrl(
  deaths: number,
  timeMs: number,
  finishes: number,
  championName?: string
): string {
  const quote = buildShareMessage(deaths, timeMs, finishes, championName);
  return `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(GAME_URL)}&quote=${encodeURIComponent(quote)}`;
}

export function buildXShareUrl(
  deaths: number,
  timeMs: number,
  finishes: number,
  championName?: string
): string {
  const text = buildShareMessage(deaths, timeMs, finishes, championName);
  return `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}`;
}

/**
 * Generates a Hill Climb-style 1200x630 victory celebration card PNG data URL.
 * Pure Canvas2D — zero external dependencies, instant download & preview.
 */
export function generateVictoryCardDataUrl(params: {
  deaths: number;
  timeMs: number;
  finishes: number;
  bestTimeMs: number | null;
  theme: ThemeId;
  championName?: string;
}): string {
  if (typeof document === 'undefined') return '';
  const W = 1200;
  const H = 630;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const style =
    params.theme === 'green'
      ? {
          skyTop: '#CBE8BA',
          skyBot: '#94CE88',
          farHill: '#559966',
          midHill: '#2C7046',
          peakHill: '#174A2B',
          sun: '#EBF8DC',
          accent: '#8BD19B',
          ink: '#0E2D1A',
          cardBg: '#F2FCEE',
          saw: '#174A2B',
        }
      : params.theme === 'black'
        ? {
            skyTop: '#101217',
            skyBot: '#212630',
            farHill: '#2B313E',
            midHill: '#1D222B',
            peakHill: '#0A0C10',
            sun: '#F2C94C',
            accent: '#F2C94C',
            ink: '#FFFFFF',
            cardBg: '#181C24',
            saw: '#E04F44',
          }
        : {
            skyTop: '#FFE1B8',
            skyBot: '#FFB47B',
            farHill: '#E07B56',
            midHill: '#C95439',
            peakHill: '#7E2E1E',
            sun: '#FFF3DA',
            accent: '#F2C94C',
            ink: '#3A1912',
            cardBg: '#FFF6EE',
            saw: '#D13B32',
          };

  // Sky gradient (clean stylized arcade sunrise reminiscent of Hill Climb victory poster)
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, style.skyTop);
  grad.addColorStop(1, style.skyBot);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Rising sun disk behind the central peak
  ctx.fillStyle = style.sun;
  ctx.globalAlpha = params.theme === 'black' ? 0.92 : 0.72;
  ctx.beginPath();
  ctx.arc(600, 355, 165, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Far rolling hill silhouette
  ctx.fillStyle = style.farHill;
  ctx.beginPath();
  ctx.moveTo(0, 440);
  ctx.quadraticCurveTo(220, 340, 440, 405);
  ctx.quadraticCurveTo(720, 290, 960, 395);
  ctx.quadraticCurveTo(1090, 350, 1200, 415);
  ctx.lineTo(1200, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Mid hill
  ctx.fillStyle = style.midHill;
  ctx.beginPath();
  ctx.moveTo(0, 480);
  ctx.quadraticCurveTo(180, 410, 380, 455);
  ctx.quadraticCurveTo(600, 260, 820, 445);
  ctx.quadraticCurveTo(1020, 395, 1200, 465);
  ctx.lineTo(1200, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Foreground dramatic peak road curve
  ctx.fillStyle = style.peakHill;
  ctx.beginPath();
  ctx.moveTo(0, 520);
  ctx.quadraticCurveTo(280, 485, 480, 420);
  ctx.quadraticCurveTo(600, 365, 720, 425);
  ctx.quadraticCurveTo(960, 495, 1200, 515);
  ctx.lineTo(1200, H);
  ctx.lineTo(0, H);
  ctx.closePath();
  ctx.fill();

  // Flagpole + Golden Trophy Pennant atop the hill peak
  const peakX = 600;
  const peakY = 392;
  ctx.fillStyle = style.accent;
  ctx.fillRect(peakX - 4, peakY - 122, 8, 126);
  ctx.beginPath();
  ctx.moveTo(peakX + 4, peakY - 120);
  ctx.lineTo(peakX + 76, peakY - 96);
  ctx.lineTo(peakX + 4, peakY - 72);
  ctx.closePath();
  ctx.fill();

  // Hero silhouette celebrating beside the flag with arms raised!
  const hx = peakX - 36;
  const hy = peakY;
  ctx.fillStyle = params.theme === 'black' ? '#FFFFFF' : '#111111';
  // Legs
  ctx.fillRect(hx - 10, hy - 18, 8, 22);
  ctx.fillRect(hx + 4, hy - 18, 8, 22);
  // Torso
  ctx.fillRect(hx - 12, hy - 44, 24, 28);
  // Arms raised in victory!
  ctx.fillRect(hx - 21, hy - 62, 8, 22);
  ctx.fillRect(hx + 13, hy - 62, 8, 22);
  // Head
  ctx.fillRect(hx - 10, hy - 62, 20, 18);

  // Defeated sawblade rolling down the right hillside
  const sx = 768;
  const sy = 442;
  ctx.save();
  ctx.translate(sx, sy);
  ctx.rotate(0.4);
  ctx.fillStyle = style.saw;
  ctx.beginPath();
  const teeth = 12;
  for (let i = 0; i < teeth * 2; i++) {
    const r = i % 2 === 0 ? 34 : 23;
    const a = (i * Math.PI) / teeth;
    const px = Math.cos(a) * r;
    const py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = style.skyTop;
  ctx.beginPath();
  ctx.arc(0, 0, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Crisp top title card badge
  const cleanName = sanitizeChampionName(params.championName);
  const badgeH = cleanName ? 156 : 134;
  ctx.fillStyle = style.cardBg;
  ctx.fillRect(190, 32, 820, badgeH);
  ctx.strokeStyle = style.ink;
  ctx.lineWidth = 6;
  ctx.strokeRect(190, 32, 820, badgeH);

  ctx.textAlign = 'center';
  ctx.fillStyle = style.ink;
  ctx.font = '700 54px "Silkscreen", "Courier New", monospace';
  ctx.fillText('TRY TO WIN', 600, 98);
  if (cleanName) {
    ctx.fillStyle = params.theme === 'black' ? style.accent : style.midHill;
    ctx.font = '700 28px "Silkscreen", "Courier New", monospace';
    ctx.fillText(`CHAMPION: ${cleanName.toUpperCase()}`, 600, 136);
    ctx.fillStyle = style.ink;
    ctx.font = '700 18px "DM Sans", system-ui, sans-serif';
    ctx.fillText('100 / 100 LEVELS CONQUERED  ·  HILLTOP CHAMPION', 600, 169);
  } else {
    ctx.font = '700 22px "DM Sans", system-ui, sans-serif';
    ctx.fillText('100 / 100 LEVELS CONQUERED  ·  HILLTOP CHAMPION', 600, 140);
  }

  // Bottom stat strip sitting cleanly across the foreground hill
  const stats = [
    { label: 'TOTAL DEATHS', value: String(params.deaths) },
    { label: 'CLEAR TIME', value: formatDurationMs(params.timeMs) },
    { label: 'BEST TIME', value: params.bestTimeMs !== null ? formatDurationMs(params.bestTimeMs) : formatDurationMs(params.timeMs) },
    { label: 'FINISHES', value: `#${Math.max(1, params.finishes)}` },
  ];

  const cardW = 225;
  const cardGap = 24;
  const startX = (W - (cardW * 4 + cardGap * 3)) / 2;
  const cardY = 486;
  stats.forEach((st, idx) => {
    const cx = startX + idx * (cardW + cardGap);
    ctx.fillStyle = style.cardBg;
    ctx.fillRect(cx, cardY, cardW, 88);
    ctx.strokeStyle = style.ink;
    ctx.lineWidth = 4;
    ctx.strokeRect(cx, cardY, cardW, 88);
    ctx.fillStyle = style.ink;
    ctx.font = '700 34px "Silkscreen", "Courier New", monospace';
    ctx.fillText(st.value, cx + cardW / 2, cardY + 48);
    ctx.font = '700 14px "DM Sans", system-ui, sans-serif';
    ctx.fillText(st.label, cx + cardW / 2, cardY + 73);
  });

  // Clean bottom credit line
  ctx.fillStyle = '#FFFFFF';
  ctx.font = '600 16px "DM Sans", system-ui, sans-serif';
  ctx.fillText('Developed by Awaiz Azam  ·  awaizazam0.github.io/try-to-win', 600, 608);

  return canvas.toDataURL('image/png');
}
