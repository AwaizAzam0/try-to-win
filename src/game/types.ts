import type { GameMode } from './chaos';
import type { PlayerSkinId } from './skins';

export const WORLD_W = 800;
export const WORLD_H = 450;

export const PLAYER_W = 16;
export const PLAYER_H = 26;

export type GamePhase = 'title' | 'playing' | 'paused' | 'victory';

export interface Vec2 {
  x: number;
  y: number;
}

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Palette {
  bg: string;
  tile: string;
  tileDark: string;
  tileAccent: string;
  saw: string;
  sawCore: string;
  spike: string;
  player: string;
  doorFrame: string;
  doorFill: string;
  uiAccent: string;
  uiBg: string;
  uiText: string;
  buttonStroke: string;
}

export interface TileDef extends Rect {
  id: string;
  /** 'solid' normal, 'fake' vanishes when stepped on, 'hidden' invisible until revealed, 'ice' low friction */
  kind?: 'solid' | 'fake' | 'hidden' | 'ice';
  /** Optional custom fill override (e.g., warning highlight) */
  color?: string;
}

export interface TileState extends TileDef {
  active: boolean;
  visible: boolean;
  vy: number;
  vx: number;
  falling: boolean;
  targetX?: number;
  targetY?: number;
  moveSpeed: number;
  delay: number;
  shakeTimer: number;
}

export interface SawDef {
  id: string;
  x: number;
  y: number;
  r: number;
  color?: string;
  coreColor?: string;
  /** Whether saw begins hidden or active */
  hidden?: boolean;
  /** Continuous patrol movement */
  patrol?: {
    dx: number;
    dy: number;
    speed: number;
    phase?: number;
  };
  /** Continuous pulsing radius multiplier */
  pulse?: {
    minR: number;
    maxR: number;
    speed: number;
  };
  spinSpeed?: number;
}

export interface SawState extends SawDef {
  baseX: number;
  baseY: number;
  baseR: number;
  vx: number;
  vy: number;
  angle: number;
  active: boolean;
  targetX?: number;
  targetY?: number;
  moveSpeed: number;
  targetR?: number;
  rSpeed: number;
  delay: number;
  patrolTime: number;
  chasePlayerX?: number;
}

export type SpikeDir = 'up' | 'down' | 'left' | 'right';

export interface SpikeDef extends Rect {
  id: string;
  dir: SpikeDir;
  /** Whether it begins hidden beneath/inside terrain */
  hidden?: boolean;
  /** Thorn cluster visual style (like Video 2 curved spikes) */
  style?: 'triangle' | 'thorn';
  color?: string;
}

export interface SpikeState extends SpikeDef {
  baseX: number;
  baseY: number;
  active: boolean;
  popProgress: number; // 0 = retracted, 1 = fully out
  popping: boolean;
  delay: number;
  targetX?: number;
  targetY?: number;
  moveSpeed: number;
}

export interface ButtonDef extends Rect {
  id: string;
  dir?: 'up' | 'down';
  color?: string;
}

export interface ButtonState extends ButtonDef {
  pressed: boolean;
  pressAnim: number;
}

export interface DoorDef extends Rect {
  id: string;
  fake?: boolean;
}

export interface DoorState extends DoorDef {
  active: boolean;
  visible: boolean;
  targetX?: number;
  targetY?: number;
  moveSpeed: number;
  swappedToSpike?: boolean;
}

export interface CoinDef {
  id: string;
  x: number;
  y: number;
  r?: number;
  /** If true, touching the bait coin kills instantly after triggering */
  lethal?: boolean;
}

export interface CoinState extends CoinDef {
  r: number;
  collected: boolean;
}

export interface SpringDef extends Rect {
  id: string;
  power?: number;
  color?: string;
}

export interface SpringState extends SpringDef {
  power: number;
  anim: number;
  targetX?: number;
  targetY?: number;
  moveSpeed: number;
  delay: number;
}

export interface PortalDef extends Rect {
  id: string;
  tx: number;
  ty: number;
  color?: string;
}

export interface PortalState extends PortalDef {
  active: boolean;
}

export interface CannonDef extends Rect {
  id: string;
  /** Direction vector for fired projectiles */
  dirX: number;
  dirY: number;
  interval: number;
  speed: number;
  firstDelay?: number;
  bulletR?: number;
  color?: string;
}

export interface CannonState extends CannonDef {
  timer: number;
}

