import { useEffect, useState } from 'react';
import { Check, Copy, Download, Lock, RotateCcw, Settings, Share2, Star, Trophy, X } from 'lucide-react';
import { LEVELS } from '../game/levels';
import {
  buildFacebookShareUrl,
  buildShareMessage,
  buildXShareUrl,
  formatDurationMs,
  generateVictoryCardDataUrl,
  MAX_CHAMPION_NAME_LEN,
  sanitizeChampionName,
} from '../game/shareCard';
import type { HudSnapshot } from '../game/types';
import { formatTime } from './Hud';
import { VictoryFireworks } from './VictoryFireworks';

interface PauseModalProps {
  snap: HudSnapshot;
  onResume: () => void;
  onRestart: () => void;
  onOpenLevels: () => void;
  onOpenSettings: () => void;
  onTitle: () => void;
}

export function PauseModal({
  snap,
  onResume,
  onRestart,
  onOpenLevels,
  onOpenSettings,
  onTitle,
}: PauseModalProps) {
  const pal = snap.palette;
  const isDark = snap.theme === 'black';
  const cardBg = isDark ? '#181C24' : snap.theme === 'green' ? '#EFFAE9' : '#FFF6EE';
  const subSurface = isDark ? '#232834' : '#FFFFFF';
  const ink = isDark ? '#F3F4F6' : pal.tileDark;
  const borderCol = isDark ? '#F2C94C' : pal.tileDark;
  const shadowCol = isDark ? '#000000' : pal.tileDark;

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center px-4 py-3"
      style={{ backgroundColor: 'rgba(12, 10, 10, 0.56)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Game paused"
    >
      <div
        className="flex max-h-full w-full max-w-sm flex-col items-center overflow-y-auto p-5 sm:p-8"
        style={{
          backgroundColor: cardBg,
          border: `4px solid ${borderCol}`,
          boxShadow: `6px 6px 0px ${shadowCol}`,
        }}
      >
        <h2 className="font-pixel text-2xl font-bold uppercase tracking-wide" style={{ color: ink }}>
          Paused
        </h2>

        <p className="mt-1.5 text-sm font-medium tabular-nums" style={{ color: ink }}>
          Level {snap.levelIndex + 1} · {snap.levelName}
        </p>

        <div className="mt-5 grid w-full grid-cols-2 gap-3 text-center">
          <div className="px-3 py-2" style={{ border: `2px solid ${borderCol}`, backgroundColor: subSurface }}>
            <div className="font-pixel text-xl font-bold tabular-nums" style={{ color: ink }}>
              {snap.levelDeaths}
            </div>
            <div className="text-[11px] font-medium uppercase tracking-wide opacity-80" style={{ color: ink }}>
              Level Deaths
            </div>
          </div>
          <div className="px-3 py-2" style={{ border: `2px solid ${borderCol}`, backgroundColor: subSurface }}>
            <div className="font-pixel text-xl font-bold tabular-nums" style={{ color: ink }}>
              {formatTime(snap.runTimeMs)}
            </div>
            <div className="text-[11px] font-medium uppercase tracking-wide opacity-80" style={{ color: ink }}>
              Run Time
            </div>
          </div>
        </div>

        <div className="mt-6 flex w-full flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="font-pixel w-full cursor-pointer py-2.5 text-sm font-bold uppercase tracking-wider transition-transform active:translate-y-0.5"
            style={{
              backgroundColor: isDark ? '#F2C94C' : pal.tile,
              color: isDark ? '#121418' : '#FFFFFF',
              border: `3px solid ${borderCol}`,
              boxShadow: `3px 3px 0px ${shadowCol}`,
            }}
          >
            Resume
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="font-pixel flex w-full cursor-pointer items-center justify-center gap-2 py-2.5 text-sm font-bold uppercase tracking-wider transition-transform active:translate-y-0.5"
            style={{
              backgroundColor: subSurface,
              color: ink,
              border: `3px solid ${borderCol}`,
              boxShadow: `3px 3px 0px ${shadowCol}`,
            }}
          >
            <RotateCcw className="h-4 w-4" strokeWidth={2.5} />
            Restart Level
          </button>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={onOpenLevels}
              className="font-pixel cursor-pointer py-2 text-[11px] font-bold uppercase tracking-wider transition-transform active:translate-y-0.5"
              style={{
                backgroundColor: subSurface,
                color: ink,
                border: `2.5px solid ${borderCol}`,
              }}
            >
              Levels
            </button>
            <button
              type="button"
              onClick={onOpenSettings}
              className="font-pixel flex cursor-pointer items-center justify-center gap-1 py-2 text-[11px] font-bold uppercase tracking-wider transition-transform active:translate-y-0.5"
              style={{
                backgroundColor: subSurface,
                color: ink,
                border: `2.5px solid ${borderCol}`,
              }}
            >
              <Settings className="h-3.5 w-3.5" strokeWidth={2.5} />
              Theme
            </button>
            <button
              type="button"
              onClick={onTitle}
              className="font-pixel cursor-pointer py-2 text-[11px] font-bold uppercase tracking-wider transition-transform active:translate-y-0.5"
              style={{
                backgroundColor: subSurface,
                color: ink,
                border: `2.5px solid ${borderCol}`,
              }}
            >
              Title
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

interface LevelsModalProps {
  snap: HudSnapshot;
  onSelectLevel: (idx: number) => void;
  onClose: () => void;
}

const LEVEL_RANGES = [
  { label: '1–25', start: 0, end: 25 },
  { label: '26–50', start: 25, end: 50 },
  { label: '51–75', start: 50, end: 75 },
  { label: '76–100', start: 75, end: 100 },
];

export function LevelsModal({ snap, onSelectLevel, onClose }: LevelsModalProps) {
  const pal = snap.palette;
  const isDark = snap.theme === 'black';
  const cardBg = isDark ? '#181C24' : snap.theme === 'green' ? '#EFFAE9' : '#FFF6EE';
  const subSurface = isDark ? '#232834' : '#FFFFFF';
  const ink = isDark ? '#F3F4F6' : pal.tileDark;
  const borderCol = isDark ? '#F2C94C' : pal.tileDark;
  const shadowCol = isDark ? '#000000' : pal.tileDark;

  const initialRange = Math.min(3, Math.floor(snap.levelIndex / 25));
  const [rangeIdx, setRangeIdx] = useState(initialRange);
  const activeRange = LEVEL_RANGES[rangeIdx];
  const visibleLevels = LEVELS.slice(activeRange.start, activeRange.end);

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center px-3 py-5 sm:px-4 sm:py-6"
      style={{ backgroundColor: 'rgba(12, 10, 10, 0.56)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Select level"
    >
      <div
        className="flex max-h-full w-full max-w-lg flex-col overflow-hidden p-4 sm:p-6"
        style={{
          backgroundColor: cardBg,
          border: `4px solid ${borderCol}`,
          boxShadow: `6px 6px 0px ${shadowCol}`,
        }}
      >
        <div className="flex items-center justify-between gap-4">
          <h2 className="font-pixel text-xl font-bold uppercase tracking-wide sm:text-2xl" style={{ color: ink }}>
            Levels (100)
          </h2>
          <button
            type="button"
            aria-label="Close levels"
            onClick={onClose}
            className="flex h-9 w-9 cursor-pointer items-center justify-center transition-transform active:translate-y-0.5"
            style={{
              backgroundColor: subSurface,
              color: ink,
              border: `2.5px solid ${borderCol}`,
            }}
          >
            <X className="h-5 w-5" strokeWidth={2.5} />
          </button>
        </div>

        <p className="mt-1 text-xs font-medium tabular-nums sm:text-sm" style={{ color: ink }}>
          {snap.totalStars} / {snap.maxStars} ★ · {snap.completedLevels.length} / {snap.levelCount} cleared · {snap.totalDeaths} deaths
        </p>

        {/* Range tabs for 100 levels */}
        <div className="mt-3 grid grid-cols-4 gap-1.5">
          {LEVEL_RANGES.map((r, i) => {
            const active = i === rangeIdx;
            return (
              <button
                key={r.label}
                type="button"
                aria-pressed={active}
                onClick={() => setRangeIdx(i)}
                className="font-pixel cursor-pointer py-1.5 text-[11px] font-bold uppercase"
                style={{
                  backgroundColor: active ? (isDark ? '#F2C94C' : pal.tile) : subSurface,
                  color: active ? (isDark ? '#121418' : '#FFFFFF') : ink,
                  border: `2px solid ${borderCol}`,
                }}
              >
                {r.label}
              </button>
            );
          })}
        </div>

        <div className="mt-3.5 grid grid-cols-5 gap-2 overflow-y-auto pr-1">
          {visibleLevels.map((lvl) => {
            const unlocked = lvl.index <= snap.highestUnlocked;
            const completed = snap.completedLevels.includes(lvl.index);
            const current = lvl.index === snap.levelIndex && snap.phase === 'playing';
            const best = snap.bestDeaths[lvl.index];
            const stars = snap.levelStars[lvl.index] ?? 0;
            const tag = !unlocked
              ? 'LOCK'
              : completed
                ? `${best ?? 0}d`
                : lvl.difficultyLabel === 'EASY'
                  ? 'EASY'
                  : lvl.difficultyLabel === 'MESSAGE'
                    ? 'MSG'
                    : lvl.difficultyLabel === 'FINALE'
                      ? 'END'
                      : '100%';

            const tileBg = unlocked
              ? isDark
                ? '#262C38'
                : lvl.palette.bg
              : isDark
                ? '#14171D'
                : '#DCD7D0';
            const tileInk = isDark ? (unlocked ? '#F3F4F6' : '#6B7280') : lvl.palette.tileDark;
            const tileBorder = isDark ? (current ? '#F2C94C' : '#4B5563') : lvl.palette.tileDark;

            return (
              <button
                key={lvl.index}
                type="button"
                disabled={!unlocked}
                onClick={() => onSelectLevel(lvl.index)}
                aria-label={unlocked ? `Play Level ${lvl.index + 1}: ${lvl.name}, ${stars} of 3 stars` : `Level ${lvl.index + 1} locked`}
                className="flex flex-col items-center justify-center gap-0.5 px-1 py-2 text-center transition-transform enabled:cursor-pointer enabled:hover:-translate-y-0.5 enabled:active:translate-y-0 disabled:cursor-not-allowed disabled:opacity-50"
                style={{
                  backgroundColor: tileBg,
                  border: `${current ? 3 : 2}px solid ${tileBorder}`,
                  boxShadow: unlocked ? `2px 2px 0px ${isDark ? '#000000' : lvl.palette.tileDark}` : 'none',
                }}
              >
                <span className="font-pixel text-sm font-bold tabular-nums sm:text-base" style={{ color: tileInk }}>
                  {unlocked ? lvl.index + 1 : <Lock className="mx-auto h-3.5 w-3.5" strokeWidth={2.5} />}
                </span>
                {unlocked && (
                  <span className="flex items-center gap-0.5" aria-hidden="true">
                    {[0, 1, 2].map((sIdx) => (
                      <Star
                        key={sIdx}
                        className="h-2.5 w-2.5"
                        strokeWidth={2.4}
                        style={{
                          color: isDark ? '#F2C94C' : lvl.palette.tileDark,
                          fill: sIdx < stars ? '#F2C94C' : 'transparent',
                        }}
                      />
                    ))}
                  </span>
                )}
                <span className="text-[9px] font-bold uppercase tracking-tight" style={{ color: tileInk }}>
                  {tag}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

interface VictoryModalProps {
  snap: HudSnapshot;
  onPlayAgain: () => void;
  onTitle: () => void;
  onSetChampionName?: (name: string) => void;
  onFireworkBurst?: (pitchScale: number) => void;
}

export function VictoryModal({
  snap,
  onPlayAgain,
  onTitle,
  onSetChampionName,
  onFireworkBurst,
}: VictoryModalProps) {
  const pal = snap.palette;
  const isDark = snap.theme === 'black';
  const cardBg = isDark ? '#181C24' : snap.theme === 'green' ? '#EFFAE9' : '#FFF6EE';
  const subSurface = isDark ? '#232834' : '#FFFFFF';
  const ink = isDark ? '#F3F4F6' : pal.tileDark;
  const borderCol = isDark ? '#F2C94C' : pal.tileDark;
  const shadowCol = isDark ? '#000000' : pal.tileDark;

  const [nameInput, setNameInput] = useState<string>(snap.championName);
  const [nameSaved, setNameSaved] = useState(false);
  const [cardUrl, setCardUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const displayName = sanitizeChampionName(nameInput);

  useEffect(() => {
    const url = generateVictoryCardDataUrl({
      deaths: snap.victoryRunDeaths,
      timeMs: snap.victoryRunTimeMs,
      finishes: snap.finishes,
      bestTimeMs: snap.bestTotalTimeMs,
      theme: snap.theme,
      championName: displayName,
    });
    setCardUrl(url);
  }, [snap.victoryRunDeaths, snap.victoryRunTimeMs, snap.finishes, snap.bestTotalTimeMs, snap.theme, displayName]);

  const fbUrl = buildFacebookShareUrl(snap.victoryRunDeaths, snap.victoryRunTimeMs, snap.finishes, displayName);
  const xUrl = buildXShareUrl(snap.victoryRunDeaths, snap.victoryRunTimeMs, snap.finishes, displayName);

  const handleSaveName = () => {
    const clean = sanitizeChampionName(nameInput);
    setNameInput(clean);
    onSetChampionName?.(clean);
    setNameSaved(true);
    setTimeout(() => setNameSaved(false), 1800);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(
        buildShareMessage(snap.victoryRunDeaths, snap.victoryRunTimeMs, snap.finishes, displayName)
      );
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-30 flex items-center justify-center px-3 py-4 sm:px-4"
      style={{ backgroundColor: 'rgba(12, 10, 10, 0.64)' }}
      role="dialog"
      aria-modal="true"
      aria-label="You won!"
    >
      <VictoryFireworks supercharged={snap.superpowerActive} onBurst={onFireworkBurst} />
      <div
        className="relative z-10 flex max-h-full w-full max-w-xl flex-col items-center overflow-y-auto p-5 text-center sm:p-6"
        style={{
          backgroundColor: cardBg,
          border: `4px solid ${borderCol}`,
          boxShadow: `6px 6px 0px ${shadowCol}`,
        }}
      >
        <div className="flex items-center gap-2.5">
          <div
            className="flex h-10 w-10 items-center justify-center"
            style={{
              backgroundColor: pal.tileAccent,
              color: isDark ? '#121418' : pal.tileDark,
              border: `2.5px solid ${borderCol}`,
            }}
          >
            <Trophy className="h-5 w-5" strokeWidth={2.5} />
          </div>
          <div className="text-left">
            <h2 className="font-pixel text-xl font-bold uppercase tracking-wide sm:text-2xl" style={{ color: ink }}>
              {displayName ? `${displayName} · Champion` : 'Hilltop Champion'}
            </h2>
            <p className="text-xs font-medium opacity-85" style={{ color: ink }}>
              {displayName
                ? `${displayName} conquered all ${snap.levelCount} levels!`
                : `All ${snap.levelCount} levels conquered. Enter your name & share!`}
            </p>
          </div>
        </div>

        {/* Champion name entry (updates victory poster & share text live) */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSaveName();
          }}
          className="mt-3.5 flex w-full items-center gap-2"
        >
          <label htmlFor="champion-name-input" className="sr-only">
            Champion name
          </label>
          <input
            id="champion-name-input"
            type="text"
            maxLength={MAX_CHAMPION_NAME_LEN}
            value={nameInput}
            onChange={(e) => {
              setNameInput(e.target.value);
              onSetChampionName?.(e.target.value);
            }}
            placeholder="Enter champion name..."
            className="min-w-0 flex-1 px-3 py-2 text-xs font-semibold outline-none sm:text-sm"
            style={{
              backgroundColor: subSurface,
              color: ink,
              border: `2.5px solid ${borderCol}`,
            }}
          />
          <button
            type="submit"
            className="font-pixel shrink-0 cursor-pointer px-3 py-2 text-[11px] font-bold uppercase transition-transform active:translate-y-0.5"
            style={{
              backgroundColor: nameSaved ? '#16A34A' : isDark ? '#F2C94C' : pal.tile,
              color: nameSaved ? '#FFFFFF' : isDark ? '#121418' : '#FFFFFF',
              border: `2.5px solid ${borderCol}`,
            }}
          >
            {nameSaved ? 'Saved!' : 'Save'}
          </button>
        </form>

        {/* Hill Climb-style victory share card preview */}
        {cardUrl && (
          <div
            className="mt-4 w-full overflow-hidden"
            style={{ border: `3px solid ${borderCol}` }}
          >
            <img
              src={cardUrl}
              alt="try to win Hilltop Champion victory card showing deaths, time, and finishes"
              className="block h-auto w-full"
            />
          </div>
        )}

        {/* Key run stats */}
        <div className="mt-4 grid w-full grid-cols-4 gap-2">
          <div className="px-1.5 py-2" style={{ border: `2px solid ${borderCol}`, backgroundColor: subSurface }}>
            <div className="font-pixel text-sm font-bold tabular-nums sm:text-base" style={{ color: ink }}>
              {snap.victoryRunDeaths}
            </div>
            <div className="text-[9px] font-bold uppercase opacity-80" style={{ color: ink }}>
              Deaths
            </div>
          </div>
          <div className="px-1.5 py-2" style={{ border: `2px solid ${borderCol}`, backgroundColor: subSurface }}>
            <div className="font-pixel text-sm font-bold tabular-nums sm:text-base" style={{ color: ink }}>
              {formatDurationMs(snap.victoryRunTimeMs)}
            </div>
            <div className="text-[9px] font-bold uppercase opacity-80" style={{ color: ink }}>
              Time
            </div>
          </div>
          <div className="px-1.5 py-2" style={{ border: `2px solid ${borderCol}`, backgroundColor: subSurface }}>
            <div className="font-pixel text-sm font-bold tabular-nums sm:text-base" style={{ color: ink }}>
              {snap.bestTotalTimeMs !== null ? formatDurationMs(snap.bestTotalTimeMs) : '--:--'}
            </div>
            <div className="text-[9px] font-bold uppercase opacity-80" style={{ color: ink }}>
              Best
            </div>
          </div>
          <div className="px-1.5 py-2" style={{ border: `2px solid ${borderCol}`, backgroundColor: subSurface }}>
            <div className="font-pixel text-sm font-bold tabular-nums sm:text-base" style={{ color: ink }}>
              #{Math.max(1, snap.finishes)}
            </div>
            <div className="text-[9px] font-bold uppercase opacity-80" style={{ color: ink }}>
              Finishes
            </div>
          </div>
        </div>

        {/* Share buttons: Facebook, X, Copy Link, Download PNG */}
        <div className="mt-4 grid w-full grid-cols-2 gap-2 sm:grid-cols-4">
          <a
            href={fbUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-pixel flex items-center justify-center gap-1.5 py-2 text-[11px] font-bold uppercase text-white transition-transform hover:-translate-y-0.5"
            style={{
              backgroundColor: '#1877F2',
              border: `2.5px solid ${borderCol}`,
            }}
          >
            <Share2 className="h-3.5 w-3.5" />
            Facebook
          </a>
          <a
            href={xUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-pixel flex items-center justify-center gap-1.5 py-2 text-[11px] font-bold uppercase text-white transition-transform hover:-translate-y-0.5"
            style={{
              backgroundColor: '#111111',
              border: `2.5px solid ${borderCol}`,
            }}
          >
            <Share2 className="h-3.5 w-3.5" />
            X
          </a>
          <button
            type="button"
            onClick={handleCopy}
            className="font-pixel flex cursor-pointer items-center justify-center gap-1.5 py-2 text-[11px] font-bold uppercase transition-transform hover:-translate-y-0.5"
            style={{
              backgroundColor: subSurface,
              color: ink,
              border: `2.5px solid ${borderCol}`,
            }}
          >
            {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? 'Copied' : 'Copy'}
          </button>
          {cardUrl ? (
            <a
              href={cardUrl}
              download="try-to-win-champion.png"
              className="font-pixel flex items-center justify-center gap-1.5 py-2 text-[11px] font-bold uppercase transition-transform hover:-translate-y-0.5"
              style={{
                backgroundColor: isDark ? '#F2C94C' : pal.tile,
                color: isDark ? '#121418' : '#FFFFFF',
                border: `2.5px solid ${borderCol}`,
              }}
            >
              <Download className="h-3.5 w-3.5" />
              PNG
            </a>
          ) : (
            <span />
          )}
        </div>

        {/* Recent Run History */}
        {snap.history.length > 0 && (
          <div
            className="mt-4 w-full p-2.5 text-left"
            style={{ backgroundColor: subSurface, border: `2px solid ${borderCol}` }}
          >
            <div className="font-pixel text-[10px] font-bold uppercase tracking-wider opacity-85" style={{ color: ink }}>
              Run History
            </div>
            <div className="mt-1.5 flex max-h-20 flex-col gap-1 overflow-y-auto">
              {snap.history.slice(0, 5).map((entry, idx) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between gap-2 text-[11px] font-medium tabular-nums"
                  style={{ color: ink }}
                >
                  <span className="truncate">
                    Clear #{Math.max(1, snap.finishes - idx)}
                    {entry.championName ? ` · ${entry.championName}` : ''}
                  </span>
                  <span className="shrink-0">
                    {entry.totalDeaths} deaths · {formatDurationMs(entry.totalTimeMs)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mt-4 grid w-full grid-cols-2 gap-2.5">
          <button
            type="button"
            data-start="true"
            onClick={onPlayAgain}
            className="font-pixel cursor-pointer py-2.5 text-sm font-bold uppercase tracking-wider transition-transform active:translate-y-0.5"
            style={{
              backgroundColor: isDark ? '#F2C94C' : pal.tile,
              color: isDark ? '#121418' : '#FFFFFF',
              border: `3px solid ${borderCol}`,
              boxShadow: `3px 3px 0px ${shadowCol}`,
            }}
          >
            Play Again
          </button>
          <button
            type="button"
            onClick={onTitle}
            className="font-pixel cursor-pointer py-2.5 text-sm font-bold uppercase tracking-wider transition-transform active:translate-y-0.5"
            style={{
              backgroundColor: subSurface,
              color: ink,
              border: `3px solid ${borderCol}`,
              boxShadow: `3px 3px 0px ${shadowCol}`,
            }}
          >
            Title Screen
          </button>
        </div>
      </div>
    </div>
  );
}
