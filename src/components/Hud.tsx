import { Gamepad2, Ghost, Grid2X2, Pause, RotateCcw, Settings, Star, Volume2, VolumeX } from 'lucide-react';
import type { HudSnapshot } from '../game/types';

interface HudProps {
  snap: HudSnapshot;
  isTouchDevice: boolean;
  compactLandscape?: boolean;
  onPause: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onOpenLevels: () => void;
  onOpenSettings: () => void;
  onToggleTouch: () => void;
  onFakeWinTrap: () => void;
}

export function formatTime(ms: number): string {
  const totalSec = Math.floor(ms / 1000);
  const min = Math.floor(totalSec / 60);
  const sec = totalSec % 60;
  return `${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

export function Hud({
  snap,
  isTouchDevice,
  compactLandscape = false,
  onPause,
  onRestart,
  onToggleMute,
  onOpenLevels,
  onOpenSettings,
  onToggleTouch,
  onFakeWinTrap,
}: HudProps) {
  const pal = snap.palette;
  const isDark = snap.theme === 'black';
  const btnBg = isDark ? '#181C24' : snap.theme === 'green' ? '#EFFAE9' : '#FFF6EE';
  const btnInk = isDark ? '#F3F4F6' : pal.tileDark;
  const btnBorder = isDark ? '#F2C94C' : pal.tileDark;

  const btnStyle: React.CSSProperties = {
    backgroundColor: btnBg,
    color: btnInk,
    border: `2.5px solid ${btnBorder}`,
    boxShadow: `2px 2px 0px ${isDark ? '#000000' : pal.tileDark}`,
  };

  const pct = Math.max(1, Math.min(100, ((snap.levelIndex + 1) / Math.max(1, snap.levelCount)) * 100));
  const levelEarnedStars = snap.levelStars[snap.levelIndex] ?? 0;
  const diffText =
    snap.levelDifficulty === 'EASY'
      ? 'EASY'
      : snap.levelDifficulty === 'MESSAGE'
        ? 'MESSAGE'
        : snap.levelDifficulty === 'FINALE'
          ? 'FINALE'
          : '100% DIFF';

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-10 flex flex-col justify-between ${
        compactLandscape ? 'px-3 py-1.5' : 'p-2 sm:p-3.5'
      }`}
    >
      <div className="flex w-full items-start justify-between gap-2">
        {/* Top-left compact utility controls (Pause, Restart, Mute) */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause game"
            onClick={(e) => {
              e.currentTarget.blur();
              onPause();
            }}
            className="flex h-8 w-8 cursor-pointer items-center justify-center transition-transform active:translate-y-0.5 sm:h-10 sm:w-10"
            style={btnStyle}
          >
            <Pause className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.5} />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Restart level"
            onClick={(e) => {
              e.currentTarget.blur();
              onRestart();
            }}
            className="flex h-8 w-8 cursor-pointer items-center justify-center transition-transform active:translate-y-0.5 sm:h-10 sm:w-10"
            style={btnStyle}
          >
            <RotateCcw className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.5} />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={snap.muted ? 'Unmute audio' : 'Mute audio'}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            className="flex h-8 w-8 cursor-pointer items-center justify-center transition-transform active:translate-y-0.5 sm:h-10 sm:w-10"
            style={btnStyle}
          >
            {snap.muted ? (
              <VolumeX className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.5} />
            ) : (
              <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.5} />
            )}
          </button>
        </div>

        {/* Top-center compact progress bar, 3 stage stars & tabular metadata */}
        <div className="flex min-w-0 flex-1 flex-col items-center gap-1 pt-0.5">
          <div className="flex w-full items-center justify-center gap-2">
            <div
              className="relative h-2.5 w-full max-w-[130px] overflow-hidden sm:h-3 sm:max-w-[220px]"
              aria-label={`Progress ${snap.levelIndex + 1} of ${snap.levelCount}`}
              style={{
                backgroundColor: isDark ? '#232834' : 'rgba(255,255,255,0.55)',
                border: `2px solid ${btnBorder}`,
              }}
            >
              <div
                className="h-full transition-[width] duration-200"
                style={{
                  width: `${pct}%`,
                  backgroundColor: isDark ? '#F2C94C' : pal.tile,
                }}
              />
            </div>

            <div className="flex items-center gap-0.5" aria-label={`${levelEarnedStars} of 3 stars earned`}>
              {[0, 1, 2].map((i) => {
                const earned = i < levelEarnedStars;
                return (
                  <Star
                    key={i}
                    className="h-3.5 w-3.5 sm:h-4 sm:w-4"
                    strokeWidth={2.4}
                    style={{
                      color: isDark ? '#F2C94C' : pal.tileDark,
                      fill: earned ? '#F2C94C' : 'transparent',
                    }}
                  />
                );
              })}
            </div>
          </div>

          <div
            className="font-pixel flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 whitespace-nowrap px-1 text-[10px] font-bold leading-snug tabular-nums sm:gap-x-2 sm:text-xs"
            style={{ color: isDark ? '#F3F4F6' : pal.uiText }}
          >
            <span>
              {snap.gameMode === 'chaos' && snap.chaosLevelLabel
                ? snap.chaosLevelLabel
                : `L${snap.levelIndex + 1}·S${snap.stageIndex + 1}/${snap.stageCount}`}
            </span>
            {snap.gameMode !== 'normal' && (
              <>
                <span aria-hidden="true">·</span>
                <span
                  style={{
                    color: snap.gameMode === 'chaos' ? '#A855F7' : '#DC2626',
                  }}
                >
                  {snap.gameMode === 'chaos' ? 'CHAOS' : 'LEGEND'}
                </span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span
              title={snap.hardnessTitle}
              style={{
                color:
                  snap.levelDifficulty === 'BRUTAL'
                    ? isDark
                      ? '#F87171'
                      : '#B91C1C'
                    : isDark
                      ? '#F2C94C'
                      : pal.tile,
              }}
            >
              {snap.hardnessPct}% {diffText}
            </span>
            {snap.invertedActive && (
              <>
                <span aria-hidden="true">·</span>
                <span style={{ color: '#DC2626' }}>⇄ INV</span>
              </>
            )}
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">
              {snap.levelDeaths} {snap.levelDeaths === 1 ? 'DEATH' : 'DEATHS'}
            </span>
            <span aria-hidden="true" className="hidden md:inline">·</span>
            <span className="hidden md:inline">{formatTime(snap.runTimeMs)}</span>
            {snap.ghostEnabled && snap.hasGhost && snap.ghostDurationMs !== null && (
              <>
                <span aria-hidden="true" className="hidden sm:inline">·</span>
                <span
                  className="hidden items-center gap-0.5 sm:inline-flex"
                  aria-label={
                    snap.ghostCompleted
                      ? `Ghost personal best ${(snap.ghostDurationMs / 1000).toFixed(1)} seconds`
                      : `Best attempt ghost ${(snap.ghostDurationMs / 1000).toFixed(1)} seconds`
                  }
                  style={{ color: snap.ghostCompleted ? (isDark ? '#F2C94C' : '#B45309') : isDark ? '#93C5FD' : pal.tile }}
                >
                  <Ghost className="h-3 w-3 shrink-0" strokeWidth={2.5} />
                  {snap.ghostCompleted ? 'PB' : 'BEST'} {(snap.ghostDurationMs / 1000).toFixed(1)}s
                </span>
              </>
            )}
          </div>

          {snap.gameMode === 'chaos' && (
            <div
              className="flex w-full max-w-[180px] items-center gap-1.5 sm:max-w-[230px]"
              aria-label={`Danger health ${snap.chaosHealthPct}%`}
            >
              <div
                className="relative h-2 flex-1 overflow-hidden"
                style={{
                  backgroundColor: isDark ? '#232834' : 'rgba(255,255,255,0.65)',
                  border: `1.5px solid ${btnBorder}`,
                }}
              >
                <div
                  className="h-full transition-[width] duration-150"
                  style={{
                    width: `${Math.max(0, Math.min(100, snap.chaosHealthPct))}%`,
                    backgroundColor: snap.chaosHealthPct >= 75 ? '#DC2626' : '#9333EA',
                  }}
                />
              </div>
              <span
                className="font-pixel shrink-0 text-[9px] font-bold tabular-nums"
                style={{ color: snap.chaosHealthPct >= 75 ? '#DC2626' : isDark ? '#E9D5FF' : '#6B21A8' }}
              >
                {snap.chaosHealthPct}%
              </span>
            </div>
          )}
        </div>

        {/* Top-right level picker, settings gear & optional desktop touch-pad toggle */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          {!isTouchDevice && (
            <button
              type="button"
              tabIndex={-1}
              aria-label="Toggle touch controls"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleTouch();
              }}
              className="hidden h-10 w-10 cursor-pointer items-center justify-center transition-transform active:translate-y-0.5 md:flex"
              style={{
                ...btnStyle,
                opacity: snap.showTouchControls ? 1 : 0.78,
              }}
            >
              <Gamepad2 className="h-5 w-5" strokeWidth={2.5} />
            </button>
          )}
          <button
            type="button"
            tabIndex={-1}
            aria-label="Open level select"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenLevels();
            }}
            className="flex h-8 w-8 cursor-pointer items-center justify-center transition-transform active:translate-y-0.5 sm:h-10 sm:w-10"
            style={btnStyle}
          >
            <Grid2X2 className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.5} />
          </button>
          <button
            type="button"
            tabIndex={-1}
            aria-label="Open settings"
            onClick={(e) => {
              e.currentTarget.blur();
              onOpenSettings();
            }}
            className="flex h-8 w-8 cursor-pointer items-center justify-center transition-transform active:translate-y-0.5 sm:h-10 sm:w-10"
            style={btnStyle}
          >
            <Settings className="h-4 w-4 sm:h-5 sm:w-5" strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Subtle deadpan troll quip banner (positioned high, never blocking central action) */}
      {snap.quipText && (
        <div
          className={`pointer-events-none fixed left-1/2 -translate-x-1/2 ${
            compactLandscape ? 'top-12' : 'top-16 sm:top-20'
          }`}
        >
          <div
            className="font-pixel whitespace-nowrap px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider sm:text-sm"
            style={{
              backgroundColor: isDark ? '#F2C94C' : pal.tileDark,
              color: isDark ? '#121418' : '#FFFFFF',
            }}
          >
            {snap.quipText}
          </div>
        </div>
      )}

      {/* Chaos desynced fake GAME OVER flash on stage clear */}
      {snap.chaosFakeGameOver && (
        <div className="pointer-events-none fixed inset-0 z-30 flex items-center justify-center bg-red-950/35">
          <div
            className="font-pixel px-6 py-3 text-2xl font-bold uppercase tracking-widest text-white sm:text-4xl"
            style={{
              backgroundColor: '#DC2626',
              border: '4px solid #111827',
              boxShadow: '6px 6px 0px #111827',
            }}
          >
            GAME OVER
          </div>
        </div>
      )}

      {/* Chaos bait "YOU WIN!" trap popup */}
      {snap.chaosFakeWinOpen && (
        <div className="pointer-events-auto fixed left-1/2 top-1/2 z-40 w-[260px] -translate-x-1/2 -translate-y-1/2 p-4 text-center sm:w-[300px]"
          style={{
            backgroundColor: isDark ? '#181C24' : '#FFFBEB',
            border: '4px solid #9333EA',
            boxShadow: '6px 6px 0px #111827',
          }}
        >
          <p className="font-pixel text-base font-bold uppercase tracking-wider" style={{ color: '#9333EA' }}>
            YOU WIN!
          </p>
          <p className="mt-1 text-xs font-medium" style={{ color: btnInk }}>
            Bonus stage cleared! Tap below to collect your trophy.
          </p>
          <button
            type="button"
            onClick={onFakeWinTrap}
            className="font-pixel mt-3 w-full cursor-pointer py-2 text-xs font-bold uppercase text-white transition-transform active:translate-y-0.5"
            style={{
              backgroundColor: '#16A34A',
              border: `2.5px solid ${btnBorder}`,
              boxShadow: '3px 3px 0px #111827',
            }}
          >
            Claim Trophy
          </button>
        </div>
      )}
    </div>
  );
}
