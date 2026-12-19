import { SoundFX } from './audio';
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
import { buildLevelStage, STAGES_PER_LEVEL } from './stages';
import { getHardnessTier } from './hardnessTiers';
import { countTotalStars, loadSave, persistSave } from './storage';
import { applyTheme } from './themes';
import { pickTrollQuip, spawnFloatingText, updateFloatingTexts, type FloatingText } from './trollText';
import type { GamePhase, HudSnapshot, InputState, LevelRuntime, Palette, Particle, SaveData, ThemeId } from './types';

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

  constructor(
    canvas: HTMLCanvasElement,
    onSnapshot: SnapshotListener,
    initialLevel = 0,
    autostart = false,
    initialStage = 0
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

    this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, initialLevel));
    this.stageIndex = Math.max(0, Math.min(STAGES_PER_LEVEL - 1, initialStage));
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

  private bindEvents(): void {
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('pointerdown', this.handleAudioUnlock, { passive: true });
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
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('pointerdown', this.handleAudioUnlock);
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
      this.flushPendingPersistence();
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

    if (code === 'Escape' || code === 'KeyP') {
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
      if (code === 'KeyR') {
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

  start(levelIdx?: number, unlockAudio = true, stageIdx = 0): void {
    if (unlockAudio) {
      this.sfx.unlock();
      this.sfx.playUiClick();
    }
    if (levelIdx !== undefined) {
      this.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, levelIdx));
    }
    this.stageIndex = Math.max(0, Math.min(STAGES_PER_LEVEL - 1, stageIdx));
    this.levelsOpen = false;
    this.settingsOpen = false;
    this.levelDeaths = 0;
    if (this.levelIndex === 0 && this.stageIndex === 0) {
      this.runTimeMs = 0;
      this.runDeaths = 0;
    }
    this.clearHeldInputs();
    this.clearParticles();
    this.runtime = createLevelRuntime(buildLevelStage(LEVELS[this.levelIndex], this.stageIndex), 0);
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
    if (levelIdx > this.save.highestUnlocked) return;
    this.start(levelIdx);
  }

  pause(): void {
    if (this.phase !== 'playing') return;
    this.sfx.playUiClick();
    this.clearHeldInputs();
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
    this.runtime = createLevelRuntime(buildLevelStage(LEVELS[0], 0), 0);
    this.levelIndex = 0;
    this.stageIndex = 0;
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
    this.runtime = createLevelRuntime(buildLevelStage(LEVELS[this.levelIndex], this.stageIndex), this.levelDeaths);
    this.resetGhostForStage();
    this.setPhase('playing');
    this.emitSnapshot(true);
  }

  playAgain(): void {
    this.runTimeMs = 0;
    this.runDeaths = 0;
    this.start(0);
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

  private refreshStarCount(): void {
    this.cachedTotalStars = countTotalStars(this.save.levelStars);
  }

  private refreshGhostCount(): void {
    this.cachedGhostCount = Object.keys(this.ghostStore).length;
  }

  private schedulePersistSave(immediate = false): void {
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
    if (this.saveDirty) {
      this.saveDirty = false;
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
    this.touchLeft = left;
    this.touchRight = right;
  }

  setTouchJump(pressed: boolean): void {
    this.sfx.unlock();
    if (pressed && !this.touchJump) {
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
    this.runtime = createLevelRuntime(buildLevelStage(LEVELS[this.levelIndex], this.stageIndex), this.levelDeaths);
    this.resetGhostForStage();
    this.jumpQueued = false;
    this.emitSnapshot(true);
  }

  private readInput(): InputState {
    const left = this.touchLeft || this.heldKeys.has('ArrowLeft') || this.heldKeys.has('KeyA');
    const right = this.touchRight || this.heldKeys.has('ArrowRight') || this.heldKeys.has('KeyD');
    const jump = this.touchJump || this.heldKeys.has('Space') || this.heldKeys.has('ArrowUp') || this.heldKeys.has('KeyW');
    const jumpJustPressed = this.jumpQueued;
    this.jumpQueued = false;
    return { left, right, jump, jumpJustPressed };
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
        case 'death': {
          this.finalizeGhost(false);
          this.sfx.playDeath(ev.cause);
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
        case 'clear':
          this.finalizeGhost(true);
          this.sfx.playClear();
          spawnBurst(
            this.particles,
            this.runtime.player.x + this.runtime.player.w / 2,
            this.runtime.player.y + this.runtime.player.h / 2,
            16,
            pal.doorFill,
            50,
            190,
            3,
            5.5,
            220,
            0.48
          );
          this.emitSnapshot(true);
          break;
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
      this.schedulePersistSave();
      this.stageIndex += 1;
      this.clearParticles();
      this.runtime = createLevelRuntime(buildLevelStage(LEVELS[idx], this.stageIndex), this.levelDeaths);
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
      };
      this.save.history = [entry, ...this.save.history].slice(0, 12);
      if (this.save.bestTotalTimeMs === null || this.runTimeMs < this.save.bestTotalTimeMs) {
        this.save.bestTotalTimeMs = this.runTimeMs;
      }
      this.schedulePersistSave(true);
      this.sfx.playVictory();
      this.clearHeldInputs();
      this.setPhase('victory');
      this.emitSnapshot(true);
      return;
    }

    this.schedulePersistSave();
    this.levelIndex = idx + 1;
    this.stageIndex = 0;
    this.levelDeaths = 0;
    this.clearParticles();
    this.runtime = createLevelRuntime(buildLevelStage(LEVELS[this.levelIndex], 0), 0);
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
      this.floatingTexts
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
        const result = stepSimulation(this.runtime, input, dt);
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
      highestUnlocked: this.save.highestUnlocked,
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
    });
  }
}
