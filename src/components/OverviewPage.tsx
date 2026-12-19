import { useEffect } from 'react';
import {
  ArrowLeft,
  Compass,
  ExternalLink,
  Gamepad2,
  Ghost,
  Heart,
  Palette as PaletteIcon,
  Play,
  ShieldAlert,
  Sparkles,
  Star,
  Trophy,
  WifiOff,
} from 'lucide-react';
import { AUTHOR_URL, AUTHOR_USERNAME, GAME_URL, OVERVIEW_URL } from '../game/shareCard';
import type { Palette, ThemeId } from '../game/types';

interface OverviewPageProps {
  palette: Palette;
  theme: ThemeId;
  suspendEscape?: boolean;
  onPlayGame: () => void;
  onOpenGiveNow: () => void;
}

export function OverviewPage({
  palette,
  theme,
  suspendEscape = false,
  onPlayGame,
  onOpenGiveNow,
}: OverviewPageProps) {
  useEffect(() => {
    if (suspendEscape) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onPlayGame();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [suspendEscape, onPlayGame]);

  const isDark = theme === 'black';
  const pageBg = palette.bg;
  const cardBg = isDark ? '#181C24' : theme === 'green' ? '#EFFAE9' : '#FFF6EE';
  const subSurface = isDark ? '#232834' : '#FFFFFF';
  const ink = isDark ? '#F3F4F6' : palette.tileDark;
  const borderCol = isDark ? '#F2C94C' : palette.tileDark;
  const shadowCol = isDark ? '#000000' : palette.tileDark;
  const accentBg = isDark ? '#F2C94C' : palette.tile;
  const accentInk = isDark ? '#121418' : '#FFFFFF';

  const stats = [
    { value: '100', label: 'Levels' },
    { value: '300', label: 'Stages & Stars' },
    { value: '3', label: 'Visual Themes' },
    { value: 'PWA', label: 'Offline Ready' },
  ];

  const pillars = [
    {
      icon: ShieldAlert,
      title: 'Deviously Unfair Traps',
      desc: 'Fake floors that vanish mid-jump, ambush sawblades, moving spikes, and shifting hazards built to catch muscle memory off guard.',
    },
    {
      icon: Ghost,
      title: 'Ghost Replay Racing',
      desc: 'Every stage records your furthest run and personal best clear so you can race your own shadow in real time.',
    },
    {
      icon: Gamepad2,
      title: 'Desktop & Touch Ready',
      desc: 'Tight keyboard physics (Arrows / WASD + Space + R) paired with responsive on-screen touch controls for mobile.',
    },
    {
      icon: PaletteIcon,
      title: 'Three Arcade Palettes',
      desc: 'Switch anytime between Classic Sunset, Nokia Green LCD, and Obsidian Black without losing your progress.',
    },
    {
      icon: Trophy,
      title: 'Hilltop Victory Card',
      desc: 'Conquer all 100 levels (300 stages) to unlock a downloadable 1200×630 victory poster and run history tracker.',
    },
    {
      icon: WifiOff,
      title: 'Zero-Account Offline Play',
      desc: 'Saves stars, deaths, ghosts, and runs directly on your device—installable as a Progressive Web App anywhere.',
    },
  ];

  return (
    <div
      className="fixed inset-0 z-30 overflow-y-auto px-4 py-6 sm:px-6 sm:py-8"
      style={{ backgroundColor: pageBg, color: ink }}
    >
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-6 pb-10">
        {/* Top Bar */}
        <header className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={onPlayGame}
            className="font-pixel flex cursor-pointer items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider transition-transform hover:-translate-y-0.5 active:translate-y-0.5 sm:text-sm"
            style={{
              backgroundColor: cardBg,
              color: ink,
              border: `3px solid ${borderCol}`,
              boxShadow: `3px 3px 0px ${shadowCol}`,
            }}
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={2.5} />
            Back to Game
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenGiveNow}
              className="font-pixel flex cursor-pointer items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider transition-transform hover:-translate-y-0.5 active:translate-y-0.5 sm:text-sm"
              style={{
                backgroundColor: subSurface,
                color: ink,
                border: `3px solid ${borderCol}`,
                boxShadow: `3px 3px 0px ${shadowCol}`,
              }}
            >
              <Heart
                className="h-4 w-4"
                strokeWidth={2.5}
                style={{ color: isDark ? '#F2C94C' : palette.saw, fill: isDark ? '#F2C94C' : palette.saw }}
              />
              Give Now
            </button>

            <button
              type="button"
              onClick={onPlayGame}
              className="font-pixel flex cursor-pointer items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-wider transition-transform hover:-translate-y-0.5 active:translate-y-0.5 sm:text-sm"
              style={{
                backgroundColor: accentBg,
                color: accentInk,
                border: `3px solid ${borderCol}`,
                boxShadow: `3px 3px 0px ${shadowCol}`,
              }}
            >
              <Play className="h-4 w-4" strokeWidth={2.5} />
              Play Now
            </button>
          </div>
        </header>

        {/* Hero Overview Card */}
        <section
          className="p-6 sm:p-8"
          style={{
            backgroundColor: cardBg,
            border: `4px solid ${borderCol}`,
            boxShadow: `6px 6px 0px ${shadowCol}`,
          }}
        >
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 shrink-0" style={{ color: isDark ? '#F2C94C' : palette.tile }} />
            <span className="font-pixel text-xs font-bold uppercase tracking-widest opacity-85">
              Project Overview
            </span>
          </div>

          <h1 className="font-pixel mt-2 text-3xl font-bold tracking-tight sm:text-4xl">
            try to win
          </h1>

          <p className="mt-3 max-w-2xl text-sm font-medium leading-relaxed sm:text-base">
            A deviously unfair, fast-respawn precision troll platformer developed by{' '}
            <span className="font-bold">Awaiz Azam</span> ({AUTHOR_USERNAME}). Built to run at 60fps right in your
            browser on desktop and mobile—even offline.
          </p>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={onPlayGame}
              className="font-pixel flex cursor-pointer items-center gap-2 px-6 py-3 text-sm font-bold uppercase tracking-wider transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
              style={{
                backgroundColor: accentBg,
                color: accentInk,
                border: `3px solid ${borderCol}`,
                boxShadow: `4px 4px 0px ${shadowCol}`,
              }}
            >
              <Play className="h-4 w-4" strokeWidth={2.5} />
              Play Game
            </button>

            <button
              type="button"
              onClick={onOpenGiveNow}
              className="font-pixel flex cursor-pointer items-center gap-2 px-6 py-3 text-sm font-bold uppercase tracking-wider transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
              style={{
                backgroundColor: subSurface,
                color: ink,
                border: `3px solid ${borderCol}`,
                boxShadow: `4px 4px 0px ${shadowCol}`,
              }}
            >
              <Heart
                className="h-4 w-4"
                strokeWidth={2.5}
                style={{ color: isDark ? '#F2C94C' : palette.saw, fill: isDark ? '#F2C94C' : palette.saw }}
              />
              Give Now
            </button>
          </div>

          {/* Stat Strip */}
          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {stats.map((st) => (
              <div
                key={st.label}
                className="px-3 py-3 text-center"
                style={{
                  backgroundColor: subSurface,
                  border: `2.5px solid ${borderCol}`,
                }}
              >
                <div className="font-pixel text-xl font-bold sm:text-2xl">{st.value}</div>
                <div className="mt-0.5 text-[11px] font-semibold uppercase tracking-wide opacity-80">
                  {st.label}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Why It Was Developed */}
        <section
          className="p-6 sm:p-8"
          style={{
            backgroundColor: cardBg,
            border: `4px solid ${borderCol}`,
            boxShadow: `6px 6px 0px ${shadowCol}`,
          }}
        >
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 shrink-0" style={{ color: isDark ? '#F2C94C' : palette.tile }} />
            <h2 className="font-pixel text-lg font-bold uppercase tracking-wide sm:text-xl">
              Why It Was Developed
            </h2>
          </div>

          <div className="mt-4 flex flex-col gap-3 text-sm leading-relaxed sm:text-base">
            <p>
              <span className="font-bold">try to win</span> was created to capture the pure, laugh-out-loud frustration of
              classic troll platformers without downloads, paywalls, or slow loading screens. Every jump is designed to
              bait you once, make you grin with a deadpan quip, and respawn you in a fraction of a second so you can
              outsmart the trap on the very next try.
            </p>
            <p>
              Instead of stopping after a handful of levels, the game scales across{' '}
              <span className="font-bold">100 distinct levels and 300 stars</span>—starting with deceptive{' '}
              <span className="font-pixel text-xs font-bold">EASY</span> warmups, ramping into{' '}
              <span className="font-pixel text-xs font-bold">100% DIFF</span> gauntlets, dropping milestone{' '}
              <span className="font-pixel text-xs font-bold">MESSAGE</span> stages, and culminating in the Level 100{' '}
              <span className="font-pixel text-xs font-bold">FINALE</span>.
            </p>
            <p>
              It was engineered from scratch with a custom Canvas2D physics engine, synthesized Web Audio retro SFX,
              ghost replay recording, and offline-first PWA caching so anyone can play seamlessly on phone or desktop.
            </p>
          </div>
        </section>

        {/* Feature Grid */}
        <section
          className="p-6 sm:p-8"
          style={{
            backgroundColor: cardBg,
            border: `4px solid ${borderCol}`,
            boxShadow: `6px 6px 0px ${shadowCol}`,
          }}
        >
          <div className="flex items-center gap-2">
            <Star className="h-5 w-5 shrink-0" style={{ color: '#F2C94C', fill: '#F2C94C' }} />
            <h2 className="font-pixel text-lg font-bold uppercase tracking-wide sm:text-xl">
              How It Plays
            </h2>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            {pillars.map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="flex flex-col gap-1.5 p-4"
                  style={{
                    backgroundColor: subSurface,
                    border: `2.5px solid ${borderCol}`,
                  }}
                >
                  <div className="flex items-center gap-2">
                    <Icon className="h-4 w-4 shrink-0" style={{ color: isDark ? '#F2C94C' : palette.tile }} strokeWidth={2.5} />
                    <h3 className="font-pixel text-xs font-bold uppercase tracking-wide sm:text-sm">
                      {item.title}
                    </h3>
                  </div>
                  <p className="text-xs leading-relaxed opacity-90 sm:text-sm">
                    {item.desc}
                  </p>
                </div>
              );
            })}
          </div>
        </section>

        {/* Developer, Links & Give Now */}
        <section
          className="flex flex-col items-center justify-between gap-4 p-6 text-center sm:flex-row sm:text-left"
          style={{
            backgroundColor: cardBg,
            border: `4px solid ${borderCol}`,
            boxShadow: `6px 6px 0px ${shadowCol}`,
          }}
        >
          <div className="flex flex-col gap-1.5">
            <h2 className="font-pixel text-base font-bold uppercase tracking-wide sm:text-lg">
              Developed by Awaiz Azam
            </h2>
            <p className="text-xs font-medium opacity-85 sm:text-sm">
              Want to support future updates and new games? Send a contribution directly via WhatsApp, Messenger, or Discord.
            </p>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs font-semibold sm:justify-start">
              <a
                href={GAME_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-2"
                style={{ color: isDark ? '#F2C94C' : palette.tile }}
              >
                Play: awaizazam0.github.io/try-to-win
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={OVERVIEW_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-2"
                style={{ color: isDark ? '#F2C94C' : palette.tile }}
              >
                Overview: awaizazam0.github.io/try-to-win/overview
                <ExternalLink className="h-3 w-3" />
              </a>
              <a
                href={AUTHOR_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 underline underline-offset-2"
                style={{ color: isDark ? '#F2C94C' : palette.tile }}
              >
                awaizazam0.github.io
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenGiveNow}
            className="font-pixel flex shrink-0 cursor-pointer items-center gap-2 px-6 py-3 text-sm font-bold uppercase tracking-wider transition-transform hover:-translate-y-0.5 active:translate-y-0.5"
            style={{
              backgroundColor: accentBg,
              color: accentInk,
              border: `3px solid ${borderCol}`,
              boxShadow: `4px 4px 0px ${shadowCol}`,
            }}
          >
            <Heart className="h-4 w-4" strokeWidth={2.5} />
            Give Now
          </button>
        </section>
      </div>
    </div>
  );
}
