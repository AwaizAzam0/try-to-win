import { sanitizeGameMode, type GameMode } from './chaos';
import { LEVELS } from './levels';
import { sanitizeChampionName } from './shareCard';
import { sanitizePlayerColor, sanitizePlayerSkin, type PlayerSkinId } from './skins';
import type { RunHistoryEntry, SaveData, ThemeId } from './types';

export const STORAGE_KEY = 'try_to_win_save_v3';
const LEGACY_STORAGE_KEY = 'try_to_win_save_v2';
export const COOKIE_KEY = 'try_to_win_save';
const COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 365; // 1 year
const STAGES_PER_LEVEL = 3;

const DEFAULT_SAVE: SaveData = {
  highestUnlocked: 0,
  currentLevel: 0,
  currentStage: 0,
  completedLevels: [],
  bestDeaths: {},
  levelStars: {},
  bestTotalTimeMs: null,
  runTimeMs: 0,
  runDeaths: 0,
  updatedAt: 0,
  totalDeaths: 0,
  finishes: 0,
  history: [],
  muted: false,
  showTouchControls: null,
  theme: 'classic',
  ghostEnabled: true,
  playerSkin: 'classic',
  playerColor: null,
  championName: '',
  gameMode: 'normal',
};

function clampLevel(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(LEVELS.length - 1, Math.floor(val)));
}

function clampStage(val: unknown): number {
  if (typeof val !== 'number' || !Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(STAGES_PER_LEVEL - 1, Math.floor(val)));
}

function sanitizeTheme(raw: unknown): ThemeId {
  if (raw === 'green' || raw === 'black' || raw === 'classic') return raw;
  return 'classic';
}

function sanitizeHistory(raw: unknown): RunHistoryEntry[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is RunHistoryEntry => {
      return (
        Boolean(entry) &&
        typeof entry === 'object' &&
        typeof (entry as RunHistoryEntry).id === 'string' &&
        typeof (entry as RunHistoryEntry).completedAt === 'string' &&
        typeof (entry as RunHistoryEntry).totalDeaths === 'number' &&
        typeof (entry as RunHistoryEntry).totalTimeMs === 'number'
      );
    })
    .map((entry) => {
      const cleanName = sanitizeChampionName(entry.championName);
      return cleanName ? { ...entry, championName: cleanName } : { ...entry, championName: undefined };
    })
    .slice(0, 12);
}

function sanitizeStars(raw: unknown): Record<number, number> {
  const out: Record<number, number> = {};
  if (!raw || typeof raw !== 'object') return out;
  for (const [k, v] of Object.entries(raw as Record<number | string, unknown>)) {
    const idx = Number(k);
    if (Number.isInteger(idx) && idx >= 0 && idx < LEVELS.length && typeof v === 'number') {
      const clamped = Math.max(0, Math.min(3, Math.floor(v)));
      if (clamped > 0) out[idx] = clamped;
    }
  }
  return out;
}

/** Pack 100 level star counts into a compact 100-char digit string ('0'..'3') for cookie storage */
export function packStarsString(levelStars: Record<number, number>, count = LEVELS.length): string {
  let str = '';
  for (let i = 0; i < count; i++) {
    const s = Math.max(0, Math.min(3, Math.floor(levelStars[i] ?? 0)));
    str += String(s);
  }
  return str;
}

export function unpackStarsString(packed: string): Record<number, number> {
  const out: Record<number, number> = {};
  const len = Math.min(packed.length, LEVELS.length);
  for (let i = 0; i < len; i++) {
    const s = parseInt(packed[i], 10);
    if (s >= 1 && s <= 3) out[i] = s;
  }
  return out;
}

export function countTotalStars(levelStars: Record<number, number>): number {
  let total = 0;
  for (let i = 0; i < LEVELS.length; i++) {
    total += Math.max(0, Math.min(3, Math.floor(levelStars[i] ?? 0)));
  }
  return total;
}

interface CompactCookieSave {
  u: number; // highestUnlocked
  cl?: number; // currentLevel
  cs?: number; // currentStage
  d: number; // totalDeaths
  f: number; // finishes
  b: number | null; // bestTotalTimeMs
  rt?: number; // runTimeMs
  rd?: number; // runDeaths
  ts?: number; // updatedAt
  m: number; // muted (0 | 1)
  tc: number; // touchControls (-1 auto, 0 off, 1 on)
  t: ThemeId;
  s: string; // packed stars string (0..3 per level)
  g?: number; // ghostEnabled (0 | 1)
  sk?: PlayerSkinId; // playerSkin
  pc?: string; // playerColor hex (e.g. #DC2626)
  cn?: string; // championName
  gm?: GameMode; // gameMode
}

