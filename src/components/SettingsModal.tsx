import { useEffect, useRef, useState } from 'react';
import { BookOpen, Check, Download, ExternalLink, Ghost, Heart, RotateCcw, Smartphone, Trash2, Volume2, VolumeX, WifiOff, X } from 'lucide-react';
import { GAME_MODES, type GameMode } from '../game/chaos';
import { AUTHOR_URL, formatDurationMs, GAME_URL, OVERVIEW_URL } from '../game/shareCard';
import { drawRunnerSprite, PLAYER_COLOR_PRESETS, PLAYER_SKINS, type PlayerSkinId } from '../game/skins';
import { THEME_OPTIONS } from '../game/themes';
import type { HudSnapshot, ThemeId } from '../game/types';
import { usePWAInstall } from '../hooks/usePWAInstall';

function RunnerPreview({
  skin,
  color,
  bgColor,
  borderColor,
}: {
  skin: PlayerSkinId;
  color: string;
  bgColor: string;
  borderColor: string;
}) {
  const ref = useRef<HTMLCanvasElement | null>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    let raf = 0;
    const start = performance.now();
    const draw = (ts: number) => {
      const t = (ts - start) / 1000;
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.imageSmoothingEnabled = false;
      ctx.save();
      ctx.translate(Math.round(canvas.width / 2), Math.round(canvas.height - 10 + Math.sin(t * 5) * 1.5));
      ctx.scale(2, 2);
      drawRunnerSprite(ctx, {
        skin,
        color,
        moving: true,
        air: false,
        walkDist: t * 90,
        timeSec: t,
      });
      ctx.restore();
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [skin, color]);

  return (
    <canvas
      ref={ref}
      width={72}
      height={84}
      aria-label={`Preview of ${skin} runner`}
      className="pixel-canvas shrink-0"
      style={{
        backgroundColor: bgColor,
        border: `2.5px solid ${borderColor}`,
      }}
    />
  );
}

interface SettingsModalProps {
  snap: HudSnapshot;
  onClose: () => void;
  onSetTheme: (theme: ThemeId) => void;
  onSetGameMode: (mode: GameMode) => void;
  onToggleMute: () => void;
  onSetTouchMode: (mode: boolean | null) => void;
  onToggleGhost: () => void;
  onClearGhosts: () => void;
  onResetAllLevels: () => void;
  onSetPlayerSkin: (skin: PlayerSkinId) => void;
  onSetPlayerColor: (color: string | null) => void;
  onOpenOverview: () => void;
  onOpenGiveNow: () => void;
}