export interface ProjectileState {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
}

export interface CloneState {
  x: number;
  y: number;
  w: number;
  h: number;
  facing: 1 | -1;
  grounded: boolean;
  walkDist: number;
}

export type TriggerAction =
  | { type: 'dropTile'; id: string; delay?: number; speed?: number }
  | { type: 'hideTile'; id: string; delay?: number }
  | { type: 'showTile'; id: string; delay?: number }
  | { type: 'moveTile'; id: string; toX: number; toY: number; speed?: number; delay?: number }
  | { type: 'popSpike'; id: string; delay?: number }
  | { type: 'hideSpike'; id: string; delay?: number }
  | { type: 'moveSpike'; id: string; toX: number; toY: number; speed?: number; delay?: number }
  | { type: 'showSaw'; id: string; delay?: number }
  | { type: 'hideSaw'; id: string; delay?: number }
  | { type: 'moveSaw'; id: string; toX: number; toY: number; speed?: number; delay?: number }
  | { type: 'resizeSaw'; id: string; toR: number; speed?: number; delay?: number }
  | { type: 'chaseSaw'; id: string; speed: number; delay?: number }
  | { type: 'moveDoor'; id: string; toX: number; toY: number; speed?: number; instant?: boolean }
  | { type: 'moveSpring'; id: string; toX: number; toY: number; speed?: number; delay?: number }
  | { type: 'fakeDoorBreak'; id: string; spawnSpikeId?: string }
  | { type: 'flipGravity'; value: 1 | -1 }
  | { type: 'invertControls'; value: boolean; duration?: number }
  | { type: 'setPlayerScale'; scale: number }
  | { type: 'rotateRoom'; deg: 0 | 180 }
  | { type: 'toggleGlitch'; duration: number }
  | { type: 'quip'; text: string };

export interface TriggerDef {
  id: string;
  /** Zone rectangle in world coords; if omitted and onButton/onCoin is set, fires on interaction */
  zone?: Rect;
  onButton?: string;
  onCoin?: string;
  /** Only fire when player is traveling this direction */
  requireDir?: 'left' | 'right';
  /** Fire only once per attempt (default true) */
  once?: boolean;
  /** Only fire if another trigger id has already fired */
  afterTrigger?: string;
  /** Only fire if player is grounded */
  requireGrounded?: boolean;
  actions: TriggerAction[];
}

export interface TriggerState extends TriggerDef {
  fired: boolean;
}

export interface LevelDef {
  index: number; // 0-based
  name: string;
  subtitle: string;
  palette: Palette;
  spawn: Vec2;
  /** Initial gravity direction: 1 = normal down, -1 = inverted up */
  gravity?: 1 | -1;
  tiles: TileDef[];
  saws: SawDef[];
  spikes: SpikeDef[];
  buttons?: ButtonDef[];
  coins?: CoinDef[];
  springs?: SpringDef[];
  portals?: PortalDef[];
  cannons?: CannonDef[];
  /** Forced auto-run horizontal direction (-1 left, 1 right) */
  autoRun?: 1 | -1;
  /** Flappy-style mid-air jump tapping */
  flapMode?: boolean;
  /** Horizontal & vertical screen-edge wraparound */
  screenWrap?: boolean;
  /** Spawns a lethal mirror-image shadow clone */
  mirrorClone?: boolean;
  /** Optional beat interval (sec) toggling 'beat-' spikes */
  beatInterval?: number;
  doors: DoorDef[];
  triggers: TriggerDef[];
  /** Custom death quips tailored to this level */
  quips?: string[];
  /** Show subtle directional arrow decal on spawn */
  spawnArrow?: 'left' | 'right';
  /** Optional headline message displayed inside special levels (e.g. L99 & L100) */
  message?: {
    title: string;
    body: string;
  };
  /** Optional difficulty label shown in HUD/level picker */
  difficultyLabel?: 'EASY' | 'BRUTAL' | 'MESSAGE' | 'FINALE';
  /** Mark milestone/special levels (e.g. L99 & L100) */
  isSpecial?: boolean;
}

export interface RunHistoryEntry {
  id: string;
  completedAt: string;
  totalDeaths: number;
  totalTimeMs: number;
  levelsCleared: number;
  championName?: string;
}

export type ThemeId = 'classic' | 'green' | 'black';