export function encodeCookieSave(data: SaveData): string {
  const compact: CompactCookieSave = {
    u: clampLevel(data.highestUnlocked),
    cl: clampLevel(data.currentLevel),
    cs: clampStage(data.currentStage),
    d: Math.max(0, Math.floor(data.totalDeaths)),
    f: Math.max(0, Math.floor(data.finishes)),
    b: data.bestTotalTimeMs,
    rt: Math.max(0, Math.round(data.runTimeMs)),
    rd: Math.max(0, Math.floor(data.runDeaths)),
    ts: Math.max(0, Math.floor(data.updatedAt)),
    m: data.muted ? 1 : 0,
    tc: data.showTouchControls === null ? -1 : data.showTouchControls ? 1 : 0,
    t: data.theme,
    s: packStarsString(data.levelStars),
    g: data.ghostEnabled ? 1 : 0,
    sk: data.playerSkin,
    ...(data.playerColor ? { pc: data.playerColor } : {}),
    ...(data.championName ? { cn: sanitizeChampionName(data.championName) } : {}),
    gm: data.gameMode,
  };
  return encodeURIComponent(JSON.stringify(compact));
}

export function decodeCookieSave(encoded: string): Partial<SaveData> | null {
  try {
    const parsed = JSON.parse(decodeURIComponent(encoded)) as Partial<CompactCookieSave>;
    if (!parsed || typeof parsed !== 'object') return null;
    const levelStars = typeof parsed.s === 'string' ? unpackStarsString(parsed.s) : {};
    const completedLevels: number[] = [];
    for (const [k, v] of Object.entries(levelStars)) {
      if (v >= 3) completedLevels.push(Number(k));
    }
    const highestUnlocked = clampLevel(parsed.u);
    const hasCurrentLevel = typeof parsed.cl === 'number' && Number.isFinite(parsed.cl);
    const currentLevel = hasCurrentLevel ? clampLevel(parsed.cl) : highestUnlocked;
    const currentStage =
      typeof parsed.cs === 'number' && Number.isFinite(parsed.cs) ? clampStage(parsed.cs) : 0;

    return {
      highestUnlocked,
      currentLevel,
      currentStage,
      totalDeaths: typeof parsed.d === 'number' ? Math.max(0, parsed.d) : 0,
      finishes: typeof parsed.f === 'number' ? Math.max(0, parsed.f) : 0,
      bestTotalTimeMs: typeof parsed.b === 'number' ? parsed.b : null,
      runTimeMs: typeof parsed.rt === 'number' && Number.isFinite(parsed.rt) ? Math.max(0, parsed.rt) : 0,
      runDeaths: typeof parsed.rd === 'number' && Number.isFinite(parsed.rd) ? Math.max(0, Math.floor(parsed.rd)) : 0,
      updatedAt: typeof parsed.ts === 'number' && Number.isFinite(parsed.ts) ? Math.max(0, parsed.ts) : 0,
      muted: parsed.m === 1,
      showTouchControls: parsed.tc === 1 ? true : parsed.tc === 0 ? false : null,
      theme: sanitizeTheme(parsed.t),
      ghostEnabled: parsed.g === 0 ? false : true,
      playerSkin: sanitizePlayerSkin(parsed.sk),
      playerColor: sanitizePlayerColor(parsed.pc),
      championName: sanitizeChampionName(parsed.cn),
      gameMode: sanitizeGameMode(parsed.gm),
      levelStars,
      completedLevels,
    };
  } catch {
    return null;
  }
}

function readCookieValue(name: string): string | null {
  if (typeof document === 'undefined' || !document.cookie) return null;
  const parts = document.cookie.split(';');
  const prefix = `${name}=`;
  for (const part of parts) {
    const trimmed = part.trim();
    if (trimmed.startsWith(prefix)) {
      return trimmed.slice(prefix.length);
    }
  }
  return null;
}

