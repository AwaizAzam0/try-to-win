import { SoundFX } from './audio';
import {
  createChaosState,
  mixEntropy,
  mutateChaosRules,
  pickBoundaryChaos,
  sanitizeGameMode,
  tickLyingHealth,
  type ChaosState,
  type GameMode,
} from './chaos';
import {
  GhostRecorder,
  isBetterGhost,
  loadGhosts,
  makeStageKey,
  persistGhosts,
  sampleGhostFrame,
  type GhostRecording,
  type GhostStore,
} from './ghost';
import { LEVELS } from './levels';
import { createLevelRuntime, createParticlePool, spawnBurst, stepSimulation, updateParticles } from './physics';
import { renderGame } from './renderer';
import { sanitizeChampionName } from './shareCard';
import { buildLevelStage, STAGES_PER_LEVEL } from './stages';
import { getHardnessTier } from './hardnessTiers';
import { createDefaultSudoModifiers, SudoKeyMatcher, type SudoAction, type SudoModifiers } from './sudoKeys';
import { sanitizePlayerColor, sanitizePlayerSkin, type PlayerSkinId } from './skins';
import { countTotalStars, createResetSave, loadSave, persistResetSave, persistSave } from './storage';
import { applyTheme } from './themes';
import { pickTrollQuip, spawnFloatingText, updateFloatingTexts, type FloatingText } from './trollText';
import { PLAYER_H, PLAYER_W, WORLD_W, type GamePhase, type HudSnapshot, type InputState, type LevelRuntime, type Palette, type Particle, type SaveData, type ThemeId } from './types';

export type SnapshotListener = (snap: HudSnapshot) => void;