export function SettingsModal({
  snap,
  onClose,
  onSetTheme,
  onSetGameMode,
  onToggleMute,
  onSetTouchMode,
  onToggleGhost,
  onClearGhosts,
  onResetAllLevels,
  onSetPlayerSkin,
  onSetPlayerColor,
  onOpenOverview,
  onOpenGiveNow,
}: SettingsModalProps) {
  const pal = snap.palette;
  const isDark = snap.theme === 'black';
  const cardBg = isDark ? '#181C24' : snap.theme === 'green' ? '#EFFAE9' : '#FFF6EE';
  const subSurface = isDark ? '#232834' : '#FFFFFF';
  const ink = isDark ? '#F3F4F6' : pal.tileDark;
  const borderCol = isDark ? '#F2C94C' : pal.tileDark;

  const { isInstallable, isInstalled, isIOS, isOnline, install } = usePWAInstall();
  const [showInstallTip, setShowInstallTip] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const touchOptions: { label: string; value: boolean | null }[] = [
    { label: 'Auto', value: null },
    { label: 'On', value: true },
    { label: 'Off', value: false },
  ];

  const handleInstallClick = async () => {
    if (isInstallable) {
      await install();
    } else {
      setShowInstallTip((v) => !v);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center px-4 py-5"
      style={{ backgroundColor: 'rgba(10, 10, 12, 0.58)' }}
      role="dialog"
      aria-modal="true"
      aria-label="Settings and About"
    >
      <div
        className="flex max-h-full w-full max-w-md flex-col overflow-hidden p-5 sm:p-6"
        style={{
          backgroundColor: cardBg,
          border: `4px solid ${borderCol}`,
          boxShadow: `6px 6px 0px ${isDark ? '#000000' : pal.tileDark}`,
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-pixel text-xl font-bold uppercase tracking-wide" style={{ color: ink }}>
            Settings
          </h2>
          <button
            type="button"
            aria-label="Close settings"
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

        <div className="mt-4 flex flex-col gap-4 overflow-y-auto pr-1">
          {/* Install Game (Offline PWA) */}
          <section
            className="p-3"
            style={{
              backgroundColor: subSurface,
              border: `2.5px solid ${borderCol}`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-pixel flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: ink }}>
                  {isIOS ? <Smartphone className="h-3.5 w-3.5" /> : <Download className="h-3.5 w-3.5" />}
                  Install Game
                </h3>
                <p className="mt-0.5 text-[11px] opacity-80" style={{ color: ink }}>
                  {isInstalled
                    ? 'Installed · Ready to play fully offline.'
                    : 'Install try to win to play fully offline anytime.'}
                </p>
              </div>

              {isInstalled ? (
                <span
                  className="font-pixel shrink-0 px-2.5 py-1 text-[10px] font-bold uppercase"
                  style={{
                    backgroundColor: '#16A34A',
                    color: '#FFFFFF',
                    border: `2px solid ${borderCol}`,
                  }}
                >
                  Installed
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleInstallClick}
                  className="font-pixel shrink-0 cursor-pointer px-3 py-2 text-[11px] font-bold uppercase transition-transform active:translate-y-0.5"
                  style={{
                    backgroundColor: isDark ? '#F2C94C' : pal.tile,
                    color: isDark ? '#121418' : '#FFFFFF',
                    border: `2.5px solid ${borderCol}`,
                  }}
                >
                  {isInstallable ? 'Install' : isIOS ? 'How to' : 'Install Game'}
                </button>
              )}
            </div>

            {showInstallTip && !isInstalled && (
              <p className="mt-2 border-t pt-2 text-[11px] leading-relaxed" style={{ color: ink, borderColor: isDark ? '#374151' : '#E5E7EB' }}>
                {isIOS ? (
                  <>
                    Tap <strong>Share</strong> in Safari, then choose <strong>Add to Home Screen</strong>.
                  </>
                ) : (
                  <>
                    Open your browser menu (<strong>⋮</strong>) or address bar install icon and choose <strong>Install try to win</strong>.
                  </>
                )}
              </p>
            )}

            {!isOnline && (
              <div className="mt-2 flex items-center gap-1.5 text-[11px] font-semibold" style={{ color: isDark ? '#F2C94C' : '#B45309' }}>
                <WifiOff className="h-3.5 w-3.5" />
                Offline mode active — playing from cache.
              </div>
            )}
          </section>

          {/* Themes */}
          <section>
            <h3 className="font-pixel text-xs font-bold uppercase tracking-wider" style={{ color: ink }}>
              Theme
            </h3>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {THEME_OPTIONS.map((opt) => {
                const active = snap.theme === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSetTheme(opt.id)}
                    className="flex cursor-pointer flex-col items-center gap-1.5 px-2 py-2.5 text-center transition-transform hover:-translate-y-0.5 active:translate-y-0"
                    style={{
                      backgroundColor: subSurface,
                      color: ink,
                      border: `${active ? 3 : 2}px solid ${active ? (isDark ? '#F2C94C' : opt.swatchFg) : borderCol}`,
                      boxShadow: active ? `3px 3px 0px ${isDark ? '#000000' : pal.tileDark}` : 'none',
                    }}
                  >
                    <span
                      className="relative flex h-6 w-10 items-center justify-center"
                      style={{
                        backgroundColor: opt.swatchBg,
                        border: `2px solid ${opt.swatchFg}`,
                      }}
                    >
                      {active && <Check className="h-3.5 w-3.5" style={{ color: opt.swatchFg }} strokeWidth={3} />}
                    </span>
                    <span className="font-pixel text-[11px] font-bold uppercase">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Game Mode */}
          <section>
            <h3 className="font-pixel text-xs font-bold uppercase tracking-wider" style={{ color: ink }}>
              Game Mode
            </h3>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {GAME_MODES.map((mode) => {
                const active = snap.gameMode === mode.id;
                const activeBg =
                  mode.id === 'chaos' ? '#9333EA' : mode.id === 'legend' ? '#DC2626' : isDark ? '#F2C94C' : pal.tile;
                const activeColor = mode.id === 'normal' && isDark ? '#121418' : '#FFFFFF';
                return (
                  <button
                    key={mode.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => onSetGameMode(mode.id)}
                    className="flex cursor-pointer flex-col items-center justify-center gap-0.5 px-2 py-2.5 text-center transition-transform hover:-translate-y-0.5 active:translate-y-0"
                    style={{
                      backgroundColor: active ? activeBg : subSurface,
                      color: active ? activeColor : ink,
                      border: `${active ? 3 : 2}px solid ${borderCol}`,
                      boxShadow: active ? `3px 3px 0px ${isDark ? '#000000' : pal.tileDark}` : 'none',
                    }}
                  >
                    <span className="font-pixel text-[11px] font-bold uppercase">{mode.label}</span>
                  </button>
                );
              })}
            </div>
            <p className="mt-1.5 text-[11px] opacity-80" style={{ color: ink }}>
              {GAME_MODES.find((m) => m.id === snap.gameMode)?.tagline}
            </p>
          </section>

          {/* Character Customizer */}
          <section
            className="p-3"
            style={{
              backgroundColor: subSurface,
              border: `2.5px solid ${borderCol}`,
            }}
          >
            <div className="flex items-start gap-3">
              <RunnerPreview
                skin={snap.playerSkin}
                color={snap.playerColor ?? pal.player}
                bgColor={pal.bg}
                borderColor={borderCol}
              />
              <div className="min-w-0 flex-1">
                <h3 className="font-pixel text-xs font-bold uppercase tracking-wider" style={{ color: ink }}>
                  Runner Skin
                </h3>
                <div className="mt-2 grid grid-cols-3 gap-1.5">
                  {PLAYER_SKINS.map((s) => {
                    const active = snap.playerSkin === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => onSetPlayerSkin(s.id)}
                        className="font-pixel cursor-pointer py-1.5 text-[10px] font-bold uppercase transition-transform active:translate-y-0.5"
                        style={{
                          backgroundColor: active ? (isDark ? '#F2C94C' : pal.tile) : cardBg,
                          color: active ? (isDark ? '#121418' : '#FFFFFF') : ink,
                          border: `2px solid ${borderCol}`,
                        }}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="mt-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-pixel text-[10px] font-bold uppercase tracking-wider opacity-85" style={{ color: ink }}>
                  Runner Color
                </span>
                <label className="flex cursor-pointer items-center gap-1.5 text-[10px] font-semibold" style={{ color: ink }}>
                  Custom
                  <input
                    type="color"
                    aria-label="Custom runner color"
                    value={snap.playerColor ?? pal.player}
                    onChange={(e) => onSetPlayerColor(e.target.value)}
                    className="h-5 w-7 cursor-pointer border p-0"
                    style={{ borderColor: borderCol, backgroundColor: 'transparent' }}
                  />
                </label>
              </div>
              <div className="mt-1.5 grid grid-cols-8 gap-1.5">
                {PLAYER_COLOR_PRESETS.map((preset) => {
                  const active =
                    preset.hex === null
                      ? snap.playerColor === null
                      : snap.playerColor?.toUpperCase() === preset.hex;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-label={`Color ${preset.label}`}
                      aria-pressed={active}
                      onClick={() => onSetPlayerColor(preset.hex)}
                      className="flex h-7 w-full cursor-pointer items-center justify-center transition-transform hover:-translate-y-0.5 active:translate-y-0"
                      style={{
                        backgroundColor: preset.hex === null ? pal.player : preset.swatch,
                        border: `${active ? 3 : 2}px solid ${active ? (isDark ? '#F2C94C' : pal.tile) : borderCol}`,
                      }}
                    >
                      {active && (
                        <Check
                          className="h-3.5 w-3.5"
                          strokeWidth={3}
                          style={{
                            color:
                              preset.hex === '#F8FAFC' || (preset.hex === null && isDark)
                                ? '#111827'
                                : '#FFFFFF',
                          }}
                        />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Audio & Controls */}
          <section className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <h3 className="font-pixel text-xs font-bold uppercase tracking-wider" style={{ color: ink }}>
                Sound
              </h3>
              <button
                type="button"
                onClick={onToggleMute}
                className="font-pixel mt-2 flex w-full cursor-pointer items-center justify-center gap-2 py-2 text-xs font-bold uppercase transition-transform active:translate-y-0.5"
                style={{
                  backgroundColor: snap.muted ? subSurface : pal.tile,
                  color: snap.muted ? ink : '#FFFFFF',
                  border: `2.5px solid ${borderCol}`,
                }}
              >
                {snap.muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                {snap.muted ? 'Muted' : 'Sound On'}
              </button>
            </div>

            <div>
              <h3 className="font-pixel text-xs font-bold uppercase tracking-wider" style={{ color: ink }}>
                Touch Pad
              </h3>
              <div className="mt-2 grid grid-cols-3 gap-1">
                {touchOptions.map((opt) => {
                  const active = snap.showTouchControls === opt.value;
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      aria-pressed={active}
                      onClick={() => onSetTouchMode(opt.value)}
                      className="font-pixel cursor-pointer py-2 text-[10px] font-bold uppercase"
                      style={{
                        backgroundColor: active ? pal.tile : subSurface,
                        color: active ? '#FFFFFF' : ink,
                        border: `2px solid ${borderCol}`,
                      }}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </section>

          {/* Ghost Run Replay */}
          <section
            className="flex items-center justify-between gap-2 p-3"
            style={{
              backgroundColor: subSurface,
              border: `2.5px solid ${borderCol}`,
            }}
          >
            <div className="min-w-0">
              <h3 className="font-pixel flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider" style={{ color: ink }}>
                <Ghost className="h-3.5 w-3.5" />
                Ghost Replay
              </h3>
              <p className="mt-0.5 text-[11px] opacity-80" style={{ color: ink }}>
                {snap.ghostCount > 0
                  ? `${snap.ghostCount} saved ${snap.ghostCount === 1 ? 'stage' : 'stages'} · Races your best run.`
                  : 'Records your best run to race on retry.'}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {snap.ghostCount > 0 && (
                <button
                  type="button"
                  aria-label="Clear saved ghosts"
                  onClick={onClearGhosts}
                  className="flex h-8 w-8 cursor-pointer items-center justify-center transition-transform active:translate-y-0.5"
                  style={{
                    backgroundColor: cardBg,
                    color: ink,
                    border: `2px solid ${borderCol}`,
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" strokeWidth={2.4} />
                </button>
              )}
              <button
                type="button"
                aria-pressed={snap.ghostEnabled}
                onClick={onToggleGhost}
                className="font-pixel cursor-pointer px-3 py-1.5 text-[11px] font-bold uppercase transition-transform active:translate-y-0.5"
                style={{
                  backgroundColor: snap.ghostEnabled ? (isDark ? '#F2C94C' : pal.tile) : cardBg,
                  color: snap.ghostEnabled ? (isDark ? '#121418' : '#FFFFFF') : ink,
                  border: `2.5px solid ${borderCol}`,
                }}
              >
                {snap.ghostEnabled ? 'On' : 'Off'}
              </button>
            </div>
          </section>

          {/* Run History Summary */}
          <section
            className="p-3"
            style={{
              backgroundColor: subSurface,
              border: `2.5px solid ${borderCol}`,
            }}
          >
            <div className="flex items-center justify-between">
              <h3 className="font-pixel text-xs font-bold uppercase tracking-wider" style={{ color: ink }}>
                History
              </h3>
              <span className="text-[10px] font-semibold opacity-75" style={{ color: ink }}>
                Saved: Storage + Cookies
              </span>
            </div>
            <div className="mt-2 grid grid-cols-4 gap-1.5 text-center tabular-nums">
              <div>
                <div className="font-pixel text-sm font-bold" style={{ color: ink }}>
                  {snap.totalStars}
                </div>
                <div className="text-[9px] font-semibold uppercase opacity-80" style={{ color: ink }}>
                  Stars
                </div>
              </div>
              <div>
                <div className="font-pixel text-sm font-bold" style={{ color: ink }}>
                  {snap.finishes}
                </div>
                <div className="text-[9px] font-semibold uppercase opacity-80" style={{ color: ink }}>
                  Finishes
                </div>
              </div>
              <div>
                <div className="font-pixel text-sm font-bold" style={{ color: ink }}>
                  {snap.totalDeaths}
                </div>
                <div className="text-[9px] font-semibold uppercase opacity-80" style={{ color: ink }}>
                  Deaths
                </div>
              </div>
              <div>
                <div className="font-pixel text-sm font-bold" style={{ color: ink }}>
                  {snap.bestTotalTimeMs !== null ? formatDurationMs(snap.bestTotalTimeMs) : '--:--'}
                </div>
                <div className="text-[9px] font-semibold uppercase opacity-80" style={{ color: ink }}>
                  Best
                </div>
              </div>
            </div>

            {snap.history.length > 0 ? (
              <div className="mt-2.5 flex max-h-24 flex-col gap-1 overflow-y-auto border-t pt-2" style={{ borderColor: isDark ? '#374151' : '#E5E7EB' }}>
                {snap.history.slice(0, 5).map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="flex items-center justify-between gap-2 text-[11px] font-medium tabular-nums"
                    style={{ color: ink }}
                  >
                    <span className="truncate">
                      Run #{Math.max(1, snap.finishes - idx)}
                      {entry.championName ? ` · ${entry.championName}` : ''}
                    </span>
                    <span className="shrink-0">
                      {entry.totalDeaths} deaths · {formatDurationMs(entry.totalTimeMs)}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-center text-[11px] opacity-75" style={{ color: ink }}>
                Finish Level 100 (all 3 stages) to record your first run.
              </p>
            )}

            <div className="mt-3 border-t pt-3" style={{ borderColor: isDark ? '#374151' : '#E5E7EB' }}>
              {confirmReset ? (
                <div className="flex flex-col gap-2">
                  <p className="text-center text-[11px] font-semibold" style={{ color: isDark ? '#FCA5A5' : '#B91C1C' }}>
                    Reset all levels, stars, deaths, and history back to Level 1?
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmReset(false)}
                      className="font-pixel cursor-pointer py-2 text-[11px] font-bold uppercase transition-transform active:translate-y-0.5"
                      style={{
                        backgroundColor: cardBg,
                        color: ink,
                        border: `2.5px solid ${borderCol}`,
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setConfirmReset(false);
                        onResetAllLevels();
                      }}
                      className="font-pixel cursor-pointer py-2 text-[11px] font-bold uppercase text-white transition-transform active:translate-y-0.5"
                      style={{
                        backgroundColor: '#DC2626',
                        border: `2.5px solid ${borderCol}`,
                      }}
                    >
                      Confirm Reset
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="font-pixel flex w-full cursor-pointer items-center justify-center gap-1.5 py-2 text-[11px] font-bold uppercase transition-transform active:translate-y-0.5"
                  style={{
                    backgroundColor: isDark ? '#3B1818' : '#FEE2E2',
                    color: isDark ? '#FCA5A5' : '#991B1B',
                    border: `2.5px solid ${borderCol}`,
                  }}
                >
                  <RotateCcw className="h-3.5 w-3.5" strokeWidth={2.5} />
                  Reset All Levels
                </button>
              )}
            </div>
          </section>

          {/* About */}
          <section
            className="p-3.5 text-center"
            style={{
              backgroundColor: subSurface,
              border: `2.5px solid ${borderCol}`,
            }}
          >
            <h3 className="font-pixel text-xs font-bold uppercase tracking-wider" style={{ color: ink }}>
              About
            </h3>
            <p className="font-pixel mt-2 text-sm font-bold" style={{ color: ink }}>
              try to win
            </p>
            <p className="mt-0.5 text-xs font-semibold" style={{ color: ink }}>
              developed by Awaiz Azam
            </p>
            <div className="mt-2 flex flex-col items-center gap-1 text-xs font-medium">
              <a
                href={AUTHOR_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-2"
                style={{ color: isDark ? '#F2C94C' : pal.tile }}
              >
                awaizazam0.github.io
                <ExternalLink className="h-3 w-3" />
              </a>
              <span className="text-[11px] opacity-80" style={{ color: ink }}>
                Play link:
              </span>
              <a
                href={GAME_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-2"
                style={{ color: isDark ? '#F2C94C' : pal.tile }}
              >
                awaizazam0.github.io/try-to-win
                <ExternalLink className="h-3 w-3" />
              </a>
              <span className="mt-1 text-[11px] opacity-80" style={{ color: ink }}>
                Overview page:
              </span>
              <a
                href={OVERVIEW_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-2"
                style={{ color: isDark ? '#F2C94C' : pal.tile }}
              >
                awaizazam0.github.io/try-to-win/overview
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <div className="mt-3 grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenOverview}
                className="font-pixel flex cursor-pointer items-center justify-center gap-1.5 py-2 text-[11px] font-bold uppercase transition-transform active:translate-y-0.5"
                style={{
                  backgroundColor: cardBg,
                  color: ink,
                  border: `2.5px solid ${borderCol}`,
                }}
              >
                <BookOpen className="h-3.5 w-3.5" strokeWidth={2.5} />
                Overview
              </button>
              <button
                type="button"
                onClick={onOpenGiveNow}
                className="font-pixel flex cursor-pointer items-center justify-center gap-1.5 py-2 text-[11px] font-bold uppercase transition-transform active:translate-y-0.5"
                style={{
                  backgroundColor: isDark ? '#F2C94C' : pal.tile,
                  color: isDark ? '#121418' : '#FFFFFF',
                  border: `2.5px solid ${borderCol}`,
                }}
              >
                <Heart className="h-3.5 w-3.5" strokeWidth={2.5} />
                Give Now
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
