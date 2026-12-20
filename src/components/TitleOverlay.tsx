import { Settings } from 'lucide-react';
import { GAME_MODES, type GameMode } from '../game/chaos';
import type { Palette, ThemeId } from '../game/types';

interface TitleOverlayProps {
  palette: Palette;
  theme: ThemeId;
  gameMode: GameMode;
  compactLandscape?: boolean;
  resumeLevel?: number;
  resumeStage?: number;
  totalStars?: number;
  hasSavedProgress?: boolean;
  onStart: () => void;
  onSetGameMode: (mode: GameMode) => void;
  onOpenLevels: () => void;
  onOpenSettings: () => void;
}

export function TitleOverlay({
  palette,
  theme,
  gameMode,
  compactLandscape = false,
  resumeLevel = 1,
  resumeStage = 1,
  totalStars = 0,
  hasSavedProgress = false,
  onStart,
  onSetGameMode,
  onOpenLevels,
  onOpenSettings,
}: TitleOverlayProps) {
  const isDark = theme === 'black';
  const cardBg = isDark ? '#181C24' : theme === 'green' ? '#EFFAE9' : '#FFF6EE';
  const ink = isDark ? '#F3F4F6' : palette.tileDark;
  const borderCol = isDark ? '#F2C94C' : palette.tileDark;
  const secondaryBg = isDark ? '#232834' : '#FFFFFF';
  const shadowCol = isDark ? '#000000' : palette.tileDark;

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-20 flex flex-col items-center justify-between px-4 ${
        compactLandscape ? 'py-2.5' : 'py-6 sm:py-8'
      }`}
    >
      {/* Top-right Settings gear button */}
      <div className="pointer-events-auto flex w-full justify-end">
        <button
          type="button"
          aria-label="Open settings"
          onClick={onOpenSettings}
          className={`flex cursor-pointer items-center justify-center transition-transform hover:-translate-y-0.5 active:translate-y-0.5 ${
            compactLandscape ? 'h-9 w-9' : 'h-10 w-10'
          }`}
          style={{
            backgroundColor: cardBg,
            color: ink,
            border: `3px solid ${borderCol}`,
            boxShadow: `3px 3px 0px ${shadowCol}`,
          }}
        >
          <Settings className="h-5 w-5" strokeWidth={2.5} />
        </button>
      </div>

      {/* Center calm negative-space lockup — keeps hero & saws visible underneath */}
      <div className={`flex flex-1 flex-col items-center justify-center ${compactLandscape ? 'pb-1' : 'pb-6 sm:pb-8'}`}>
        <div
          className={`flex flex-col items-center ${
            compactLandscape ? 'px-6 py-3' : 'px-6 py-5 sm:px-10 sm:py-7'
          }`}
          style={{
            backgroundColor: cardBg,
            border: `4px solid ${borderCol}`,
            boxShadow: `6px 6px 0px ${shadowCol}`,
          }}
        >
          {/* Bespoke inline SVG title emblem matching the game's retro pixel aesthetic */}
          <svg
            viewBox="0 0 468 96"
            className={`h-auto ${compactLandscape ? 'w-[250px]' : 'w-[264px] sm:w-[390px] md:w-[448px]'}`}
            role="img"
            aria-label="try to win"
          >
            {/* Decorative flanking mini saw silhouettes with generous breathing room */}
            <g transform="translate(20, 46)">
              <path
                d="M0,-13 L3.5,-8.5 L9,-9 L8.5,-3.5 L13,0 L8.5,3.5 L9,9 L3.5,8.5 L0,13 L-3.5,8.5 L-9,9 L-8.5,3.5 L-13,0 L-8.5,-3.5 L-9,-9 L-3.5,-8.5 Z"
                fill={palette.saw}
              />
              <circle cx="0" cy="0" r="3.2" fill={cardBg} />
            </g>
            <g transform="translate(448, 46)">
              <path
                d="M0,-13 L3.5,-8.5 L9,-9 L8.5,-3.5 L13,0 L8.5,3.5 L9,9 L3.5,8.5 L0,13 L-3.5,8.5 L-9,9 L-8.5,3.5 L-13,0 L-8.5,-3.5 L-9,-9 L-3.5,-8.5 Z"
                fill={palette.saw}
              />
              <circle cx="0" cy="0" r="3.2" fill={cardBg} />
            </g>
            {/* Hard shadow text layer */}
            <text
              x="237"
              y="60"
              textAnchor="middle"
              fill={palette.tileAccent}
              style={{
                fontFamily: "'Silkscreen', monospace",
                fontWeight: 700,
                fontSize: '40px',
                letterSpacing: '0.02em',
              }}
            >
              try to win
            </text>
            {/* Primary display wordmark */}
            <text
              x="234"
              y="57"
              textAnchor="middle"
              fill={ink}
              style={{
                fontFamily: "'Silkscreen', monospace",
                fontWeight: 700,
                fontSize: '40px',
                letterSpacing: '0.02em',
              }}
            >
              try to win
            </text>
            {/* Subtle underline bar matching level platform geometry */}
            <rect x="68" y="72" width="332" height="5" fill={isDark ? '#F2C94C' : palette.tile} />
          </svg>

          <p
            className={`font-pixel font-bold uppercase tracking-widest opacity-80 ${
              compactLandscape ? 'mt-1 text-[10px]' : 'mt-2 text-[11px]'
            }`}
            style={{ color: ink }}
          >
            {hasSavedProgress
              ? `Saved · Level ${resumeLevel} · Stage ${resumeStage} · ${totalStars}★`
              : '100 Levels · 3 Stages · 300 Stars'}
          </p>

          <div
            className={`pointer-events-auto flex items-center justify-center gap-1.5 ${
              compactLandscape ? 'mt-2' : 'mt-3'
            }`}
            role="group"
            aria-label="Game mode"
          >
            {GAME_MODES.map((m) => {
              const active = gameMode === m.id;
              const activeBg =
                m.id === 'chaos' ? '#9333EA' : m.id === 'legend' ? '#DC2626' : isDark ? '#F2C94C' : palette.tile;
              const activeColor = m.id === 'normal' && isDark ? '#121418' : '#FFFFFF';
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  title={m.tagline}
                  onClick={() => onSetGameMode(m.id)}
                  className="font-pixel cursor-pointer px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition-transform active:translate-y-0.5 sm:px-3 sm:text-[11px]"
                  style={{
                    backgroundColor: active ? activeBg : secondaryBg,
                    color: active ? activeColor : ink,
                    border: `2.5px solid ${borderCol}`,
                    boxShadow: active ? `2px 2px 0px ${shadowCol}` : 'none',
                  }}
                >
                  {m.label}
                </button>
              );
            })}
          </div>

          <div
            className={`pointer-events-auto flex flex-wrap items-center justify-center gap-3 ${
              compactLandscape ? 'mt-2.5' : 'mt-4'
            }`}
          >
            <button
              type="button"
              data-start="true"
              onClick={onStart}
              className={`font-pixel cursor-pointer whitespace-nowrap font-bold uppercase tracking-wider text-white transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                compactLandscape ? 'px-7 py-2 text-sm' : 'px-8 py-3 text-base sm:text-lg'
              }`}
              style={{
                backgroundColor: isDark ? '#F2C94C' : palette.tile,
                color: isDark ? '#121418' : '#FFFFFF',
                border: `3px solid ${borderCol}`,
                boxShadow: `4px 4px 0px ${shadowCol}`,
                outlineColor: borderCol,
              }}
            >
              {hasSavedProgress ? 'Continue' : 'Play'}
            </button>

            <button
              type="button"
              onClick={onOpenLevels}
              className={`font-pixel cursor-pointer whitespace-nowrap font-bold uppercase tracking-wider transition-transform duration-150 hover:-translate-y-0.5 active:translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 ${
                compactLandscape ? 'px-5 py-2 text-xs' : 'px-6 py-3 text-sm sm:text-base'
              }`}
              style={{
                backgroundColor: secondaryBg,
                color: ink,
                border: `3px solid ${borderCol}`,
                boxShadow: `4px 4px 0px ${shadowCol}`,
                outlineColor: borderCol,
              }}
            >
              Levels
            </button>
          </div>
        </div>
      </div>

      {/* Quiet single-line flat control hint in bottom safe margin */}
      <p
        className={`whitespace-nowrap px-3 py-1 text-center font-medium tracking-wide ${
          compactLandscape ? 'text-[11px]' : 'text-xs sm:text-sm'
        }`}
        style={{
          color: ink,
          backgroundColor: cardBg,
        }}
      >
        <span className="hidden sm:inline">Arrows / WASD Move · Shift+Arrows Sprint · Space Jump · R Restart · Esc Pause</span>
        <span className="sm:hidden">Touch Arrows Move · Jump · Tap to Retry</span>
      </p>
    </div>
  );
}
