import { useEffect, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { LevelsModal, PauseModal, VictoryModal } from './components/GameModals';
import { GiveNowModal } from './components/GiveNowModal';
import { Hud } from './components/Hud';
import { OverviewPage } from './components/OverviewPage';
import { SettingsModal } from './components/SettingsModal';
import { TitleOverlay } from './components/TitleOverlay';
import { TouchControls } from './components/TouchControls';
import { GameEngine } from './game/engine';
import { LEVELS } from './game/levels';
import { STAGES_PER_LEVEL } from './game/stages';
import type { HudSnapshot } from './game/types';
import { usePWAInstall } from './hooks/usePWAInstall';

function isOverviewLocation(): boolean {
  if (typeof window === 'undefined') return false;
  const path = window.location.pathname.replace(/\/+$/, '');
  const params = new URLSearchParams(window.location.search);
  return (
    path.endsWith('/overview') ||
    window.location.hash === '#/overview' ||
    params.get('page') === 'overview'
  );
}

function buildOverviewUrl(): string {
  const cleanPath = window.location.pathname.replace(/\/index\.html$/, '').replace(/\/+$/, '');
  if (cleanPath.endsWith('/overview')) {
    return window.location.pathname + window.location.search;
  }
  const base = cleanPath === '' ? '' : cleanPath;
  return `${base}/overview${window.location.search}`;
}

function buildGameUrl(): string {
  const cleanPath = window.location.pathname
    .replace(/\/index\.html$/, '')
    .replace(/\/overview\/?$/, '')
    .replace(/\/+$/, '');
  const base = cleanPath === '' ? '/' : `${cleanPath}/`;
  return `${base}${window.location.search}`;
}

function detectTouchViewport(): boolean {
  if (typeof window === 'undefined') return false;
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  return coarse || hasTouch || window.innerWidth < 900;
}

const INITIAL_SNAPSHOT: HudSnapshot = {
  phase: 'title',
  levelIndex: 0,
  levelCount: LEVELS.length,
  stageIndex: 0,
  stageCount: STAGES_PER_LEVEL,
  levelName: LEVELS[0].name,
  levelDifficulty: LEVELS[0].difficultyLabel ?? 'EASY',
  levelDeaths: 0,
  totalDeaths: 0,
  runTimeMs: 0,
  bestTotalTimeMs: null,
  finishes: 0,
  history: [],
  highestUnlocked: 0,
  completedLevels: [],
  bestDeaths: {},
  levelStars: {},
  totalStars: 0,
  maxStars: LEVELS.length * STAGES_PER_LEVEL,
  muted: false,
  theme: 'classic',
  ghostEnabled: true,
  hasGhost: false,
  ghostCompleted: false,
  ghostDurationMs: null,
  ghostCount: 0,
  palette: LEVELS[0].palette,
  quipText: '',
  showTouchControls: null,
  levelsOpen: false,
  settingsOpen: false,
  victoryRunDeaths: 0,
  victoryRunTimeMs: 0,
  specialMessage: null,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [snap, setSnap] = useState<HudSnapshot>(INITIAL_SNAPSHOT);
  const [isTouchViewport, setIsTouchViewport] = useState<boolean>(detectTouchViewport);
  const [pageView, setPageView] = useState<'game' | 'overview'>(() =>
    isOverviewLocation() ? 'overview' : 'game'
  );
  const [giveNowOpen, setGiveNowOpen] = useState(false);
  const { isOnline } = usePWAInstall();

  useEffect(() => {
    const onResize = () => setIsTouchViewport(detectTouchViewport());
    const onPopState = () => {
      setPageView(isOverviewLocation() ? 'overview' : 'game');
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('popstate', onPopState);
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('popstate', onPopState);
    };
  }, []);

  useEffect(() => {
    engineRef.current?.setExternalModalOpen(pageView === 'overview' || giveNowOpen);
  }, [pageView, giveNowOpen]);

  const navigateToOverview = () => {
    engineRef.current?.pause();
    engineRef.current?.setSettingsOpen(false);
    engineRef.current?.setLevelsOpen(false);
    if (!isOverviewLocation()) {
      window.history.pushState({ view: 'overview' }, '', buildOverviewUrl());
    }
    setPageView('overview');
  };

  const navigateToGame = () => {
    if (isOverviewLocation()) {
      window.history.pushState({ view: 'game' }, '', buildGameUrl());
    }
    setPageView('game');
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const params = new URLSearchParams(window.location.search);
    const autostart = params.get('autostart') === '1';
    const levelParam = params.get('level');
    const stageParam = params.get('stage');
    const parsedLevel = levelParam ? Math.max(0, Math.min(LEVELS.length - 1, parseInt(levelParam, 10) - 1)) : 0;
    const parsedStage = stageParam ? Math.max(0, Math.min(STAGES_PER_LEVEL - 1, parseInt(stageParam, 10) - 1)) : 0;
    const initialLevel = Number.isNaN(parsedLevel) ? 0 : parsedLevel;
    const initialStage = Number.isNaN(parsedStage) ? 0 : parsedStage;

    const engine = new GameEngine(
      canvas,
      (nextSnap) => {
        setSnap(nextSnap);
      },
      initialLevel,
      autostart,
      initialStage
    );

    engineRef.current = engine;
    return () => {
      engine.destroy();
      engineRef.current = null;
    };
  }, []);

  const showTouch =
    snap.phase === 'playing' &&
    !snap.levelsOpen &&
    !snap.settingsOpen &&
    (snap.showTouchControls === null ? isTouchViewport : snap.showTouchControls);

  return (
    <main className="relative h-full w-full overflow-hidden" style={{ backgroundColor: snap.palette.bg }}>
      <canvas
        ref={canvasRef}
        tabIndex={0}
        data-testid="game-canvas"
        aria-label="try to win platformer game canvas"
        className="pixel-canvas block h-full w-full outline-none"
      />

      {!isOnline && (
        <div
          className="font-pixel pointer-events-none fixed bottom-3 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1.5 px-2.5 py-1 text-[10px] font-bold uppercase"
          style={{
            backgroundColor: '#181C24',
            color: '#F2C94C',
            border: '2px solid #F2C94C',
          }}
        >
          <WifiOff className="h-3 w-3" />
          Offline Mode
        </div>
      )}

      {pageView === 'game' && snap.phase === 'title' && !snap.levelsOpen && !snap.settingsOpen && (
        <TitleOverlay
          palette={snap.palette}
          theme={snap.theme}
          onStart={() => engineRef.current?.start(snap.levelIndex)}
          onOpenLevels={() => engineRef.current?.setLevelsOpen(true)}
          onOpenSettings={() => engineRef.current?.setSettingsOpen(true)}
        />
      )}

      {(snap.phase === 'playing' || snap.phase === 'paused') && (
        <Hud
          snap={snap}
          isTouchDevice={isTouchViewport}
          onPause={() => engineRef.current?.pause()}
          onRestart={() => engineRef.current?.restartLevel()}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onOpenLevels={() => engineRef.current?.setLevelsOpen(true)}
          onOpenSettings={() => engineRef.current?.setSettingsOpen(true)}
          onToggleTouch={() => engineRef.current?.toggleTouchControls()}
        />
      )}

      {showTouch && (
        <TouchControls
          palette={snap.palette}
          onMoveChange={(left, right) => engineRef.current?.setTouchMove(left, right)}
          onJumpChange={(pressed) => engineRef.current?.setTouchJump(pressed)}
        />
      )}

      {snap.phase === 'paused' && !snap.levelsOpen && !snap.settingsOpen && (
        <PauseModal
          snap={snap}
          onResume={() => engineRef.current?.resume()}
          onRestart={() => engineRef.current?.restartLevel()}
          onOpenLevels={() => engineRef.current?.setLevelsOpen(true)}
          onOpenSettings={() => engineRef.current?.setSettingsOpen(true)}
          onTitle={() => engineRef.current?.goToTitle()}
        />
      )}

      {snap.levelsOpen && (
        <LevelsModal
          snap={snap}
          onSelectLevel={(idx) => engineRef.current?.selectLevel(idx)}
          onClose={() => engineRef.current?.setLevelsOpen(false)}
        />
      )}

      {snap.settingsOpen && (
        <SettingsModal
          snap={snap}
          onClose={() => engineRef.current?.setSettingsOpen(false)}
          onSetTheme={(theme) => engineRef.current?.setTheme(theme)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onSetTouchMode={(mode) => engineRef.current?.setTouchMode(mode)}
          onToggleGhost={() => engineRef.current?.toggleGhost()}
          onClearGhosts={() => engineRef.current?.clearGhosts()}
          onOpenOverview={navigateToOverview}
          onOpenGiveNow={() => {
            engineRef.current?.setSettingsOpen(false);
            setGiveNowOpen(true);
          }}
        />
      )}

      {snap.phase === 'victory' && (
        <VictoryModal
          snap={snap}
          onPlayAgain={() => engineRef.current?.playAgain()}
          onTitle={() => engineRef.current?.goToTitle()}
        />
      )}

      {pageView === 'overview' && (
        <OverviewPage
          palette={snap.palette}
          theme={snap.theme}
          suspendEscape={giveNowOpen}
          onPlayGame={navigateToGame}
          onOpenGiveNow={() => setGiveNowOpen(true)}
        />
      )}

      {giveNowOpen && (
        <GiveNowModal
          palette={snap.palette}
          theme={snap.theme}
          onClose={() => setGiveNowOpen(false)}
        />
      )}
    </main>
  );
}
