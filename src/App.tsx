import { useEffect, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { AdminUnlockModal } from './components/AdminUnlockModal';
import { LevelsModal, PauseModal, VictoryModal } from './components/GameModals';
import { GiveNowModal } from './components/GiveNowModal';
import { Hud } from './components/Hud';
import { OverviewPage } from './components/OverviewPage';
import { SettingsModal } from './components/SettingsModal';
import { TitleOverlay } from './components/TitleOverlay';
import { TouchControls } from './components/TouchControls';
import { buildGameUrlFromAdmin, isAdminLocation } from './game/adminAuth';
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

interface ViewportState {
  w: number;
  h: number;
  isTouchDevice: boolean;
  isMobile: boolean;
}

function readViewportState(): ViewportState {
  if (typeof window === 'undefined') {
    return { w: 1280, h: 720, isTouchDevice: false, isMobile: false };
  }
  const w = Math.max(240, Math.round(window.innerWidth));
  const h = Math.max(240, Math.round(window.innerHeight));
  const coarse = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const hasTouch = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  const minDim = Math.min(w, h);
  const isTouchDevice = coarse || hasTouch;
  const isMobile = (coarse || hasTouch) && minDim < 900;
  return { w, h, isTouchDevice, isMobile };
}

function tryLockMobileLandscape(isMobile: boolean): void {
  if (!isMobile || typeof screen === 'undefined') return;
  try {
    const orient = screen.orientation as (ScreenOrientation & { lock?: (o: string) => Promise<void> }) | undefined;
    orient?.lock?.('landscape')?.catch(() => {});
  } catch {
    // Ignore when browser forbids programmatic orientation lock; CSS landscape handles it cleanly.
  }
}

const INITIAL_SNAPSHOT: HudSnapshot = {
  phase: 'title',
  levelIndex: 0,
  levelCount: LEVELS.length,
  stageIndex: 0,
  stageCount: STAGES_PER_LEVEL,
  levelName: LEVELS[0].name,
  levelDifficulty: LEVELS[0].difficultyLabel ?? 'EASY',
  hardnessPct: 150,
  hardnessTitle: 'Brutal & Unforgiving',
  invertedActive: false,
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
  superpowerActive: false,
  playerSkin: 'classic',
  playerColor: null,
  championName: '',
  adminUnlocked: false,
  gameMode: 'normal',
  sprintActive: false,
  chaosHealthPct: 0,
  chaosLevelLabel: null,
  chaosFakeWinOpen: false,
  chaosFakeGameOver: false,
};

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<GameEngine | null>(null);
  const [snap, setSnap] = useState<HudSnapshot>(INITIAL_SNAPSHOT);
  const [viewport, setViewport] = useState<ViewportState>(readViewportState);
  const [pageView, setPageView] = useState<'game' | 'overview' | 'admin'>(() =>
    isAdminLocation() ? 'admin' : isOverviewLocation() ? 'overview' : 'game'
  );
  const [giveNowOpen, setGiveNowOpen] = useState(false);
  const { isOnline } = usePWAInstall();

  useEffect(() => {
    const onResize = () => {
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA') {
        // Avoid flipping portrait/landscape mid-typing when a soft keyboard resizes innerHeight.
        return;
      }
      setViewport(readViewportState());
    };
    const onOrientationChange = () => {
      setViewport(readViewportState());
    };
    const onPopState = () => {
      setPageView(isAdminLocation() ? 'admin' : isOverviewLocation() ? 'overview' : 'game');
    };
    const isEditableTarget = (target: EventTarget | null) => {
      if (!(target instanceof HTMLElement)) return false;
      const tag = target.tagName;
      return tag === 'INPUT' || tag === 'TEXTAREA' || target.isContentEditable;
    };
    const preventNativeMenu = (e: Event) => {
      if (isEditableTarget(e.target)) return;
      e.preventDefault();
    };
    window.addEventListener('resize', onResize);
    window.addEventListener('orientationchange', onOrientationChange);
    window.addEventListener('popstate', onPopState);
    document.addEventListener('contextmenu', preventNativeMenu, { capture: true });
    document.addEventListener('dragstart', preventNativeMenu, { capture: true });
    document.addEventListener('selectstart', preventNativeMenu, { capture: true });
    return () => {
      window.removeEventListener('resize', onResize);
      window.removeEventListener('orientationchange', onOrientationChange);
      window.removeEventListener('popstate', onPopState);
      document.removeEventListener('contextmenu', preventNativeMenu, { capture: true });
      document.removeEventListener('dragstart', preventNativeMenu, { capture: true });
      document.removeEventListener('selectstart', preventNativeMenu, { capture: true });
    };
  }, []);

  const autoRotated = viewport.isMobile && viewport.h > viewport.w;
  const stageW = autoRotated ? viewport.h : viewport.w;
  const stageH = autoRotated ? viewport.w : viewport.h;
  const isCompactLandscape = stageW > stageH && stageH <= 460;

  useEffect(() => {
    engineRef.current?.resize();
  }, [autoRotated, stageW, stageH]);

  useEffect(() => {
    engineRef.current?.setExternalModalOpen(pageView === 'overview' || pageView === 'admin' || giveNowOpen);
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
    if (isAdminLocation()) {
      window.history.pushState({ view: 'game' }, '', buildGameUrlFromAdmin());
    } else if (isOverviewLocation()) {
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
    const parsedLevel = levelParam ? Math.max(0, Math.min(LEVELS.length - 1, parseInt(levelParam, 10) - 1)) : undefined;
    const parsedStage = stageParam ? Math.max(0, Math.min(STAGES_PER_LEVEL - 1, parseInt(stageParam, 10) - 1)) : undefined;
    const initialLevel = parsedLevel !== undefined && !Number.isNaN(parsedLevel) ? parsedLevel : undefined;
    const initialStage = parsedStage !== undefined && !Number.isNaN(parsedStage) ? parsedStage : undefined;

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
    (snap.showTouchControls === null ? viewport.isTouchDevice : snap.showTouchControls);

  const stageStyle: React.CSSProperties = autoRotated
    ? {
        position: 'fixed',
        top: '50%',
        left: '50%',
        width: `${stageW}px`,
        height: `${stageH}px`,
        transform: 'translate(-50%, -50%) rotate(90deg)',
        transformOrigin: 'center center',
        backgroundColor: snap.palette.bg,
      }
    : {
        backgroundColor: snap.palette.bg,
      };

  return (
    <main
      className="relative h-full w-full select-none overflow-hidden"
      style={{ backgroundColor: snap.palette.bg }}
      onPointerDown={() => tryLockMobileLandscape(viewport.isMobile)}
      onContextMenu={(e) => e.preventDefault()}
    >
      <div
        data-landscape-auto={autoRotated ? 'rotated' : viewport.isMobile ? 'native' : 'desktop'}
        className={autoRotated ? 'select-none overflow-hidden' : 'relative h-full w-full select-none overflow-hidden'}
        style={stageStyle}
      >
        <canvas
          ref={canvasRef}
          tabIndex={0}
          draggable={false}
          data-testid="game-canvas"
          aria-label="try to win platformer game canvas"
          onContextMenu={(e) => e.preventDefault()}
          className="pixel-canvas block h-full w-full touch-none select-none outline-none"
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
            gameMode={snap.gameMode}
            compactLandscape={isCompactLandscape}
            resumeLevel={snap.levelIndex + 1}
            resumeStage={snap.stageIndex + 1}
            totalStars={snap.totalStars}
            hasSavedProgress={snap.levelIndex > 0 || snap.stageIndex > 0 || snap.totalStars > 0}
            onStart={() => {
              tryLockMobileLandscape(viewport.isMobile);
              engineRef.current?.start(snap.levelIndex, true, snap.stageIndex);
            }}
            onSetGameMode={(mode) => engineRef.current?.setGameMode(mode)}
            onOpenLevels={() => engineRef.current?.setLevelsOpen(true)}
            onOpenSettings={() => engineRef.current?.setSettingsOpen(true)}
          />
        )}

        {(snap.phase === 'playing' || snap.phase === 'paused') && (
          <Hud
            snap={snap}
            isTouchDevice={viewport.isTouchDevice}
            compactLandscape={isCompactLandscape}
            onPause={() => engineRef.current?.pause()}
            onRestart={() => engineRef.current?.restartLevel()}
            onToggleMute={() => engineRef.current?.toggleMute()}
            onOpenLevels={() => engineRef.current?.setLevelsOpen(true)}
            onOpenSettings={() => engineRef.current?.setSettingsOpen(true)}
            onToggleTouch={() => engineRef.current?.toggleTouchControls()}
            onFakeWinTrap={() => engineRef.current?.triggerFakeWinTrap()}
          />
        )}

        {showTouch && (
          <TouchControls
            palette={snap.palette}
            rotated={autoRotated}
            compact={isCompactLandscape}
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
          onSetGameMode={(mode) => engineRef.current?.setGameMode(mode)}
          onToggleMute={() => engineRef.current?.toggleMute()}
          onSetTouchMode={(mode) => engineRef.current?.setTouchMode(mode)}
          onToggleGhost={() => engineRef.current?.toggleGhost()}
          onClearGhosts={() => engineRef.current?.clearGhosts()}
          onResetAllLevels={() => engineRef.current?.resetAllLevels()}
          onSetPlayerSkin={(skin) => engineRef.current?.setPlayerSkin(skin)}
          onSetPlayerColor={(color) => engineRef.current?.setPlayerColor(color)}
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
          onSetChampionName={(name) => engineRef.current?.setChampionName(name)}
          onFireworkBurst={(pitch) => engineRef.current?.playFireworkPop(pitch)}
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

      {pageView === 'admin' && (
        <AdminUnlockModal
          snap={snap}
          onUnlockSuccess={() => engineRef.current?.enableAdminMode()}
          onLaunchStage={(levelIdx, stageIdx) => {
            navigateToGame();
            engineRef.current?.launchAdminStage(levelIdx, stageIdx);
          }}
          onBrowseAllLevels={() => {
            navigateToGame();
            engineRef.current?.setLevelsOpen(true);
          }}
          onSaveUnlockToDevice={() => engineRef.current?.saveAdminUnlockToDevice()}
          onExitAdmin={() => {
            engineRef.current?.disableAdminMode();
            navigateToGame();
          }}
          onBackToGame={navigateToGame}
        />
      )}

      {giveNowOpen && (
        <GiveNowModal
          palette={snap.palette}
          theme={snap.theme}
          onClose={() => setGiveNowOpen(false)}
        />
      )}
      </div>
    </main>
  );
}