export interface PlayerState {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  grounded: boolean;
  coyoteTimer: number;
  jumpBufferTimer: number;
  jumpHeldPrev: boolean;
  walkDist: number;
  scaleX: number;
  scaleY: number;
  dead: boolean;
  deathTimer: number;
  cleared: boolean;
  clearTimer: number;
  blinkTimer: number;
  gravityDir: 1 | -1;
  invulnTimer: number;
  invertedTimer: number;
  invertedPermanent: boolean;
  sizeScale: number;
  portalCooldown: number;
}

export interface InputState {
  left: boolean;
  right: boolean;
  jump: boolean;
  jumpJustPressed: boolean;
  sprint?: boolean;
}

export interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  gravity: number;
}

export interface LevelRuntime {
  def: LevelDef;
  player: PlayerState;
  tiles: TileState[];
  saws: SawState[];
  spikes: SpikeState[];
  buttons: ButtonState[];
  coins: CoinState[];
  springs: SpringState[];
  portals: PortalState[];
  cannons: CannonState[];
  projectiles: ProjectileState[];
  clone: CloneState | null;
  roomRotationDeg: number;
  targetRotationDeg: number;
  glitchTimer: number;
  beatTimer: number;
  beatPhase: boolean;
  doors: DoorState[];
  triggers: TriggerState[];
  elapsed: number;
  attemptsThisLevel: number;
  shakeTrauma: number;
  flashTimer: number;
  quipText: string;
  quipTimer: number;
  pendingEvents: SimEvent[];
}

export type DeathCause = 'saw' | 'spike' | 'pit' | 'unknown';

export type SimEvent =
  | { type: 'jump' }
  | { type: 'land' }
  | { type: 'step' }
  | { type: 'death'; x: number; y: number; cause: DeathCause }
  | { type: 'trap' }
  | { type: 'doorMove' }
  | { type: 'button' }
  | { type: 'clear' }
  | { type: 'gravity' }
  | { type: 'counter'; x: number; y: number; color: string };

export interface SaveData {
  highestUnlocked: number; // 0-based level index
  currentLevel: number; // 0-based last played level index
  currentStage: number; // 0..2 last played stage index
  completedLevels: number[];
  bestDeaths: Record<number, number>;
  levelStars: Record<number, number>; // 0..3 stars earned per level
  bestTotalTimeMs: number | null;
  runTimeMs: number;
  runDeaths: number;
  updatedAt: number;
  totalDeaths: number;
  finishes: number;
  history: RunHistoryEntry[];
  muted: boolean;
  showTouchControls: boolean | null; // null = auto
  theme: ThemeId;
  ghostEnabled: boolean;
  playerSkin: PlayerSkinId;
  playerColor: string | null; // null = theme default
  championName: string;
  gameMode: GameMode;
}

export interface HudSnapshot {
  phase: GamePhase;
  levelIndex: number;
  levelCount: number;
  stageIndex: number; // 0..2 (3 sub-levels inside every level)
  stageCount: number; // always 3
  levelName: string;
  levelDifficulty: 'EASY' | 'BRUTAL' | 'MESSAGE' | 'FINALE';
  hardnessPct: number;
  hardnessTitle: string;
  invertedActive: boolean;
  levelDeaths: number;
  totalDeaths: number;
  runTimeMs: number;
  bestTotalTimeMs: number | null;
  finishes: number;
  history: RunHistoryEntry[];
  highestUnlocked: number;
  completedLevels: number[];
  bestDeaths: Record<number, number>;
  levelStars: Record<number, number>;
  totalStars: number;
  maxStars: number;
  muted: boolean;
  theme: ThemeId;
  ghostEnabled: boolean;
  hasGhost: boolean;
  ghostCompleted: boolean;
  ghostDurationMs: number | null;
  ghostCount: number;
  palette: Palette;
  quipText: string;
  showTouchControls: boolean | null;
  levelsOpen: boolean;
  settingsOpen: boolean;
  victoryRunDeaths: number;
  victoryRunTimeMs: number;
  specialMessage: { title: string; body: string } | null;
  superpowerActive: boolean;
  playerSkin: PlayerSkinId;
  playerColor: string | null;
  championName: string;
  adminUnlocked: boolean;
  gameMode: GameMode;
  sprintActive: boolean;
  chaosHealthPct: number;
  chaosLevelLabel: string | null;
  chaosFakeWinOpen: boolean;
  chaosFakeGameOver: boolean;
}