function writeCookie(name: string, value: string): void {
  if (typeof document === 'undefined') return;
  try {
    const expires = new Date(Date.now() + COOKIE_MAX_AGE_SEC * 1000).toUTCString();
    const isHttps = typeof window !== 'undefined' && window.location?.protocol === 'https:';
    const sameSite = isHttps ? 'SameSite=None; Secure' : 'SameSite=Lax';
    document.cookie = `${name}=${value}; expires=${expires}; max-age=${COOKIE_MAX_AGE_SEC}; path=/; ${sameSite}`;
  } catch {
    // Ignore cookie errors in restricted contexts
  }
}

function sanitizeLocalSave(parsed: Partial<SaveData>): SaveData {
  const levelStars = sanitizeStars(parsed.levelStars);
  const completedRaw = Array.isArray(parsed.completedLevels)
    ? parsed.completedLevels.filter((n) => typeof n === 'number' && n >= 0 && n < LEVELS.length)
    : [];
  // Ensure legacy completed levels without star counts are awarded 3 stars on migration
  for (const lvlIdx of completedRaw) {
    if (!levelStars[lvlIdx]) levelStars[lvlIdx] = 3;
  }
  const highestUnlocked = clampLevel(parsed.highestUnlocked);
  const hasCurrentLevel = typeof parsed.currentLevel === 'number' && Number.isFinite(parsed.currentLevel);
  const currentLevel = hasCurrentLevel ? clampLevel(parsed.currentLevel) : highestUnlocked;
  const currentStage = clampStage(parsed.currentStage);

  return {
    highestUnlocked,
    currentLevel,
    currentStage,
    completedLevels: completedRaw,
    bestDeaths: parsed.bestDeaths && typeof parsed.bestDeaths === 'object' ? parsed.bestDeaths : {},
    levelStars,
    bestTotalTimeMs: typeof parsed.bestTotalTimeMs === 'number' ? parsed.bestTotalTimeMs : null,
    runTimeMs:
      typeof parsed.runTimeMs === 'number' && Number.isFinite(parsed.runTimeMs)
        ? Math.max(0, parsed.runTimeMs)
        : 0,
    runDeaths:
      typeof parsed.runDeaths === 'number' && Number.isFinite(parsed.runDeaths)
        ? Math.max(0, Math.floor(parsed.runDeaths))
        : 0,
    updatedAt:
      typeof parsed.updatedAt === 'number' && Number.isFinite(parsed.updatedAt)
        ? Math.max(0, parsed.updatedAt)
        : 0,
    totalDeaths: typeof parsed.totalDeaths === 'number' ? Math.max(0, parsed.totalDeaths) : 0,
    finishes: typeof parsed.finishes === 'number' ? Math.max(0, parsed.finishes) : 0,
    history: sanitizeHistory(parsed.history),
    muted: Boolean(parsed.muted),
    showTouchControls: typeof parsed.showTouchControls === 'boolean' ? parsed.showTouchControls : null,
    theme: sanitizeTheme(parsed.theme),
    ghostEnabled: typeof parsed.ghostEnabled === 'boolean' ? parsed.ghostEnabled : true,
    playerSkin: sanitizePlayerSkin(parsed.playerSkin),
    playerColor: sanitizePlayerColor(parsed.playerColor),
    championName: sanitizeChampionName(parsed.championName),
    gameMode: sanitizeGameMode(parsed.gameMode),
  };
}

