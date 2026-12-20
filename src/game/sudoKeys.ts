export type SudoAction =
  | 'immortal'
  | 'counterShield'
  | 'superSpeed'
  | 'skipStage'
  | 'nextLevel'
  | 'prevLevel'
  | 'instantWin'
  | 'unlockAll'
  | 'maxStars'
  | 'warpSummit'
  | 'teleportDoor'
  | 'wipeHazards'
  | 'infiniteJump'
  | 'moonGravity'
  | 'slowMotion'
  | 'flipGravity'
  | 'spinRoom'
  | 'miniSize'
  | 'megaSize'
  | 'resetAll';

export interface SudoKeyEntry {
  action: SudoAction;
  sequence: string;
}

export interface SudoModifiers {
  godMode: boolean;
  counterShield: boolean;
  speedMult: number;
  infiniteJump: boolean;
  moonGravity: boolean;
  slowMo: boolean;
}

export function createDefaultSudoModifiers(): SudoModifiers {
  return {
    godMode: false,
    counterShield: false,
    speedMult: 1,
    infiniteJump: false,
    moonGravity: false,
    slowMo: false,
  };
}

/**
 * Arrow token encoding (maps both directional arrow keys and symbol keys):
 *   ArrowLeft  / Left  / '<' -> '<'
 *   ArrowRight / Right / '>' -> '>'
 *   ArrowUp    / Up    / '^' -> '^'
 *   ArrowDown  / Down  / 'v' -> 'v'
 */
export const SUDO_KEYS: readonly SudoKeyEntry[] = [
  { action: 'immortal', sequence: 'linux<>^' },
  { action: 'counterShield', sequence: 'aba<>^' },
  { action: 'superSpeed', sequence: '313<>^' },
  { action: 'skipStage', sequence: 'skip<>^' },
  { action: 'nextLevel', sequence: 'next<>^' },
  { action: 'prevLevel', sequence: 'last<>^' },
  { action: 'instantWin', sequence: 'win<>^' },
  { action: 'unlockAll', sequence: 'all<>^' },
  { action: 'maxStars', sequence: 'star<>^' },
  { action: 'warpSummit', sequence: 'top<>^' },
  { action: 'teleportDoor', sequence: 'door<>^' },
  { action: 'wipeHazards', sequence: 'kill<>^' },
  { action: 'infiniteJump', sequence: 'fly<>^' },
  { action: 'moonGravity', sequence: 'moon<>^' },
  { action: 'slowMotion', sequence: 'slow<>^' },
  { action: 'flipGravity', sequence: 'flip<>^' },
  { action: 'spinRoom', sequence: 'spin<>^' },
  { action: 'miniSize', sequence: 'mini<>^' },
  { action: 'megaSize', sequence: 'mega<>^' },
  { action: 'resetAll', sequence: 'zero<>^' },
];

interface ParsedEntry {
  action: SudoAction;
  word: string;
}

const PARSED_ENTRIES: readonly ParsedEntry[] = SUDO_KEYS.map((entry) => ({
  action: entry.action,
  word: entry.sequence.slice(0, -3),
})).sort((a, b) => b.word.length - a.word.length);

const MAX_BUFFER_LEN = PARSED_ENTRIES.reduce((max, entry) => Math.max(max, entry.word.length + 1), 10);

const INACTIVITY_TIMEOUT_MS = 10000;

export function normalizeKeyToken(key: string, code?: string): string | null {
  if (key === 'ArrowLeft' || key === 'Left' || key === '←' || code === 'ArrowLeft') return '<';
  if (key === 'ArrowRight' || key === 'Right' || key === '→' || code === 'ArrowRight') return '>';
  if (key === 'ArrowUp' || key === 'Up' || key === '↑' || code === 'ArrowUp') return '^';
  if (key === ' ' || key === 'Spacebar' || key === 'Space' || code === 'Space') return '^';
  if (key === 'ArrowDown' || key === 'Down' || key === '↓' || code === 'ArrowDown') return 'v';
  if (key.length === 1) {
    const lower = key.toLowerCase();
    if (/^[a-z0-9<>^]$/.test(lower)) return lower;
  }
  if (code) {
    const keyMatch = /^Key([A-Z])$/.exec(code);
    if (keyMatch) return keyMatch[1].toLowerCase();
    const digitMatch = /^(?:Digit|Numpad)([0-9])$/.exec(code);
    if (digitMatch) return digitMatch[1];
  }
  return null;
}

export class SudoKeyMatcher {
  private buffer = '';
  private lastInputMs = 0;

  /**
   * Returns true if pressing this hotkey letter (r, p) would complete a prefix
   * of an active sudo word currently being typed, so gameplay hotkeys don't hijack typing.
   */
  shouldSuppressHotkey(key: string, nowMs = Date.now(), code?: string): boolean {
    if (this.lastInputMs > 0 && nowMs - this.lastInputMs > INACTIVITY_TIMEOUT_MS) {
      return false;
    }
    if (!this.buffer) return false;
    const ch = normalizeKeyToken(key, code);
    if (ch !== 'r' && ch !== 'p') return false;
    const candidate = this.buffer + ch;
    for (let i = 0; i < PARSED_ENTRIES.length; i++) {
      const word = PARSED_ENTRIES[i].word;
      // Match when the candidate ends with a 2+ character prefix of a sudo word
      for (let len = 2; len <= Math.min(word.length, candidate.length); len++) {
        if (word.slice(0, len) === candidate.slice(candidate.length - len)) {
          return true;
        }
      }
    }
    return false;
  }

  push(key: string, nowMs = Date.now(), code?: string): SudoAction | null {
    const token = normalizeKeyToken(key, code);
    if (!token) return null;

    if (this.lastInputMs > 0 && nowMs - this.lastInputMs > INACTIVITY_TIMEOUT_MS) {
      this.buffer = '';
    }
    this.lastInputMs = nowMs;

    this.buffer += token;
    if (this.buffer.length > MAX_BUFFER_LEN) {
      this.buffer = this.buffer.slice(this.buffer.length - MAX_BUFFER_LEN);
    }

    // Trigger ANY of the 20 sudo keys on a single directional arrow (< Left, > Right, or ^ Up)
    if (token === '<' || token === '>' || token === '^') {
      const prefix = this.buffer.slice(0, -1);
      for (let i = 0; i < PARSED_ENTRIES.length; i++) {
        const entry = PARSED_ENTRIES[i];
        if (prefix.endsWith(entry.word)) {
          this.buffer = '';
          return entry.action;
        }
      }
    }

    return null;
  }

  reset(): void {
    this.buffer = '';
    this.lastInputMs = 0;
  }
}