export class GameEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private onSnapshot: SnapshotListener;
  private sfx = new SoundFX();

  private phase: GamePhase = 'title';
  private levelsOpen = false;
  private settingsOpen = false;
  private externalModalOpen = false;
  private levelIndex = 0;
  private stageIndex = 0;
  private runtime: LevelRuntime;
  private particles: Particle[];
  private save: SaveData;
  private ghostStore: GhostStore;
  private ghostRecorder = new GhostRecorder();
  private activeGhost: GhostRecording | null = null;
  private attemptFinalized = false;
  private floatingTexts: FloatingText[] = [];
  private deathQuipCounter = 0;

  private levelDeaths = 0;
  private runTimeMs = 0;
  private runDeaths = 0;
  private victoryRunDeaths = 0;
  private victoryRunTimeMs = 0;

  private rafId: number | null = null;
  private lastTs = 0;
  private totalTimeSec = 0;
  private hitstopTimer = 0;
  private lastHudPushTs = 0;
  private resizeObserver: ResizeObserver | null = null;
  private viewW = 1280;
  private viewH = 720;
  private destroyed = false;

  // Cached derived values to avoid redundant allocations per frame / HUD tick
  private cachedPaletteLevel = -1;
  private cachedPaletteTheme: ThemeId | null = null;
  private cachedPalette: Palette = LEVELS[0].palette;
  private cachedTotalStars = 0;
  private cachedGhostCount = 0;

  // Deferred persistence timers so death/clear bursts never hitch frames
  private saveFlushTimer: number | null = null;
  private ghostFlushTimer: number | null = null;
  private saveDirty = false;
  private ghostDirty = false;

  // Input tracking
  private heldKeys = new Set<string>();
  private jumpQueued = false;
  private touchLeft = false;
  private touchRight = false;
  private touchJump = false;

  // Internal runtime modifiers (no UI exposure)
  private sudoMatcher = new SudoKeyMatcher();
  private sudo: SudoModifiers = createDefaultSudoModifiers();
  private sudoScaleOverride: number | null = null;
  private sudoFlipActive = false;
  private sudoSpinActive = false;
  private adminUnlocked = false;
  private chaos: ChaosState = createChaosState();

  constructor(
    canvas: HTMLCanvasElement,
    onSnapshot: SnapshotListener,
    initialLevel?: number,
    autostart = false,
    initialStage?: number
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d', { alpha: false }) ?? canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not initialize 2D canvas context.');
    }
    this.ctx = context;
    this.onSnapshot = onSnapshot;
    this.save = loadSave();
    this.ghostStore = loadGhosts();
    this.refreshStarCount();
    this.refreshGhostCount();
    this.sfx.setMuted(this.save.muted);

    const targetLevel = initialLevel !== undefined ? initialLevel : this.save.currentLevel;
    const targetStage =
      initialStage !== undefined
        ? initialStage
        : initialLevel !== undefined
          ? 0
          : this.save.currentStage;
    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, targetLevel));
    this.stageIndex = Math.max(0, Math.min(STAGES_PER_LEVEL - 1, targetStage));
    this.runTimeMs = this.save.runTimeMs;
    this.runDeaths = this.save.runDeaths;
    this.runtime = createLevelRuntime(buildLevelStage(LEVELS[this.levelIndex], this.stageIndex), 0);
    this.particles = createParticlePool(128);
    this.resetGhostForStage();

    this.syncResize();
    this.bindEvents();

    if (autostart) {
      this.start(this.levelIndex, false, this.stageIndex);
    } else {
      this.setPhase('title');
      this.emitSnapshot(true);
    }

    this.resumeLoopIfActive();
  }

  private setPhase(phase: GamePhase): void {
    this.phase = phase;
    if (typeof document !== 'undefined') {
      document.body.dataset.state = phase === 'victory' ? 'gameover' : phase;
    }
  }

  private isPortraitLayout(): boolean {
    return this.viewW < 900 && this.viewH > this.viewW * 0.9;
  }

  resize(): void {
    this.syncResize();
  }

  private syncResize = (): void => {
    const parent = this.canvas.parentElement;
    const rawW = parent ? parent.clientWidth || parent.getBoundingClientRect().width : window.innerWidth;
    const rawH = parent ? parent.clientHeight || parent.getBoundingClientRect().height : window.innerHeight;
    const w = Math.max(240, Math.round(rawW));
    const h = Math.max(240, Math.round(rawH));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const backingW = Math.round(w * dpr);
    const backingH = Math.round(h * dpr);

    if (this.viewW === w && this.viewH === h && this.canvas.width === backingW && this.canvas.height === backingH) {
      return;
    }

    this.viewW = w;
    this.viewH = h;
    if (this.canvas.width !== backingW) this.canvas.width = backingW;
    if (this.canvas.height !== backingH) this.canvas.height = backingH;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (this.rafId === null) {
      this.renderCurrentFrame();
    }
  };

  private handleAudioUnlock = (): void => {
    this.sfx.unlock();
  };

  private handlePointerMove = (e: PointerEvent): void => {
    this.chaos.pointerX = e.clientX;
    this.chaos.pointerY = e.clientY;
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false, capture: true });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('pointerdown', this.handleAudioUnlock, { passive: true });
    window.addEventListener('pointermove', this.handlePointerMove, { passive: true });
    window.addEventListener('touchstart', this.handleAudioUnlock, { passive: true });
    window.addEventListener('blur', this.clearHeldInputs);
    window.addEventListener('pagehide', this.flushPendingPersistence);
    window.addEventListener('beforeunload', this.flushPendingPersistence);
    document.addEventListener('visibilitychange', this.handleVisibility);

    if (typeof ResizeObserver !== 'undefined' && this.canvas.parentElement) {
      this.resizeObserver = new ResizeObserver(this.syncResize);
      this.resizeObserver.observe(this.canvas.parentElement);
    } else {
      window.addEventListener('resize', this.syncResize);
    }
  }

  destroy(): void {
    this.destroyed = true;
    this.pauseLoop();
    this.flushPendingPersistence();
    this.sfx.close();
    window.removeEventListener('keydown', this.handleKeyDown, { capture: true });
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('pointerdown', this.handleAudioUnlock);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('touchstart', this.handleAudioUnlock);
    window.removeEventListener('blur', this.clearHeldInputs);
    window.removeEventListener('pagehide', this.flushPendingPersistence);
    window.removeEventListener('beforeunload', this.flushPendingPersistence);
    document.removeEventListener('visibilitychange', this.handleVisibility);
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    } else {
      window.removeEventListener('resize', this.syncResize);
    }
  }

  private pauseLoop(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  private resumeLoopIfActive(): void {
    if (this.destroyed || this.externalModalOpen || (typeof document !== 'undefined' && document.hidden)) {
      return;
    }
    if (this.rafId === null) {
      this.lastTs = performance.now();
      this.rafId = requestAnimationFrame(this.loop);
    }
  }

  private clearHeldInputs = (): void => {
    this.heldKeys.clear();
    this.jumpQueued = false;
    this.touchLeft = false;
    this.touchRight = false;
    this.touchJump = false;
  };

  private handleVisibility = (): void => {
    if (document.hidden) {
      this.clearHeldInputs();
      if (this.phase === 'playing' || this.phase === 'paused') {
        this.schedulePersistSave(true);
      } else {
        this.flushPendingPersistence();
      }
      this.pauseLoop();
    } else {
      this.resumeLoopIfActive();
    }
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    const target = e.target as HTMLElement | null;
    if (
      this.externalModalOpen ||
      (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable))
    ) {
      return;
    }

    const code = e.code;
    this.sfx.unlock();

    let suppressHotkey = false;
    if (!e.repeat) {
      this.chaos.keystrokeCount += 1;
      suppressHotkey = this.sudoMatcher.shouldSuppressHotkey(e.key, Date.now(), code);
      const matched = this.sudoMatcher.push(e.key, Date.now(), code);
      if (matched) {
        this.executeSudoAction(matched);
        if (code === 'Space') {
          e.preventDefault();
          return;
        }
      }
    }

    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(code)) {
      e.preventDefault();
    }

    if (this.phase === 'title') {
      if ((code === 'Enter' || code === 'Space') && !this.levelsOpen && !this.settingsOpen) {
        this.start(this.levelIndex);
      } else if (code === 'Escape') {
        if (this.settingsOpen) this.setSettingsOpen(false);
        else if (this.levelsOpen) this.setLevelsOpen(false);
      }
      return;
    }

    if (this.phase === 'victory') {
      if (code === 'Escape' && this.settingsOpen) {
        this.setSettingsOpen(false);
      } else if ((code === 'Enter' || code === 'Space') && !this.settingsOpen) {
        this.playAgain();
      }
      return;
    }

    if (code === 'Escape' || (code === 'KeyP' && !suppressHotkey)) {
      if (this.settingsOpen) {
        this.setSettingsOpen(false);
      } else if (this.levelsOpen) {
        this.setLevelsOpen(false);
      } else if (this.phase === 'playing') {
        this.pause();
      } else if (this.phase === 'paused') {
        this.resume();
      }
      return;
    }

    if (code === 'KeyM') {
      this.toggleMute();
      return;
    }

    if (this.phase === 'playing' && !this.levelsOpen && !this.settingsOpen) {
      if (code === 'KeyR' && !suppressHotkey) {
        this.restartLevel();
        return;
      }

      // Allow instant skip of death respawn wait with Space/Jump
      if (this.runtime.player.dead && (code === 'Space' || code === 'ArrowUp' || code === 'KeyW')) {
        this.respawnAttempt();
        return;
      }

      if ((code === 'Space' || code === 'ArrowUp' || code === 'KeyW') && !this.heldKeys.has(code)) {
        this.jumpQueued = true;
      }
    }

    this.heldKeys.add(code);
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.heldKeys.delete(e.code);
  };

  // --- Public UI Actions ---

  setExternalModalOpen(open: boolean): void {
    this.externalModalOpen = open;
    if (open) {
      this.clearHeldInputs();
      this.flushPendingPersistence();
      this.pauseLoop();
    } else {
      this.resumeLoopIfActive();
    }
  }

  start(levelIdx?: number, unlockAudio = true, stageIdx?: number): void {
    if (unlockAudio) {
      this.sfx.unlock();
      this.sfx.playUiClick();
    }
    if (levelIdx !== undefined) {
      this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIdx));
    }
    if (stageIdx !== undefined) {
      this.stageIndex = Math.max(0, Math.min(STAGES_PER_LEVEL - 1, stageIdx));
    } else if (levelIdx !== undefined && levelIdx !== this.save.currentLevel) {
      this.stageIndex = 0;
    }
    this.levelsOpen = false;
    this.settingsOpen = false;
    this.levelDeaths = 0;
    this.save.currentLevel = this.levelIndex;
    this.save.currentStage = this.stageIndex;
    if (!this.adminUnlocked && this.levelIndex > this.save.highestUnlocked) {
      this.save.highestUnlocked = this.levelIndex;
    }
    this.schedulePersistSave(true);
    this.clearHeldInputs();
    this.clearParticles();
    this.chaos.fakeWinOpen = false;
    this.chaos.fakeWinTimer = 0;
    this.chaos.fakeGameOverTimer = 0;
    this.chaos.lyingHealthPct = 0;
    this.chaos.symbolLevelLabel = null;
    this.runtime = createLevelRuntime(buildLevelStage(LEVELS[this.levelIndex], this.stageIndex), 0);
    this.applyPersistentSudoToRuntime();
    this.resetGhostForStage();
    this.setPhase('playing');
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    this.canvas.focus?.();
    this.emitSnapshot(true);
  }

  selectLevel(levelIdx: number): void {
    this.sfx.unlock();
    if (levelIdx < 0 || levelIdx >= LEVELS.length) return;
    const maxUnlocked = this.adminUnlocked ? LEVELS.length - 1 : this.save.highestUnlocked;
    if (levelIdx > maxUnlocked) return;
    this.start(levelIdx, true, 0);
  }

  enableAdminMode(): void {
    this.sfx.unlock();
    this.sfx.playPowerup();
    this.adminUnlocked = true;
    this.emitSnapshot(true);
  }

  disableAdminMode(): void {
    this.sfx.unlock();
    this.sfx.playUiClick();
    this.adminUnlocked = false;
    this.emitSnapshot(true);
  }

  saveAdminUnlockToDevice(): void {
    if (!this.adminUnlocked) return;
    this.sfx.unlock();
    this.sfx.playStar(3);
    this.save.highestUnlocked = LEVELS.length - 1;
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  launchAdminStage(levelIdx: number, stageIdx: number): void {
    if (!this.adminUnlocked) return;
    this.start(levelIdx, true, stageIdx);
  }

  private applyMischievousChaos(): void {
    if (this.save.gameMode !== 'chaos') return;
    const entropy = mixEntropy(
      Date.now(),
      this.chaos.keystrokeCount + 13,
      this.chaos.pointerX,
      this.chaos.pointerY
    );
    if (entropy < 0.28) {
      const p = this.runtime.player;
      p.gravityDir = p.gravityDir === 1 ? -1 : 1;
      p.grounded = false;
      p.coyoteTimer = 0;
      this.runtime.shakeTrauma = Math.max(this.runtime.shakeTrauma, 0.28);
    } else if (entropy < 0.54) {
      this.chaos.enemySwapTimer = 4;
      this.runtime.flashTimer = 0.08;
    }
  }

  pause(): void {
    if (this.phase !== 'playing') return;
    this.sfx.playUiClick();
    this.applyMischievousChaos();
    this.clearHeldInputs();
    this.schedulePersistSave(true);
    this.setPhase('paused');
    this.emitSnapshot(true);
  }

  resume(): void {
    if (this.phase !== 'paused') return;
    this.sfx.playUiClick();
    this.levelsOpen = false;
    this.settingsOpen = false;
    this.clearHeldInputs();
    this.setPhase('playing');
    this.lastTs = performance.now();
    this.emitSnapshot(true);
  }

  goToTitle(): void {
    this.sfx.playUiClick();
    this.levelsOpen = false;
    this.settingsOpen = false;
    this.clearHeldInputs();
    this.clearParticles();
    this.floatingTexts.length = 0;
    this.chaos.fakeWinOpen = false;
    this.chaos.fakeWinTimer = 0;
    this.chaos.fakeGameOverTimer = 0;
    this.chaos.symbolLevelLabel = null;
    this.save.currentLevel = this.levelIndex;
    this.save.currentStage = this.stageIndex;
    this.schedulePersistSave(true);
    this.runtime = createLevelRuntime(buildLevelStage(LEVELS[this.levelIndex], this.stageIndex), 0);
    this.resetGhostForStage();
    this.setPhase('title');
    this.emitSnapshot(true);
  }

  restartLevel(): void {
    this.sfx.unlock();
    this.sfx.playUiClick();
    this.levelsOpen = false;
    this.settingsOpen = false;
    this.clearHeldInputs();
    this.clearParticles();
    this.chaos.fakeWinOpen = false;
    this.chaos.fakeWinTimer = 0;
    this.chaos.lyingHealthPct = 0;
    this.runtime = createLevelRuntime(buildLevelStage(LEVELS[this.levelIndex], this.stageIndex), this.levelDeaths);
    this.applyPersistentSudoToRuntime();
    this.applyMischievousChaos();
    this.resetGhostForStage();
    this.setPhase('playing');
    this.emitSnapshot(true);
  }

  playAgain(): void {
    this.runTimeMs = 0;
    this.runDeaths = 0;
    this.save.runTimeMs = 0;
    this.save.runDeaths = 0;
    this.save.currentLevel = 0;
    this.save.currentStage = 0;
    this.start(0, true, 0);
  }

  setLevelsOpen(open: boolean): void {
    this.sfx.unlock();
    this.sfx.playUiClick();
    this.levelsOpen = open;
    if (open) {
      this.settingsOpen = false;
      this.clearHeldInputs();
    }
    this.emitSnapshot(true);
  }

  setSettingsOpen(open: boolean): void {
    this.sfx.unlock();
    this.sfx.playUiClick();
    this.settingsOpen = open;
    if (open) {
      this.levelsOpen = false;
      this.clearHeldInputs();
    }
    this.emitSnapshot(true);
  }

  setTheme(theme: ThemeId): void {
    this.sfx.unlock();
    this.sfx.playUiClick();
    this.save.theme = theme;
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  setGameMode(mode: GameMode): void {
    const clean = sanitizeGameMode(mode);
    this.sfx.unlock();
    this.sfx.playUiClick();
    this.save.gameMode = clean;
    this.chaos = createChaosState();
    if (clean !== 'chaos') {
      this.runtime.targetRotationDeg = this.sudoSpinActive ? 180 : 0;
      const p = this.runtime.player;
      if (this.sudoScaleOverride === null && Math.abs(p.sizeScale - 1) > 0.01 && p.sizeScale < 0.45) {
        p.w = PLAYER_W;
        p.h = PLAYER_H;
        p.sizeScale = 1;
      }
    }
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  triggerFakeWinTrap(): void {
    this.sfx.unlock();
    this.chaos.fakeWinOpen = false;
    this.chaos.fakeWinTimer = 0;
    const p = this.runtime.player;
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    this.runtime.shakeTrauma = Math.max(this.runtime.shakeTrauma, 0.55);
    this.runtime.flashTimer = 0.14;
    spawnBurst(this.particles, cx, cy, 26, '#DC2626', 80, 260, 3, 6, 540, 0.55);
    if (this.phase === 'playing' && !p.dead && !p.cleared && !this.sudo.godMode) {
      p.dead = true;
      p.deathTimer = 0.58;
      this.runtime.pendingEvents.push({ type: 'death', x: cx, y: cy, cause: 'spike' });
      this.runtime.quipText = 'TRAP! FAKE VICTORY';
      this.runtime.quipTimer = 1.4;
    } else {
      this.sfx.playTrap();
    }
    this.emitSnapshot(true);
  }

  toggleMute(): void {
    this.sfx.unlock();
    const next = !this.save.muted;
    this.save.muted = next;
    this.sfx.setMuted(next);
    persistSave(this.save);
    if (!next) this.sfx.playUiClick();
    this.emitSnapshot(true);
  }

  toggleTouchControls(): void {
    const current = this.save.showTouchControls;
    const next = current === null ? true : !current;
    this.save.showTouchControls = next;
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  setTouchMode(mode: boolean | null): void {
    this.sfx.unlock();
    this.sfx.playUiClick();
    this.save.showTouchControls = mode;
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  setPlayerSkin(skin: PlayerSkinId): void {
    this.sfx.unlock();
    this.sfx.playPowerup();
    this.save.playerSkin = sanitizePlayerSkin(skin);
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  setPlayerColor(color: string | null): void {
    this.sfx.unlock();
    this.sfx.playUiClick();
    this.save.playerColor = sanitizePlayerColor(color);
    persistSave(this.save);
    this.emitSnapshot(true);
  }

  setChampionName(name: string): void {
    const clean = sanitizeChampionName(name);
    if (clean === this.save.championName && (this.phase !== 'victory' || this.save.history[0]?.championName === (clean || undefined))) {
      return;
    }
    this.save.championName = clean;
    if (this.phase === 'victory' && this.save.history.length > 0) {
      const [latest, ...rest] = this.save.history;
      this.save.history = [
        clean ? { ...latest, championName: clean } : { ...latest, championName: undefined },
        ...rest,
      ];
    }
    this.schedulePersistSave(true);
    this.emitSnapshot(true);
  }

  toggleGhost(): void {
    this.sfx.unlock();
    this.sfx.playUiClick();
    this.save.ghostEnabled = !this.save.ghostEnabled;
    persistSave(this.save);
    this.syncGhostDataset();
    this.emitSnapshot(true);
  }

  clearGhosts(): void {
    this.sfx.unlock();
    this.sfx.playUiClick();
    this.ghostStore = {};
    this.activeGhost = null;
    this.refreshGhostCount();
    this.schedulePersistGhosts(true);
    this.syncGhostDataset();
    this.emitSnapshot(true);
  }

  resetAllLevels(): void {
    this.sfx.unlock();
    this.sfx.playUiClick();
    if (this.saveFlushTimer !== null) {
      window.clearTimeout(this.saveFlushTimer);
      this.saveFlushTimer = null;
    }
    this.saveDirty = false;
    this.save = createResetSave(this.save);
    this.ghostStore = {};
    this.activeGhost = null;
    this.refreshStarCount();
    this.refreshGhostCount();
    this.schedulePersistGhosts(true);
    this.syncGhostDataset();
    persistResetSave(this.save);

    this.levelIndex = 0;
    this.stageIndex = 0;
    this.levelDeaths = 0;
    this.runDeaths = 0;
    this.runTimeMs = 0;
    this.victoryRunDeaths = 0;
    this.victoryRunTimeMs = 0;
    this.levelsOpen = false;
    this.settingsOpen = false;
    this.clearHeldInputs();
    this.clearParticles();

    if (this.phase === 'title') {
      this.runtime = createLevelRuntime(buildLevelStage(LEVELS[0], 0), 0);
      this.applyPersistentSudoToRuntime();
      this.resetGhostForStage();
      this.emitSnapshot(true);
    } else {
      this.start(0, false, 0);
    }
  }

  private refreshStarCount(): void {
    this.cachedTotalStars = countTotalStars(this.save.levelStars);
  }

  private refreshGhostCount(): void {
    this.cachedGhostCount = Object.keys(this.ghostStore).length;
  }

  private syncSaveFields(): void {
    this.save.currentLevel = this.levelIndex;
    this.save.currentStage = this.stageIndex;
    this.save.runTimeMs = this.runTimeMs;
    this.save.runDeaths = this.runDeaths;
  }

  private schedulePersistSave(immediate = false): void {
    this.syncSaveFields();
    this.saveDirty = true;
    if (immediate) {
      if (this.saveFlushTimer !== null) {
        window.clearTimeout(this.saveFlushTimer);
        this.saveFlushTimer = null;
      }
      this.saveDirty = false;
      persistSave(this.save);
      return;
    }
    if (this.saveFlushTimer === null && typeof window !== 'undefined') {
      this.saveFlushTimer = window.setTimeout(() => {
        this.saveFlushTimer = null;
        if (this.saveDirty) {
          this.saveDirty = false;
          this.syncSaveFields();
          persistSave(this.save);
        }
      }, 90);
    }
  }

  private schedulePersistGhosts(immediate = false): void {
    this.ghostDirty = true;
    if (immediate) {
      if (this.ghostFlushTimer !== null) {
        window.clearTimeout(this.ghostFlushTimer);
        this.ghostFlushTimer = null;
      }
      this.ghostDirty = false;
      persistGhosts(this.ghostStore);
      return;
    }
    if (this.ghostFlushTimer === null && typeof window !== 'undefined') {
      this.ghostFlushTimer = window.setTimeout(() => {
        this.ghostFlushTimer = null;
        if (this.ghostDirty) {
          this.ghostDirty = false;
          persistGhosts(this.ghostStore);
        }
      }, 120);
    }
  }

  private flushPendingPersistence = (): void => {
    if (this.saveFlushTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.saveFlushTimer);
      this.saveFlushTimer = null;
    }
    if (this.ghostFlushTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.ghostFlushTimer);
      this.ghostFlushTimer = null;
    }
    if (this.saveDirty || this.phase === 'playing' || this.phase === 'paused') {
      this.saveDirty = false;
      this.syncSaveFields();
      persistSave(this.save);
    }
    if (this.ghostDirty) {
      this.ghostDirty = false;
      persistGhosts(this.ghostStore);
    }
  };

  private resetGhostForStage(): void {
    const key = makeStageKey(this.levelIndex, this.stageIndex);
    this.activeGhost = this.ghostStore[key] ?? null;
    this.attemptFinalized = false;
    this.ghostRecorder.reset();
    this.ghostRecorder.record(0, this.runtime.player, this.runtime.doors, true);
    this.syncGhostDataset();
  }

  private finalizeGhost(completed: boolean): void {
    if (this.attemptFinalized) return;
    this.attemptFinalized = true;
    const key = makeStageKey(this.levelIndex, this.stageIndex);
    const candidate = this.ghostRecorder.finish(
      key,
      completed,
      this.runtime.elapsed,
      this.runtime.player,
      this.runtime.doors
    );
    const existing = this.ghostStore[key] ?? null;
    if (isBetterGhost(candidate, existing)) {
      this.ghostStore[key] = candidate;
      this.activeGhost = candidate;
      this.refreshGhostCount();
      this.schedulePersistGhosts();
      this.syncGhostDataset();
    }
  }

  private syncGhostDataset(): void {
    const ds = this.canvas.dataset;
    ds.ghostActive = this.save.ghostEnabled && this.activeGhost !== null ? 'true' : 'false';
    ds.ghostCompleted = this.activeGhost?.completed ? 'true' : 'false';
    ds.ghostFrames = String(this.activeGhost?.frames.length ?? 0);
    ds.ghostMs = String(this.activeGhost?.durationMs ?? 0);
  }

  private currentPalette(): Palette {
    if (this.cachedPaletteLevel !== this.levelIndex || this.cachedPaletteTheme !== this.save.theme) {
      this.cachedPaletteLevel = this.levelIndex;
      this.cachedPaletteTheme = this.save.theme;
      this.cachedPalette = applyTheme(LEVELS[this.levelIndex].palette, this.save.theme);
    }
    return this.cachedPalette;
  }

  // Virtual touch controls API (called by TouchControls.tsx)
  setTouchMove(left: boolean, right: boolean): void {
    this.sfx.unlock();
    if (left && !this.touchLeft) {
      const matched = this.sudoMatcher.push('ArrowLeft');
      if (matched) this.executeSudoAction(matched);
    }
    if (right && !this.touchRight) {
      const matched = this.sudoMatcher.push('ArrowRight');
      if (matched) this.executeSudoAction(matched);
    }
    this.touchLeft = left;
    this.touchRight = right;
  }

  setTouchJump(pressed: boolean): void {
    this.sfx.unlock();
    if (pressed && !this.touchJump) {
      const matched = this.sudoMatcher.push('ArrowUp');
      if (matched) this.executeSudoAction(matched);
      if (this.phase === 'playing' && this.runtime.player.dead) {
        this.respawnAttempt();
      } else {
        this.jumpQueued = true;
      }
    }
    this.touchJump = pressed;
  }

  private clearParticles(): void {
    for (let i = 0; i < this.particles.length; i++) {
      this.particles[i].active = false;
    }
  }

  private respawnAttempt(): void {
    this.clearParticles();
    this.chaos.lyingHealthPct = 0;
    this.runtime = createLevelRuntime(buildLevelStage(LEVELS[this.levelIndex], this.stageIndex), this.levelDeaths);
    this.applyPersistentSudoToRuntime();
    this.resetGhostForStage();
    this.jumpQueued = false;
    this.emitSnapshot(true);
  }

  private applyPersistentSudoToRuntime(): void {
    const p = this.runtime.player;
    if (this.sudoScaleOverride !== null) {
      const clamped = this.sudoScaleOverride;
      const oldH = p.h;
      const newW = Math.round(PLAYER_W * clamped);
      const newH = Math.round(PLAYER_H * clamped);
      p.x += (p.w - newW) / 2;
      p.y += oldH - newH;
      p.w = newW;
      p.h = newH;
      p.sizeScale = clamped;
    }
    if (this.sudoFlipActive) {
      p.gravityDir = p.gravityDir === 1 ? -1 : 1;
    }
    if (this.sudoSpinActive) {
      this.runtime.targetRotationDeg = 180;
      this.runtime.roomRotationDeg = 180;
    }
  }

  private hasActiveSuperpower(): boolean {
    return (
      this.sudo.godMode ||
      this.sudo.counterShield ||
      this.sudo.speedMult > 1.2 ||
      this.sudo.infiniteJump ||
      this.sudo.moonGravity ||
      this.sudo.slowMo ||
      this.sudoScaleOverride !== null ||
      this.sudoFlipActive ||
      this.sudoSpinActive
    );
  }

  playFireworkPop(pitchScale = 1): void {
    this.sfx.playFireworkBurst(pitchScale);
  }

  private executeSudoAction(action: SudoAction): void {
    const rt = this.runtime;
    const p = rt.player;
    const cx = p.x + p.w / 2;
    const cy = p.y + p.h / 2;
    let cueColor = '#FACC15';

    switch (action) {
      case 'immortal':
        this.sudo.godMode = !this.sudo.godMode;
        cueColor = '#22D3EE';
        break;
      case 'counterShield':
        this.sudo.counterShield = !this.sudo.counterShield;
        cueColor = '#FACC15';
        break;
      case 'superSpeed':
        this.sudo.speedMult = this.sudo.speedMult > 1.2 ? 1 : 1.85;
        cueColor = '#38BDF8';
        break;
      case 'skipStage':
        this.levelsOpen = false;
        this.settingsOpen = false;
        if (this.phase !== 'playing') this.start(this.levelIndex, false, this.stageIndex);
        this.handleLevelCleared();
        return;
      case 'nextLevel':
        this.start(Math.min(LEVELS.length - 1, this.levelIndex + 1), false, 0);
        return;
      case 'prevLevel':
        this.start(Math.max(0, this.levelIndex - 1), false, 0);
        return;
      case 'instantWin':
        this.victoryRunDeaths = this.runDeaths;
        this.victoryRunTimeMs = this.runTimeMs;
        this.save.highestUnlocked = LEVELS.length - 1;
        this.save.finishes += 1;
        this.schedulePersistSave(true);
        this.sfx.playVictory(this.hasActiveSuperpower());
        this.clearHeldInputs();
        this.setPhase('victory');
        this.emitSnapshot(true);
        return;
      case 'unlockAll':
        this.save.highestUnlocked = LEVELS.length - 1;
        this.schedulePersistSave(true);
        this.emitSnapshot(true);
        cueColor = '#4ADE80';
        break;
      case 'maxStars':
        this.save.levelStars[this.levelIndex] = STAGES_PER_LEVEL;
        if (!this.save.completedLevels.includes(this.levelIndex)) {
          this.save.completedLevels.push(this.levelIndex);
        }
        this.refreshStarCount();
        this.schedulePersistSave(true);
        this.emitSnapshot(true);
        cueColor = '#FACC15';
        break;
      case 'warpSummit':
        this.start(LEVELS.length - 1, false, 0);
        return;
      case 'teleportDoor': {
        const door =
          rt.doors.find((d) => !d.fake && d.active && d.visible) ??
          rt.doors.find((d) => !d.fake);
        if (door) {
          door.active = true;
          door.visible = true;
          p.x = door.x + (door.w - p.w) / 2;
          p.y = door.y + (door.h - p.h);
          p.vx = 0;
          p.vy = 0;
          if (this.phase === 'playing') {
            p.cleared = true;
            p.clearTimer = 0.08;
          }
        }
        cueColor = '#4ADE80';
        break;
      }
      case 'wipeHazards':
        for (const s of rt.saws) s.active = false;
        for (const sp of rt.spikes) {
          sp.active = false;
          sp.popping = false;
          sp.popProgress = 0;
        }
        rt.cannons.length = 0;
        rt.projectiles.length = 0;
        rt.clone = null;
        cueColor = '#F87171';
        break;
      case 'infiniteJump':
        this.sudo.infiniteJump = !this.sudo.infiniteJump;
        cueColor = '#A78BFA';
        break;
      case 'moonGravity':
        this.sudo.moonGravity = !this.sudo.moonGravity;
        cueColor = '#CBD5E1';
        break;
      case 'slowMotion':
        this.sudo.slowMo = !this.sudo.slowMo;
        cueColor = '#60A5FA';
        break;
      case 'flipGravity':
        this.sudoFlipActive = !this.sudoFlipActive;
        p.gravityDir = p.gravityDir === 1 ? -1 : 1;
        p.grounded = false;
        p.coyoteTimer = 0;
        cueColor = '#F472B6';
        break;
      case 'spinRoom':
        this.sudoSpinActive = !this.sudoSpinActive;
        rt.targetRotationDeg = this.sudoSpinActive ? 180 : 0;
        cueColor = '#FB923C';
        break;
      case 'miniSize': {
        this.sudoScaleOverride = this.sudoScaleOverride === 0.58 ? null : 0.58;
        const scale = this.sudoScaleOverride ?? 1;
        const oldH = p.h;
        const newW = Math.round(PLAYER_W * scale);
        const newH = Math.round(PLAYER_H * scale);
        p.x += (p.w - newW) / 2;
        p.y += oldH - newH;
        p.w = newW;
        p.h = newH;
        p.sizeScale = scale;
        cueColor = '#2DD4BF';
        break;
      }
      case 'megaSize': {
        this.sudoScaleOverride = this.sudoScaleOverride === 1.45 ? null : 1.45;
        const scale = this.sudoScaleOverride ?? 1;
        const oldH = p.h;
        const newW = Math.round(PLAYER_W * scale);
        const newH = Math.round(PLAYER_H * scale);
        p.x += (p.w - newW) / 2;
        p.y += oldH - newH;
        p.w = newW;
        p.h = newH;
        p.sizeScale = scale;
        cueColor = '#FB7185';
        break;
      }
      case 'resetAll':
        this.sudo = createDefaultSudoModifiers();
        this.sudoScaleOverride = null;
        this.sudoFlipActive = false;
        this.sudoSpinActive = false;
        p.gravityDir = rt.def.gravity ?? 1;
        p.w = PLAYER_W;
        p.h = PLAYER_H;
        p.sizeScale = 1;
        rt.targetRotationDeg = 0;
        cueColor = '#E2E8F0';
        break;
    }

    this.runtime.flashTimer = 0.09;
    this.runtime.shakeTrauma = Math.max(this.runtime.shakeTrauma, 0.25);
    this.sfx.playPowerup();
    spawnBurst(this.particles, cx, cy, 20, cueColor, 50, 195, 3, 6, 180, 0.45);
    this.emitSnapshot(true);
  }

  private readInput(): InputState {
    const left = this.touchLeft || this.heldKeys.has('ArrowLeft') || this.heldKeys.has('KeyA');
    const right = this.touchRight || this.heldKeys.has('ArrowRight') || this.heldKeys.has('KeyD');
    const jump = this.touchJump || this.heldKeys.has('Space') || this.heldKeys.has('ArrowUp') || this.heldKeys.has('KeyW');
    const sprint = this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight');
    const jumpJustPressed = this.jumpQueued;
    this.jumpQueued = false;
    return { left, right, jump, jumpJustPressed, sprint };
  }

  private drainEvents(): void {
    const events = this.runtime.pendingEvents;
    const pal = this.currentPalette();
    for (let i = 0; i < events.length; i++) {
      const ev = events[i];
      switch (ev.type) {
        case 'jump':
          this.sfx.playJump();
          spawnBurst(
            this.particles,
            this.runtime.player.x + this.runtime.player.w / 2,
            this.runtime.player.gravityDir === 1 ? this.runtime.player.y + this.runtime.player.h : this.runtime.player.y,
            5,
            pal.tileAccent,
            25,
            95,
            2,
            4,
            180,
            0.28
          );
          break;
        case 'land':
          this.sfx.playLand();
          spawnBurst(
            this.particles,
            this.runtime.player.x + this.runtime.player.w / 2,
            this.runtime.player.gravityDir === 1 ? this.runtime.player.y + this.runtime.player.h : this.runtime.player.y,
            4,
            pal.tileAccent,
            20,
            70,
            2,
            3.5,
            150,
            0.24
          );
          break;
        case 'step':
          this.sfx.playStep();
          break;
        case 'trap':
          this.sfx.playTrap();
          break;
        case 'doorMove':
          this.sfx.playDoorMove();
          break;
        case 'button':
          this.sfx.playButton();
          break;
        case 'gravity':
          this.sfx.playGravity();
          break;
        case 'counter':
          this.sfx.playButton();
          spawnBurst(this.particles, ev.x, ev.y, 18, ev.color, 70, 240, 3, 6, 480, 0.48);
          break;
        case 'death': {
          this.finalizeGhost(false);
          if (this.save.gameMode === 'chaos' && this.chaos.desyncAudio) {
            this.sfx.playVictory(false);
          } else {
            this.sfx.playDeath(ev.cause);
          }
          this.hitstopTimer = 0.03;
          this.levelDeaths += 1;
          this.runDeaths += 1;
          this.save.totalDeaths += 1;
          this.schedulePersistSave();
          const quip = pickTrollQuip(ev.cause, this.deathQuipCounter++, this.runtime.def.quips);
          spawnFloatingText(this.floatingTexts, quip, ev.x, ev.y, ev.cause, 1.75);
          this.canvas.dataset.lastTrollText = quip;
          this.canvas.dataset.lastDeathCause = ev.cause;
          spawnBurst(
            this.particles,
            ev.x,
            ev.y,
            22,
            ev.cause === 'saw' ? pal.saw : pal.player,
            60,
            260,
            3,
            6,
            620,
            0.55
          );
          this.emitSnapshot(true);
          break;
        }
        case 'clear': {
          this.finalizeGhost(true);
          if (this.save.gameMode === 'chaos' && this.chaos.desyncAudio) {
            this.chaos.fakeGameOverTimer = 1.1;
          }
          this.sfx.playClear();
          const cx = this.runtime.player.x + this.runtime.player.w / 2;
          const cy = this.runtime.player.y + this.runtime.player.h / 2;
          spawnBurst(
            this.particles,
            cx,
            cy,
            16,
            pal.doorFill,
            50,
            190,
            3,
            5.5,
            220,
            0.48
          );
          if (this.hasActiveSuperpower()) {
            this.sfx.playFireworkBurst(0.95 + this.stageIndex * 0.12);
            const fwColors = ['#FACC15', '#22D3EE', '#F472B6', '#4ADE80'];
            for (let b = 0; b < fwColors.length; b++) {
              const ox = (b - 1.5) * 42;
              const oy = -26 - (b % 2) * 28;
              spawnBurst(this.particles, cx + ox, cy + oy, 12, fwColors[b], 55, 220, 2.5, 5, 210, 0.65);
            }
          }
          this.emitSnapshot(true);
          break;
        }
      }
    }
    events.length = 0;
  }

  private handleLevelCleared(): void {
    const idx = this.levelIndex;
    const earnedStarsNow = this.stageIndex + 1;
    const prevStars = this.save.levelStars[idx] ?? 0;
    if (earnedStarsNow > prevStars) {
      this.save.levelStars[idx] = earnedStarsNow;
      this.refreshStarCount();
      this.sfx.playStar(earnedStarsNow);
    }

    // Stages 1 & 2 advance INSIDE the same level (earning Star 1, then Star 2!)
    if (this.stageIndex + 1 < STAGES_PER_LEVEL) {
      this.stageIndex += 1;
      this.schedulePersistSave(true);
      this.clearParticles();
      this.runtime = createLevelRuntime(buildLevelStage(LEVELS[idx], this.stageIndex), this.levelDeaths);
      this.applyPersistentSudoToRuntime();
      this.resetGhostForStage();
      this.runtime.quipText = `★ STAR ${earnedStarsNow}! STAGE ${this.stageIndex + 1}/3`;
      this.runtime.quipTimer = 1.65;
      this.emitSnapshot(true);
      return;
    }

    // Stage 3 cleared -> full 3/3 Stars for this level!
    this.save.levelStars[idx] = STAGES_PER_LEVEL;
    this.refreshStarCount();
    if (!this.save.completedLevels.includes(idx)) {
      this.save.completedLevels.push(idx);
    }
    const prevBest = this.save.bestDeaths[idx];
    if (prevBest === undefined || this.levelDeaths < prevBest) {
      this.save.bestDeaths[idx] = this.levelDeaths;
    }
    if (idx + 1 > this.save.highestUnlocked && idx + 1 < LEVELS.length) {
      this.save.highestUnlocked = idx + 1;
    }

    if (idx + 1 >= LEVELS.length) {
      // Beat all 100 levels × 3 stages = 300 stars!
      this.victoryRunDeaths = this.runDeaths;
      this.victoryRunTimeMs = this.runTimeMs;
      this.save.finishes += 1;
      const entry = {
        id: `${Date.now()}-${this.save.finishes}`,
        completedAt: new Date().toISOString(),
        totalDeaths: this.runDeaths,
        totalTimeMs: this.runTimeMs,
        levelsCleared: LEVELS.length,
        ...(this.save.championName ? { championName: this.save.championName } : {}),
      };
      this.save.history = [entry, ...this.save.history].slice(0, 12);
      if (this.save.bestTotalTimeMs === null || this.runTimeMs < this.save.bestTotalTimeMs) {
        this.save.bestTotalTimeMs = this.runTimeMs;
      }
      this.save.currentLevel = LEVELS.length - 1;
      this.save.currentStage = STAGES_PER_LEVEL - 1;
      this.schedulePersistSave(true);
      this.sfx.playVictory(this.hasActiveSuperpower());
      this.clearHeldInputs();
      this.setPhase('victory');
      this.emitSnapshot(true);
      return;
    }

    this.levelIndex = idx + 1;
    this.stageIndex = 0;
    this.levelDeaths = 0;
    this.schedulePersistSave(true);
    this.clearParticles();
    this.runtime = createLevelRuntime(buildLevelStage(LEVELS[this.levelIndex], 0), 0);
    this.applyPersistentSudoToRuntime();
    this.resetGhostForStage();
    this.runtime.quipText = `★★★ LEVEL ${idx + 1} COMPLETE!`;
    this.runtime.quipTimer = 1.65;
    this.emitSnapshot(true);
  }

  private renderCurrentFrame(): void {
    const ghostSample =
      this.save.ghostEnabled && this.phase !== 'title'
        ? sampleGhostFrame(this.activeGhost, this.runtime.elapsed)
        : null;

    renderGame(
      this.ctx,
      this.viewW,
      this.viewH,
      this.runtime,
      this.particles,
      this.phase,
      this.totalTimeSec,
      this.isPortraitLayout(),
      this.currentPalette(),
      ghostSample,
      this.floatingTexts,
      {
        godMode: this.sudo.godMode,
        counterShield: this.sudo.counterShield,
        speedBoost:
          this.sudo.speedMult > 1.2 ||
          this.heldKeys.has('ShiftLeft') ||
          this.heldKeys.has('ShiftRight'),
        skin: this.save.playerSkin,
        customColor:
          this.save.gameMode === 'chaos' && this.chaos.enemySwapTimer > 0
            ? '#DC2626'
            : this.save.playerColor,
      }
    );
  }

  private loop = (ts: number): void => {
    if (this.destroyed || this.externalModalOpen || (typeof document !== 'undefined' && document.hidden)) {
      this.rafId = null;
      return;
    }
    const rawDt = Math.max(0, (ts - this.lastTs) / 1000);
    this.lastTs = ts;
    const dt = Math.min(rawDt, 0.05);
    this.totalTimeSec += dt;

    if (this.phase === 'title') {
      // Ambient spinning sawblades on title stage
      for (const s of this.runtime.saws) {
        s.angle += (s.spinSpeed ?? 7) * 0.55 * dt;
      }
    } else if (this.phase === 'playing' && !this.levelsOpen && !this.settingsOpen) {
      this.runTimeMs += dt * 1000;
      if (this.hitstopTimer > 0) {
        this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
        this.runtime.flashTimer = Math.max(0, this.runtime.flashTimer - dt);
      } else {
        const input = this.readInput();
        const isChaos = this.save.gameMode === 'chaos';
        let simDt = this.sudo.slowMo ? dt * 0.45 : dt;

        if (this.save.gameMode === 'legend') {
          simDt *= 1.38;
        } else if (isChaos) {
          simDt *= 1.22;
          if (this.chaos.fakeWinOpen) {
            this.chaos.fakeWinTimer -= dt;
            if (this.chaos.fakeWinTimer <= 0) {
              this.chaos.fakeWinOpen = false;
              this.chaos.fakeWinTimer = 0;
              this.emitSnapshot(true, ts);
            }
          }
          if (this.chaos.fakeGameOverTimer > 0) {
            this.chaos.fakeGameOverTimer = Math.max(0, this.chaos.fakeGameOverTimer - dt);
          }
          if (this.chaos.enemySwapTimer > 0) {
            this.chaos.enemySwapTimer = Math.max(0, this.chaos.enemySwapTimer - dt);
          }
          if (this.chaos.boundaryCooldown > 0) {
            this.chaos.boundaryCooldown = Math.max(0, this.chaos.boundaryCooldown - dt);
          }
          this.chaos.nextScrambleTimer -= dt;
          if (this.chaos.nextScrambleTimer <= 0) {
            const entropy = mixEntropy(
              Date.now(),
              this.chaos.keystrokeCount,
              this.chaos.pointerX,
              this.chaos.pointerY
            );
            mutateChaosRules(this.chaos, this.runtime.tiles.length, entropy);
            this.emitSnapshot(true, ts);
          }
          if (this.chaos.idleAcceleratesTime && !input.left && !input.right && !input.jump) {
            simDt *= 1.75;
          }

          const p = this.runtime.player;
          const pcx = p.x + p.w / 2;
          const pcy = p.y + p.h / 2;
          let nearDanger = false;
          for (let i = 0; i < this.runtime.saws.length; i++) {
            const s = this.runtime.saws[i];
            if (!s.active) continue;
            const dx = pcx - s.x;
            const dy = pcy - s.y;
            if (dx * dx + dy * dy < (s.r + 72) * (s.r + 72)) {
              nearDanger = true;
              break;
            }
          }
          if (!nearDanger) {
            for (let i = 0; i < this.runtime.spikes.length; i++) {
              const sp = this.runtime.spikes[i];
              if (!sp.active || sp.popProgress < 0.25) continue;
              const sx = sp.x + sp.w / 2;
              const sy = sp.y + sp.h / 2;
              if (Math.abs(pcx - sx) < 62 && Math.abs(pcy - sy) < 62) {
                nearDanger = true;
                break;
              }
            }
          }
          if (!p.dead && !p.cleared) {
            const healthRes = tickLyingHealth(this.chaos, nearDanger, dt);
            if (healthRes.killed && !this.sudo.godMode) {
              p.dead = true;
              p.deathTimer = 0.56;
              this.runtime.pendingEvents.push({ type: 'death', x: pcx, y: pcy, cause: 'spike' });
            }
          }

          // Edge boundary betrayal in Chaos mode
          if (!p.dead && !p.cleared && this.chaos.boundaryCooldown <= 0 && (p.x <= 1 || p.x + p.w >= WORLD_W - 1)) {
            this.chaos.boundaryCooldown = 2.6;
            const edgeEntropy = mixEntropy(
              Date.now(),
              this.chaos.keystrokeCount + 19,
              this.chaos.pointerX,
              this.chaos.pointerY
            );
            const effect = pickBoundaryChaos(edgeEntropy);
            if (effect === 'hud_corner') {
              p.x = 24;
              p.y = 32;
              p.vx = 0;
              p.vy = 0;
            } else if (effect === 'shrink_tiny') {
              const scale = 0.38;
              const oldH = p.h;
              const newW = Math.max(6, Math.round(PLAYER_W * scale));
              const newH = Math.max(10, Math.round(PLAYER_H * scale));
              p.x += (p.w - newW) / 2;
              p.y += oldH - newH;
              p.w = newW;
              p.h = newH;
              p.sizeScale = scale;
            } else {
              this.runtime.targetRotationDeg = this.runtime.targetRotationDeg === 180 ? 0 : 180;
            }
            this.runtime.shakeTrauma = Math.max(this.runtime.shakeTrauma, 0.32);
          }
        }

        const result = stepSimulation(this.runtime, input, simDt, this.sudo, isChaos ? this.chaos : null);
        this.drainEvents();
        if (!this.attemptFinalized && !this.runtime.player.dead && !this.runtime.player.cleared) {
          this.ghostRecorder.record(this.runtime.elapsed, this.runtime.player, this.runtime.doors);
        }
        if (result.shouldRespawn) {
          this.respawnAttempt();
        } else if (result.shouldAdvanceLevel) {
          this.handleLevelCleared();
        }
      }
      updateParticles(this.particles, dt);
      updateFloatingTexts(this.floatingTexts, dt);

      // Push HUD timer snapshot at most ~4Hz so React stays ultra-light
      if (ts - this.lastHudPushTs > 250) {
        this.emitSnapshot(false, ts);
      }
    } else {
      updateParticles(this.particles, dt * 0.4);
      updateFloatingTexts(this.floatingTexts, dt * 0.35);
    }

    this.renderCurrentFrame();
    this.rafId = requestAnimationFrame(this.loop);
  };

  private emitSnapshot(force: boolean, ts = performance.now()): void {
    if (!force && ts - this.lastHudPushTs < 200) return;
    this.lastHudPushTs = ts;
    const def = this.runtime.def;
    const tier = getHardnessTier(this.levelIndex);
    this.onSnapshot({
      phase: this.phase,
      levelIndex: this.levelIndex,
      levelCount: LEVELS.length,
      stageIndex: this.stageIndex,
      stageCount: STAGES_PER_LEVEL,
      levelName: def.name,
      levelDifficulty: def.difficultyLabel ?? (this.levelIndex < 2 ? 'EASY' : 'BRUTAL'),
      hardnessPct: tier.hardnessPct,
      hardnessTitle: tier.title,
      invertedActive: this.runtime.player.invertedPermanent || this.runtime.player.invertedTimer > 0,
      levelDeaths: this.levelDeaths,
      totalDeaths: this.save.totalDeaths,
      runTimeMs: this.runTimeMs,
      bestTotalTimeMs: this.save.bestTotalTimeMs,
      finishes: this.save.finishes,
      history: this.save.history,
      highestUnlocked: this.adminUnlocked ? LEVELS.length - 1 : this.save.highestUnlocked,
      completedLevels: this.save.completedLevels,
      bestDeaths: this.save.bestDeaths,
      levelStars: this.save.levelStars,
      totalStars: this.cachedTotalStars,
      maxStars: LEVELS.length * STAGES_PER_LEVEL,
      muted: this.save.muted,
      theme: this.save.theme,
      ghostEnabled: this.save.ghostEnabled,
      hasGhost: this.activeGhost !== null,
      ghostCompleted: Boolean(this.activeGhost?.completed),
      ghostDurationMs: this.activeGhost?.durationMs ?? null,
      ghostCount: this.cachedGhostCount,
      palette: this.currentPalette(),
      quipText: this.runtime.quipText,
      showTouchControls: this.save.showTouchControls,
      levelsOpen: this.levelsOpen,
      settingsOpen: this.settingsOpen,
      victoryRunDeaths: this.victoryRunDeaths,
      victoryRunTimeMs: this.victoryRunTimeMs,
      specialMessage: def.message ?? null,
      superpowerActive: this.hasActiveSuperpower(),
      playerSkin: this.save.playerSkin,
      playerColor: this.save.playerColor,
      championName: this.save.championName,
      adminUnlocked: this.adminUnlocked,
      gameMode: this.save.gameMode,
      sprintActive: this.heldKeys.has('ShiftLeft') || this.heldKeys.has('ShiftRight'),
      chaosHealthPct: this.save.gameMode === 'chaos' ? Math.round(this.chaos.lyingHealthPct) : 0,
      chaosLevelLabel: this.save.gameMode === 'chaos' ? this.chaos.symbolLevelLabel : null,
      chaosFakeWinOpen: this.save.gameMode === 'chaos' && this.chaos.fakeWinOpen,
      chaosFakeGameOver: this.save.gameMode === 'chaos' && this.chaos.fakeGameOverTimer > 0,
    });
  }
}