export function mergeSaves(primary: SaveData, backup: Partial<SaveData>): SaveData {
  const mergedStars: Record<number, number> = { ...primary.levelStars };
  if (backup.levelStars) {
    for (const [k, v] of Object.entries(backup.levelStars)) {
      const idx = Number(k);
      mergedStars[idx] = Math.max(mergedStars[idx] ?? 0, Math.max(0, Math.min(3, v)));
    }
  }
  const completedSet = new Set<number>(primary.completedLevels);
  for (const [k, v] of Object.entries(mergedStars)) {
    if (v >= 3) completedSet.add(Number(k));
  }
  if (backup.completedLevels) {
    for (const c of backup.completedLevels) completedSet.add(c);
  }
  const bestTimeCandidates = [primary.bestTotalTimeMs, backup.bestTotalTimeMs].filter(
    (x): x is number => typeof x === 'number' && x >= 0
  );
  const highestUnlocked = Math.max(primary.highestUnlocked, backup.highestUnlocked ?? 0);

  const primaryTs = primary.updatedAt ?? 0;
  const backupTs = backup.updatedAt ?? 0;
  const useBackupResume =
    backupTs > primaryTs ||
    (backupTs === primaryTs &&
      ((backup.currentLevel ?? 0) > primary.currentLevel ||
        ((backup.currentLevel ?? 0) === primary.currentLevel &&
          (backup.currentStage ?? 0) > primary.currentStage)));

  const currentLevel = clampLevel(
    Math.min(
      highestUnlocked,
      useBackupResume ? (backup.currentLevel ?? highestUnlocked) : primary.currentLevel
    )
  );
  const currentStage = clampStage(
    useBackupResume ? (backup.currentStage ?? 0) : primary.currentStage
  );

  return {
    highestUnlocked,
    currentLevel,
    currentStage,
    completedLevels: Array.from(completedSet).sort((a, b) => a - b),
    bestDeaths: primary.bestDeaths,
    levelStars: mergedStars,
    bestTotalTimeMs: bestTimeCandidates.length > 0 ? Math.min(...bestTimeCandidates) : null,
    runTimeMs: useBackupResume ? Math.max(0, backup.runTimeMs ?? primary.runTimeMs) : primary.runTimeMs,
    runDeaths: useBackupResume ? Math.max(0, backup.runDeaths ?? primary.runDeaths) : primary.runDeaths,
    updatedAt: Math.max(primaryTs, backupTs),
    totalDeaths: Math.max(primary.totalDeaths, backup.totalDeaths ?? 0),
    finishes: Math.max(primary.finishes, backup.finishes ?? 0),
    history: primary.history,
    muted: primary.muted,
    showTouchControls: primary.showTouchControls,
    theme: primary.theme,
    ghostEnabled: primary.ghostEnabled,
    playerSkin: primary.playerSkin,
    playerColor: primary.playerColor,
    championName: primary.championName || sanitizeChampionName(backup.championName),
    gameMode: primary.gameMode,
  };
}

export function loadSave(): SaveData {
  let localSave: SaveData | null = null;
  let cookieSave: Partial<SaveData> | null = null;
  let hadV3Local = false;

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const v3Raw = window.localStorage.getItem(STORAGE_KEY);
      hadV3Local = Boolean(v3Raw);
      const raw = v3Raw ?? window.localStorage.getItem(LEGACY_STORAGE_KEY);
      if (raw) {
        localSave = sanitizeLocalSave(JSON.parse(raw) as Partial<SaveData>);
      }
    }
  } catch {
    localSave = null;
  }

  try {
    const rawCookie = readCookieValue(COOKIE_KEY);
    if (rawCookie) {
      cookieSave = decodeCookieSave(rawCookie);
    }
  } catch {
    cookieSave = null;
  }

  let result: SaveData;
  if (localSave && cookieSave) {
    result = mergeSaves(localSave, cookieSave);
  } else if (localSave) {
    result = localSave;
  } else if (cookieSave) {
    result = mergeSaves({ ...DEFAULT_SAVE }, cookieSave);
  } else {
    return { ...DEFAULT_SAVE };
  }

  // Self-heal: if either localStorage or cookie was missing/older, immediately sync both stores
  if (!hadV3Local || !cookieSave) {
    persistSave(result);
  }

  return result;
}

export function persistSave(data: SaveData): void {
  const stamped: SaveData = {
    ...data,
    highestUnlocked: clampLevel(data.highestUnlocked),
    currentLevel: clampLevel(data.currentLevel),
    currentStage: clampStage(data.currentStage),
    updatedAt: Date.now(),
  };

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(stamped));
    }
  } catch {
    // Ignore quota or private-mode errors
  }

  // Mirror compact save into persistent browser cookie so progress survives even if one storage clears
  writeCookie(COOKIE_KEY, encodeCookieSave(stamped));
}

export function createResetSave(prev: SaveData): SaveData {
  return {
    ...DEFAULT_SAVE,
    completedLevels: [],
    bestDeaths: {},
    levelStars: {},
    history: [],
    muted: prev.muted,
    showTouchControls: prev.showTouchControls,
    theme: prev.theme,
    ghostEnabled: prev.ghostEnabled,
    playerSkin: prev.playerSkin,
    playerColor: prev.playerColor,
    championName: prev.championName,
    gameMode: prev.gameMode,
    updatedAt: Date.now(),
  };
}

export function persistResetSave(data: SaveData): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(LEGACY_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
  persistSave(data);
}
