import {
  PLAYER_H,
  PLAYER_W,
  WORLD_H,
  WORLD_W,
  type DeathCause,
  type DoorState,
  type InputState,
  type LevelDef,
  type LevelRuntime,
  type Particle,
  type Rect,
  type SawState,
  type SpikeState,
  type TileState,
  type TriggerAction,
} from './types';
import { applyFalseConsistency, type ChaosState } from './chaos';
import type { SudoModifiers } from './sudoKeys';

export const MOVE_SPEED = 250;
export const ACCEL_GROUND = 3100;
export const DECEL_GROUND = 3200;
export const ACCEL_ICE = 820;
export const DECEL_ICE = 190;
export const ACCEL_AIR = 2200;
export const DECEL_AIR = 1050;
export const GRAVITY = 1520;
export const MAX_FALL_SPEED = 680;
export const JUMP_VEL = 505;
export const COYOTE_TIME = 0.1;
export const JUMP_BUFFER = 0.12;
export const DEATH_RESPAWN_DELAY = 0.3;
export const CLEAR_ADVANCE_DELAY = 0.24;

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function circleIntersectsRect(cx: number, cy: number, r: number, rect: Rect): boolean {
  const closestX = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const closestY = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < r * r;
}

export function createLevelRuntime(def: LevelDef, attemptsThisLevel = 0): LevelRuntime {
  const tiles: TileState[] = def.tiles.map((t) => ({
    ...t,
    kind: t.kind ?? 'solid',
    active: t.kind !== 'hidden',
    visible: t.kind !== 'hidden',
    vx: 0,
    vy: 0,
    falling: false,
    moveSpeed: 0,
    delay: 0,
    shakeTimer: 0,
  }));

  const saws: SawState[] = def.saws.map((s) => ({
    ...s,
    baseX: s.x,
    baseY: s.y,
    baseR: s.r,
    vx: 0,
    vy: 0,
    angle: 0,
    active: !s.hidden,
    moveSpeed: 0,
    rSpeed: 0,
    delay: 0,
    patrolTime: s.patrol?.phase ?? 0,
  }));

  const spikes: SpikeState[] = def.spikes.map((sp) => ({
    ...sp,
    baseX: sp.x,
    baseY: sp.y,
    active: !sp.hidden,
    popProgress: sp.hidden ? 0 : 1,
    popping: false,
    delay: 0,
    moveSpeed: 0,
  }));

  const buttons = (def.buttons ?? []).map((b) => ({
    ...b,
    dir: b.dir ?? 'up',
    pressed: false,
    pressAnim: 0,
  }));

  const coins = (def.coins ?? []).map((c) => ({
    ...c,
    r: c.r ?? 10,
    collected: false,
  }));

  const springs = (def.springs ?? []).map((sp) => ({
    ...sp,
    power: sp.power ?? 710,
    anim: 0,
    moveSpeed: 0,
    delay: 0,
  }));

  const portals = (def.portals ?? []).map((pt) => ({
    ...pt,
    active: true,
  }));

  const cannons = (def.cannons ?? []).map((cn) => ({
    ...cn,
    timer: cn.firstDelay ?? cn.interval * 0.5,
  }));

  const doors: DoorState[] = def.doors.map((d) => ({
    ...d,
    active: true,
    visible: true,
    moveSpeed: 0,
  }));

  const triggers = def.triggers.map((tr) => ({
    ...tr,
    once: tr.once ?? true,
    fired: false,
  }));

  const clone = def.mirrorClone
    ? {
        x: WORLD_W - (def.spawn.x + PLAYER_W),
        y: def.spawn.y,
        w: PLAYER_W,
        h: PLAYER_H,
        facing: (def.spawnArrow === 'left' ? 1 : -1) as 1 | -1,
        grounded: false,
        walkDist: 0,
      }
    : null;

  return {
    def,
    player: {
      x: def.spawn.x,
      y: def.spawn.y,
      w: PLAYER_W,
      h: PLAYER_H,
      vx: 0,
      vy: 0,
      facing: def.spawnArrow === 'left' ? -1 : 1,
      grounded: false,
      coyoteTimer: 0,
      jumpBufferTimer: 0,
      jumpHeldPrev: false,
      walkDist: 0,
      scaleX: 1,
      scaleY: 1,
      dead: false,
      deathTimer: 0,
      cleared: false,
      clearTimer: 0,
      blinkTimer: 2.2,
      gravityDir: def.gravity ?? 1,
      invulnTimer: 0.08,
      invertedTimer: 0,
      invertedPermanent: false,
      sizeScale: 1,
      portalCooldown: 0,
    },
    tiles,
    saws,
    spikes,
    buttons,
    coins,
    springs,
    portals,
    cannons,
    projectiles: [],
    clone,
    roomRotationDeg: 0,
    targetRotationDeg: 0,
    glitchTimer: 0,
    beatTimer: def.beatInterval ?? 0,
    beatPhase: true,
    doors,
    triggers,
    elapsed: 0,
    attemptsThisLevel,
    shakeTrauma: 0,
    flashTimer: 0,
    quipText: '',
    quipTimer: 0,
    pendingEvents: [],
  };
}

function getSpikeHitbox(sp: SpikeState): Rect | null {
  if (!sp.active || sp.popProgress < 0.35) return null;
  const insetX = Math.min(3, sp.w * 0.16);
  const insetY = Math.min(3, sp.h * 0.16);
  const p = sp.popProgress;

  if (sp.dir === 'up') {
    const h = sp.h * p;
    return { x: sp.x + insetX, y: sp.y + (sp.h - h) + insetY, w: Math.max(2, sp.w - insetX * 2), h: Math.max(2, h - insetY) };
  }
  if (sp.dir === 'down') {
    const h = sp.h * p;
    return { x: sp.x + insetX, y: sp.y, w: Math.max(2, sp.w - insetX * 2), h: Math.max(2, h - insetY) };
  }
  if (sp.dir === 'left') {
    const w = sp.w * p;
    return { x: sp.x + (sp.w - w) + insetX, y: sp.y + insetY, w: Math.max(2, w - insetX), h: Math.max(2, sp.h - insetY * 2) };
  }
  const w = sp.w * p;
  return { x: sp.x, y: sp.y + insetY, w: Math.max(2, w - insetX), h: Math.max(2, sp.h - insetY * 2) };
}

function applyTriggerAction(rt: LevelRuntime, action: TriggerAction): void {
  switch (action.type) {
    case 'dropTile': {
      const tile = rt.tiles.find((t) => t.id === action.id);
      if (tile && tile.active && !tile.falling) {
        tile.delay = action.delay ?? 0;
        tile.falling = true;
        tile.shakeTimer = Math.max(0.05, tile.delay);
        if (action.speed) tile.vy = action.speed;
        rt.pendingEvents.push({ type: 'trap' });
      }
      break;
    }
    case 'hideTile': {
      const tile = rt.tiles.find((t) => t.id === action.id);
      if (tile) {
        tile.active = false;
        tile.visible = false;
        rt.pendingEvents.push({ type: 'trap' });
      }
      break;
    }
    case 'showTile': {
      const tile = rt.tiles.find((t) => t.id === action.id);
      if (tile) {
        tile.active = true;
        tile.visible = true;
        tile.falling = false;
        tile.vy = 0;
        rt.pendingEvents.push({ type: 'trap' });
      }
      break;
    }
    case 'moveTile': {
      const tile = rt.tiles.find((t) => t.id === action.id);
      if (tile) {
        tile.active = true;
        tile.visible = true;
        tile.falling = false;
        tile.targetX = action.toX;
        tile.targetY = action.toY;
        tile.moveSpeed = action.speed ?? 420;
        tile.delay = action.delay ?? 0;
        rt.pendingEvents.push({ type: 'trap' });
      }
      break;
    }
    case 'popSpike': {
      const sp = rt.spikes.find((s) => s.id === action.id);
      if (sp) {
        sp.active = true;
        sp.popping = true;
        sp.delay = action.delay ?? 0;
        rt.pendingEvents.push({ type: 'trap' });
      }
      break;
    }
    case 'hideSpike': {
      const sp = rt.spikes.find((s) => s.id === action.id);
      if (sp) {
        sp.active = false;
        sp.popping = false;
        sp.popProgress = 0;
      }
      break;
    }
    case 'moveSpike': {
      const sp = rt.spikes.find((s) => s.id === action.id);
      if (sp) {
        sp.active = true;
        sp.popping = true;
        sp.targetX = action.toX;
        sp.targetY = action.toY;
        sp.moveSpeed = action.speed ?? 480;
        sp.delay = action.delay ?? 0;
        rt.pendingEvents.push({ type: 'trap' });
      }
      break;
    }
    case 'showSaw': {
      const saw = rt.saws.find((s) => s.id === action.id);
      if (saw) {
        saw.active = true;
        saw.delay = action.delay ?? 0;
        rt.pendingEvents.push({ type: 'trap' });
      }
      break;
    }
    case 'hideSaw': {
      const saw = rt.saws.find((s) => s.id === action.id);
      if (saw) {
        saw.active = false;
      }
      break;
    }
    case 'moveSaw': {
      const saw = rt.saws.find((s) => s.id === action.id);
      if (saw) {
        saw.active = true;
        saw.targetX = action.toX;
        saw.targetY = action.toY;
        saw.moveSpeed = action.speed ?? 320;
        saw.delay = action.delay ?? 0;
        saw.chasePlayerX = undefined;
        rt.pendingEvents.push({ type: 'trap' });
      }
      break;
    }
    case 'resizeSaw': {
      const saw = rt.saws.find((s) => s.id === action.id);
      if (saw) {
        saw.targetR = action.toR;
        saw.rSpeed = action.speed ?? 120;
        saw.delay = action.delay ?? 0;
      }
      break;
    }
    case 'chaseSaw': {
      const saw = rt.saws.find((s) => s.id === action.id);
      if (saw) {
        saw.active = true;
        saw.chasePlayerX = action.speed;
        saw.delay = action.delay ?? 0;
        saw.targetX = undefined;
        saw.targetY = undefined;
        rt.pendingEvents.push({ type: 'trap' });
      }
      break;
    }
    case 'moveDoor': {
      const door = rt.doors.find((d) => d.id === action.id);
      if (door && door.active) {
        if (action.instant) {
          door.x = action.toX;
          door.y = action.toY;
          door.targetX = undefined;
          door.targetY = undefined;
        } else {
          door.targetX = action.toX;
          door.targetY = action.toY;
          door.moveSpeed = action.speed ?? 520;
        }
        rt.pendingEvents.push({ type: 'doorMove' });
      }
      break;
    }
    case 'fakeDoorBreak': {
      const door = rt.doors.find((d) => d.id === action.id);
      if (door && door.active) {
        door.active = false;
        door.visible = false;
        door.swappedToSpike = true;
        if (action.spawnSpikeId) {
          const sp = rt.spikes.find((s) => s.id === action.spawnSpikeId);
          if (sp) {
            sp.active = true;
            sp.popping = true;
            sp.delay = 0;
          }
        }
        rt.shakeTrauma = Math.min(1, rt.shakeTrauma + 0.35);
        rt.pendingEvents.push({ type: 'trap' });
      }
      break;
    }
    case 'moveSpring': {
      const spring = rt.springs.find((sp) => sp.id === action.id);
      if (spring) {
        spring.targetX = action.toX;
        spring.targetY = action.toY;
        spring.moveSpeed = action.speed ?? 380;
        spring.delay = action.delay ?? 0;
        rt.pendingEvents.push({ type: 'trap' });
      }
      break;
    }
    case 'flipGravity': {
      if (rt.player.gravityDir !== action.value) {
        rt.player.gravityDir = action.value;
        rt.player.grounded = false;
        rt.player.coyoteTimer = 0;
        rt.pendingEvents.push({ type: 'gravity' });
      }
      break;
    }
    case 'invertControls': {
      if (action.value) {
        if (action.duration !== undefined) {
          rt.player.invertedTimer = Math.max(rt.player.invertedTimer, action.duration);
        } else {
          rt.player.invertedPermanent = true;
        }
      } else {
        rt.player.invertedPermanent = false;
        rt.player.invertedTimer = 0;
      }
      rt.pendingEvents.push({ type: 'trap' });
      break;
    }
    case 'setPlayerScale': {
      const clamped = Math.max(0.5, Math.min(1.6, action.scale));
      const p = rt.player;
      const oldH = p.h;
      const newW = Math.round(PLAYER_W * clamped);
      const newH = Math.round(PLAYER_H * clamped);
      p.x += (p.w - newW) / 2;
      p.y += oldH - newH;
      p.w = newW;
      p.h = newH;
      p.sizeScale = clamped;
      rt.pendingEvents.push({ type: 'gravity' });
      break;
    }
    case 'rotateRoom': {
      rt.targetRotationDeg = action.deg;
      rt.pendingEvents.push({ type: 'gravity' });
      break;
    }
    case 'toggleGlitch': {
      rt.glitchTimer = Math.max(rt.glitchTimer, action.duration);
      rt.shakeTrauma = Math.min(1, rt.shakeTrauma + 0.45);
      rt.pendingEvents.push({ type: 'trap' });
      break;
    }
    case 'quip': {
      rt.quipText = action.text;
      rt.quipTimer = 2.0;
      break;
    }
  }
}

export function killPlayer(rt: LevelRuntime, cause: DeathCause = 'unknown'): void {
  if (rt.player.dead || rt.player.cleared) return;
  rt.player.dead = true;
  rt.player.deathTimer = DEATH_RESPAWN_DELAY;
  rt.shakeTrauma = 1;
  rt.flashTimer = 0.08;
  const cx = rt.player.x + rt.player.w / 2;
  const cy = rt.player.y + rt.player.h / 2;
  rt.pendingEvents.push({ type: 'death', x: cx, y: cy, cause });
}

/** Move a scalar smoothly toward target at maxSpeed * dt. */
function moveToward(curr: number, target: number, maxDelta: number): number {
  const diff = target - curr;
  if (Math.abs(diff) <= maxDelta) return target;
  return curr + Math.sign(diff) * maxDelta;
}

/**
 * Steps the entire game simulation forward by dt seconds.
 * Returns status flags for the engine to react to (respawn / level cleared).
 */
export function stepSimulation(
  rt: LevelRuntime,
  input: InputState,
  dt: number,
  sudo?: SudoModifiers,
  chaos?: ChaosState | null
): { shouldRespawn: boolean; shouldAdvanceLevel: boolean } {
  rt.elapsed += dt;
  rt.shakeTrauma = Math.max(0, rt.shakeTrauma - dt * 2.6);
  rt.flashTimer = Math.max(0, rt.flashTimer - dt);
  if (rt.quipTimer > 0) {
    rt.quipTimer = Math.max(0, rt.quipTimer - dt);
    if (rt.quipTimer === 0) rt.quipText = '';
  }

  // Update saws spin + motion even during death beat so traps look alive
  updateSaws(rt, dt);
  updateTiles(rt, dt);
  updateSpikes(rt, dt);
  updateSprings(rt, dt);
  updateDoors(rt, dt);
  updateBeatSpikes(rt, dt);
  updateCannonsAndProjectiles(rt, dt);

  if (rt.glitchTimer > 0) rt.glitchTimer = Math.max(0, rt.glitchTimer - dt);
  rt.roomRotationDeg = moveToward(rt.roomRotationDeg, rt.targetRotationDeg, 540 * dt);

  const p = rt.player;

  if (p.dead) {
    p.deathTimer -= dt;
    return { shouldRespawn: p.deathTimer <= 0, shouldAdvanceLevel: false };
  }

  if (p.cleared) {
    p.clearTimer -= dt;
    return { shouldRespawn: false, shouldAdvanceLevel: p.clearTimer <= 0 };
  }

  if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
  if (p.invertedTimer > 0) p.invertedTimer = Math.max(0, p.invertedTimer - dt);
  if (p.portalCooldown > 0) p.portalCooldown = Math.max(0, p.portalCooldown - dt);

  // Decay squash-and-stretch exponentially toward (1, 1)
  const damp = Math.exp(-16 * dt);
  p.scaleX = 1 + (p.scaleX - 1) * damp;
  p.scaleY = 1 + (p.scaleY - 1) * damp;

  // Idle blink timer
  p.blinkTimer -= dt;
  if (p.blinkTimer < -0.14) p.blinkTimer = 2.0 + Math.random() * 2.5;

  // Detect whether player is currently standing on an ice tile
  let onIce = false;
  if (p.grounded) {
    const footProbe: Rect = { x: p.x + 2, y: p.y + (p.gravityDir === 1 ? p.h : -3), w: p.w - 4, h: 4 };
    for (const t of rt.tiles) {
      if (t.active && t.kind === 'ice' && rectsOverlap(footProbe, t)) {
        onIce = true;
        break;
      }
    }
  }

  // Control inversion hijack (swaps Left & Right)
  const isInverted = p.invertedPermanent || p.invertedTimer > 0 || Boolean(chaos?.controlsInverted);
  const effLeft = isInverted ? input.right : input.left;
  const effRight = isInverted ? input.left : input.right;

  // Horizontal movement with Shift sprint boost, crisp acceleration, ice skid, or forced auto-run
  const sprintMult = input.sprint ? 1.58 : 1;
  const speedMult = (sudo?.speedMult ?? 1) * sprintMult;
  if (rt.def.autoRun) {
    p.facing = rt.def.autoRun;
    p.vx = moveToward(p.vx, rt.def.autoRun * MOVE_SPEED * 0.94 * speedMult, ACCEL_GROUND * speedMult * dt);
  } else {
    const moveDir = (effRight ? 1 : 0) - (effLeft ? 1 : 0);
    if (moveDir !== 0) {
      p.facing = moveDir > 0 ? 1 : -1;
      const camHijack = Boolean(chaos?.leftMovesCamera && moveDir < 0);
      if (camHijack) {
        rt.shakeTrauma = Math.min(1, rt.shakeTrauma + dt * 1.4);
      }
      const effMult = camHijack ? speedMult * 0.48 : speedMult;
      const accel = (p.grounded ? (onIce ? ACCEL_ICE : ACCEL_GROUND) : ACCEL_AIR) * effMult;
      p.vx = moveToward(p.vx, moveDir * MOVE_SPEED * effMult, accel * dt);
    } else {
      const decel = (p.grounded ? (onIce ? DECEL_ICE : DECEL_GROUND) : DECEL_AIR) * Math.max(1, speedMult * 0.85);
      p.vx = moveToward(p.vx, 0, decel * dt);
    }
  }

  // Coyote time & jump buffering
  if (p.grounded) {
    p.coyoteTimer = COYOTE_TIME;
  } else {
    p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);
  }

  if (input.jumpJustPressed) {
    p.jumpBufferTimer = JUMP_BUFFER;
  } else {
    p.jumpBufferTimer = Math.max(0, p.jumpBufferTimer - dt);
  }

  // Size mutation scales jump height (shrinking makes high ledges sneaky!) + Shift sprint hop boost
  const jumpScale = (p.sizeScale < 0.8 ? 0.78 : p.sizeScale > 1.2 ? 1.06 : 1) * (input.sprint ? 1.09 : 1);

  if (rt.def.flapMode && input.jumpJustPressed) {
    p.vy = -345 * jumpScale * p.gravityDir;
    p.grounded = false;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    p.scaleX = 0.84;
    p.scaleY = 1.18;
    rt.pendingEvents.push({ type: 'jump' });
  } else if (p.jumpBufferTimer > 0 && (p.coyoteTimer > 0 || sudo?.infiniteJump)) {
    if (chaos?.jumpFlipsGravity) {
      p.gravityDir = p.gravityDir === 1 ? -1 : 1;
      rt.pendingEvents.push({ type: 'gravity' });
    }
    p.vy = -JUMP_VEL * jumpScale * p.gravityDir;
    p.grounded = false;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    p.scaleX = 0.82;
    p.scaleY = 1.2;
    rt.pendingEvents.push({ type: 'jump' });
  }

  // Variable jump height cut when jump button released early while ascending
  if (!rt.def.flapMode && !input.jump && p.jumpHeldPrev) {
    if (p.gravityDir === 1 && p.vy < -120) {
      p.vy *= 0.48;
    } else if (p.gravityDir === -1 && p.vy > 120) {
      p.vy *= 0.48;
    }
  }
  p.jumpHeldPrev = input.jump;

  // Gravity (lighter in flapMode or low-gravity mode)
  const gravScale = (rt.def.flapMode ? 0.68 : 1) * (sudo?.moonGravity ? 0.5 : 1);
  const effGravity = GRAVITY * gravScale;
  p.vy += effGravity * p.gravityDir * dt;
  if (p.gravityDir === 1 && p.vy > MAX_FALL_SPEED) p.vy = MAX_FALL_SPEED;
  if (p.gravityDir === -1 && p.vy < -MAX_FALL_SPEED) p.vy = -MAX_FALL_SPEED;

  const wasGrounded = p.grounded;
  const prevX = p.x;
  const prevY = p.y;

  // Move X + resolve collisions against solid active tiles
  p.x += p.vx * dt;
  if (rt.def.screenWrap) {
    if (p.x + p.w < 0) {
      p.x = WORLD_W - p.w;
    } else if (p.x > WORLD_W) {
      p.x = 0;
    }
  } else {
    // Clamp left/right world bounds lightly
    if (p.x < 0) {
      p.x = 0;
      p.vx = Math.max(0, p.vx);
    } else if (p.x + p.w > WORLD_W) {
      p.x = WORLD_W - p.w;
      p.vx = Math.min(0, p.vx);
    }
  }

  for (const t of rt.tiles) {
    if (!t.active || t.kind === 'fake') continue;
    // Ignore tiny vertical overlaps (<= 4px) so feet brushing floor seams never snag horizontally
    if (p.y + p.h <= t.y + 4 || p.y >= t.y + t.h - 4) continue;
    if (rectsOverlap(p, t)) {
      // Forgiving top-corner snap: if descending/level and feet just brushed past the top lip,
      // step cleanly onto the platform instead of slamming sideways off the edge into a pit.
      if (p.gravityDir === 1 && p.vy >= -40 && (prevY + p.h <= t.y + 4 || p.y + p.h <= t.y + 9)) {
        const landedTop = t.y - p.h;
        const headClear = !rt.tiles.some(
          (o) =>
            o !== t &&
            o.active &&
            o.kind !== 'fake' &&
            rectsOverlap({ x: p.x, y: landedTop, w: p.w, h: p.h }, o)
        );
        if (headClear) {
          p.y = landedTop;
          p.vy = 0;
          p.grounded = true;
          continue;
        }
      } else if (p.gravityDir === -1 && p.vy <= 40 && (prevY >= t.y + t.h - 4 || p.y >= t.y + t.h - 9)) {
        const landedBot = t.y + t.h;
        const footClear = !rt.tiles.some(
          (o) =>
            o !== t &&
            o.active &&
            o.kind !== 'fake' &&
            rectsOverlap({ x: p.x, y: landedBot, w: p.w, h: p.h }, o)
        );
        if (footClear) {
          p.y = landedBot;
          p.vy = 0;
          p.grounded = true;
          continue;
        }
      }
      if (p.vx > 0) {
        p.x = t.x - p.w;
        p.vx = 0;
      } else if (p.vx < 0) {
        p.x = t.x + t.w;
        p.vx = 0;
      }
    }
  }

  // Move Y + resolve collisions against solid active tiles
  const snappedOnCorner = p.grounded && !wasGrounded;
  p.y += p.vy * dt;
  p.grounded = snappedOnCorner;

  for (const t of rt.tiles) {
    if (!t.active) continue;
    if (rectsOverlap(p, t)) {
      if (t.kind === 'fake') {
        // Fake tile immediately vanishes when stepped on!
        t.active = false;
        t.visible = false;
        rt.pendingEvents.push({ type: 'trap' });
        continue;
      }
      if (p.vy > 0) {
        p.y = t.y - p.h;
        if (p.gravityDir === 1) {
          if (!wasGrounded && p.vy > 180) {
            p.scaleX = 1.24;
            p.scaleY = 0.76;
            rt.pendingEvents.push({ type: 'land' });
          }
          p.grounded = true;
        }
        p.vy = 0;
      } else if (p.vy < 0) {
        p.y = t.y + t.h;
        if (p.gravityDir === -1) {
          if (!wasGrounded && p.vy < -180) {
            p.scaleX = 1.24;
            p.scaleY = 0.76;
            rt.pendingEvents.push({ type: 'land' });
          }
          p.grounded = true;
        }
        p.vy = 0;
      } else if (p.gravityDir === 1 && prevY + p.h <= t.y + 4) {
        p.y = t.y - p.h;
        p.grounded = true;
      } else if (p.gravityDir === -1 && prevY >= t.y + t.h - 4) {
        p.y = t.y + t.h;
        p.grounded = true;
      }
    }
  }

  // Re-verify ground support when resting on a corner seam after zeroing vertical velocity
  if (!p.grounded) {
    const footProbe: Rect = {
      x: p.x + 1,
      y: p.gravityDir === 1 ? p.y + p.h : p.y - 2,
      w: Math.max(2, p.w - 2),
      h: 2,
    };
    for (const t of rt.tiles) {
      if (t.active && t.kind !== 'fake' && rectsOverlap(footProbe, t)) {
        p.grounded = true;
        break;
      }
    }
  }

  // Track walk distance for gait-synced stride & step audio
  if (p.grounded && Math.abs(p.vx) > 25) {
    const prevCycle = Math.floor(p.walkDist / 26);
    p.walkDist += Math.abs(p.x - prevX);
    if (Math.floor(p.walkDist / 26) > prevCycle) {
      rt.pendingEvents.push({ type: 'step' });
    }
  }

  // Pressure buttons
  for (const b of rt.buttons) {
    if (!b.pressed && rectsOverlap(p, b)) {
      b.pressed = true;
      rt.pendingEvents.push({ type: 'button' });
      for (const tr of rt.triggers) {
        if (tr.onButton === b.id && (!tr.once || !tr.fired)) {
          if (tr.afterTrigger && !rt.triggers.find((x) => x.id === tr.afterTrigger)?.fired) continue;
          tr.fired = true;
          for (const act of tr.actions) applyTriggerAction(rt, act);
        }
      }
    }
    if (b.pressed) {
      b.pressAnim = Math.min(1, b.pressAnim + dt * 10);
    }
  }

  // Zone triggers
  for (const tr of rt.triggers) {
    if (tr.onButton || !tr.zone) continue;
    if (tr.once && tr.fired) continue;
    if (tr.afterTrigger && !rt.triggers.find((x) => x.id === tr.afterTrigger)?.fired) continue;
    if (tr.requireGrounded && !p.grounded) continue;
    if (tr.requireDir === 'right' && p.vx <= 5) continue;
    if (tr.requireDir === 'left' && p.vx >= -5) continue;

    if (rectsOverlap(p, tr.zone)) {
      tr.fired = true;
      for (const act of tr.actions) applyTriggerAction(rt, act);
    }
  }

  // Bait coins (fire linked onCoin triggers — pure psychological torture!)
  for (const c of rt.coins) {
    if (c.collected) continue;
    if (circleIntersectsRect(c.x, c.y, c.r, p)) {
      c.collected = true;
      rt.pendingEvents.push({ type: 'button' });
      for (const tr of rt.triggers) {
        if (tr.onCoin === c.id && (!tr.once || !tr.fired)) {
          tr.fired = true;
          for (const act of tr.actions) applyTriggerAction(rt, act);
        }
      }
      if (c.lethal) {
        if (sudo?.counterShield) {
          rt.shakeTrauma = Math.min(1, rt.shakeTrauma + 0.25);
          rt.flashTimer = 0.05;
          rt.pendingEvents.push({ type: 'counter', x: c.x, y: c.y, color: '#FACC15' });
        } else if (!sudo?.godMode) {
          killPlayer(rt, 'spike');
          return { shouldRespawn: false, shouldAdvanceLevel: false };
        }
      }
    }
  }

  // Booby-trapped launchpad springs
  for (const sp of rt.springs) {
    if (rectsOverlap(p, sp)) {
      p.vy = -sp.power * p.gravityDir;
      p.grounded = false;
      p.coyoteTimer = 0;
      p.scaleX = 0.78;
      p.scaleY = 1.26;
      sp.anim = 1;
      rt.pendingEvents.push({ type: 'jump' });
    }
  }

  // Blind teleporter portals
  if (p.portalCooldown <= 0) {
    for (const pt of rt.portals) {
      if (!pt.active) continue;
      if (rectsOverlap(p, pt)) {
        p.x = pt.tx;
        p.y = pt.ty;
        p.portalCooldown = 0.45;
        rt.flashTimer = 0.06;
        rt.pendingEvents.push({ type: 'doorMove' });
        break;
      }
    }
  }

  // Mirror shadow clone follows mirrored horizontal position across arena center
  if (rt.clone) {
    rt.clone.x = WORLD_W - (p.x + p.w);
    rt.clone.y = p.y;
    rt.clone.w = p.w;
    rt.clone.h = p.h;
    rt.clone.facing = p.facing === 1 ? -1 : 1;
    rt.clone.grounded = p.grounded;
    rt.clone.walkDist = p.walkDist;
  }

  // Check out-of-bounds death (or vertical wrap in Infinite Loop Madness levels!)
  const isProtected = Boolean(sudo?.godMode || sudo?.counterShield);
  if (rt.def.screenWrap) {
    if (p.y > WORLD_H + 10) {
      p.y = -p.h + 4;
    } else if (p.y + p.h < -10) {
      p.y = WORLD_H - 4;
    }
  } else if (isProtected) {
    if (p.y > WORLD_H + 10) {
      p.y = WORLD_H - p.h;
      p.vy = -680;
      p.grounded = false;
      rt.pendingEvents.push({ type: 'jump' });
    } else if (p.y + p.h < -75) {
      p.y = -p.h + 8;
      p.vy = 480;
    }
  } else if (p.y > WORLD_H + 55 || p.y + p.h < -75) {
    killPlayer(rt, 'pit');
    return { shouldRespawn: false, shouldAdvanceLevel: false };
  }

  // Check hazards (forgiving inset hitbox so near-misses feel awesome)
  if (p.invulnTimer <= 0) {
    const hurtBox: Rect = {
      x: p.x + 3,
      y: p.y + 3,
      w: Math.max(4, p.w - 6),
      h: Math.max(4, p.h - 5),
    };

    for (const s of rt.saws) {
      if (!s.active) continue;
      if (circleIntersectsRect(s.x, s.y, Math.max(4, s.r - 3.5), hurtBox)) {
        if (chaos && (chaos.hazardIsBoost || !applyFalseConsistency(chaos))) {
          p.vy = -560 * p.gravityDir;
          p.vx = Math.sign(p.vx || p.facing) * MOVE_SPEED * 1.45;
          p.invulnTimer = 0.3;
          rt.pendingEvents.push({ type: 'counter', x: s.x, y: s.y, color: '#22D3EE' });
          continue;
        }
        if (sudo?.counterShield) {
          s.active = false;
          rt.shakeTrauma = Math.min(1, rt.shakeTrauma + 0.35);
          rt.flashTimer = 0.05;
          rt.pendingEvents.push({ type: 'counter', x: s.x, y: s.y, color: s.color ?? rt.def.palette.saw });
          continue;
        }
        if (sudo?.godMode) continue;
        killPlayer(rt, 'saw');
        return { shouldRespawn: false, shouldAdvanceLevel: false };
      }
    }

    for (const sp of rt.spikes) {
      const hit = getSpikeHitbox(sp);
      if (hit && rectsOverlap(hurtBox, hit)) {
        if (chaos && (chaos.hazardIsBoost || !applyFalseConsistency(chaos))) {
          p.vy = -520 * p.gravityDir;
          p.invulnTimer = 0.28;
          rt.pendingEvents.push({ type: 'counter', x: sp.x + sp.w / 2, y: sp.y + sp.h / 2, color: '#4ADE80' });
          continue;
        }
        if (sudo?.counterShield) {
          sp.active = false;
          sp.popping = false;
          sp.popProgress = 0;
          rt.shakeTrauma = Math.min(1, rt.shakeTrauma + 0.25);
          rt.flashTimer = 0.04;
          rt.pendingEvents.push({
            type: 'counter',
            x: sp.x + sp.w / 2,
            y: sp.y + sp.h / 2,
            color: sp.color ?? rt.def.palette.spike,
          });
          continue;
        }
        if (sudo?.godMode) continue;
        killPlayer(rt, 'spike');
        return { shouldRespawn: false, shouldAdvanceLevel: false };
      }
    }

    // Chaos mode: silently turn one solid tile lethal
    if (chaos && chaos.corruptTileIndex >= 0 && chaos.corruptTileIndex < rt.tiles.length && !sudo?.godMode) {
      const ct = rt.tiles[chaos.corruptTileIndex];
      if (ct && ct.active && ct.kind !== 'fake' && rt.elapsed > 1.2) {
        const footProbe: Rect = { x: p.x + 2, y: p.y + p.h - 2, w: Math.max(4, p.w - 4), h: 5 };
        if (rectsOverlap(footProbe, ct)) {
          killPlayer(rt, 'spike');
          return { shouldRespawn: false, shouldAdvanceLevel: false };
        }
      }
    }

    for (const proj of rt.projectiles) {
      if (!proj.active) continue;
      if (circleIntersectsRect(proj.x, proj.y, Math.max(2, proj.r - 1.5), hurtBox)) {
        if (sudo?.counterShield) {
          proj.active = false;
          rt.shakeTrauma = Math.min(1, rt.shakeTrauma + 0.2);
          rt.pendingEvents.push({ type: 'counter', x: proj.x, y: proj.y, color: proj.color });
          continue;
        }
        if (sudo?.godMode) continue;
        killPlayer(rt, 'saw');
        return { shouldRespawn: false, shouldAdvanceLevel: false };
      }
    }

    if (rt.clone && rt.elapsed > 0.35 && rectsOverlap(hurtBox, rt.clone)) {
      if (sudo?.counterShield) {
        rt.pendingEvents.push({
          type: 'counter',
          x: rt.clone.x + rt.clone.w / 2,
          y: rt.clone.y + rt.clone.h / 2,
          color: '#A855F7',
        });
        rt.clone = null;
        rt.shakeTrauma = Math.min(1, rt.shakeTrauma + 0.35);
      } else if (!sudo?.godMode) {
        killPlayer(rt, 'unknown');
        return { shouldRespawn: false, shouldAdvanceLevel: false };
      }
    }
  }

  // Check exit door clear
  for (const d of rt.doors) {
    if (!d.active || !d.visible) continue;
    const doorBox: Rect = { x: d.x + 4, y: d.y + 4, w: Math.max(4, d.w - 8), h: Math.max(4, d.h - 4) };
    if (rectsOverlap(p, doorBox)) {
      if (d.fake) {
        // Fake door triggers break!
        d.active = false;
        d.visible = false;
        rt.shakeTrauma = 0.4;
        rt.pendingEvents.push({ type: 'trap' });
      } else if (chaos?.backwardDoor && p.facing === 1 && !sudo?.godMode && !applyFalseConsistency(chaos)) {
        // Chaos rule: real exit door kills unless entered backward (facing left)!
        killPlayer(rt, 'spike');
        return { shouldRespawn: false, shouldAdvanceLevel: false };
      } else {
        p.cleared = true;
        p.clearTimer = CLEAR_ADVANCE_DELAY;
        p.vx = 0;
        p.vy = 0;
        p.x = d.x + (d.w - p.w) / 2;
        rt.pendingEvents.push({ type: 'clear' });
        return { shouldRespawn: false, shouldAdvanceLevel: false };
      }
    }
  }

  return { shouldRespawn: false, shouldAdvanceLevel: false };
}

function updateTiles(rt: LevelRuntime, dt: number): void {
  for (const t of rt.tiles) {
    if (t.delay > 0) {
      t.delay = Math.max(0, t.delay - dt);
      t.shakeTimer = t.delay;
      continue;
    }
    t.shakeTimer = 0;

    if (t.falling && t.active) {
      t.vy = Math.min(900, t.vy + 1350 * dt);
      t.y += t.vy * dt;
      if (t.y > WORLD_H + 180 || t.y + t.h < -180) {
        t.active = false;
        t.visible = false;
      }
    } else if (t.targetX !== undefined && t.targetY !== undefined) {
      const speed = t.moveSpeed * dt;
      t.x = moveToward(t.x, t.targetX, speed);
      t.y = moveToward(t.y, t.targetY, speed);
      if (t.x === t.targetX && t.y === t.targetY) {
        t.targetX = undefined;
        t.targetY = undefined;
      }
    }
  }
}

function updateSaws(rt: LevelRuntime, dt: number): void {
  for (const s of rt.saws) {
    const spin = s.spinSpeed ?? 7.5;
    s.angle += spin * dt;

    if (!s.active) continue;

    if (s.delay > 0) {
      s.delay = Math.max(0, s.delay - dt);
      continue;
    }

    if (s.pulse) {
      s.patrolTime += s.pulse.speed * dt;
      const t = (Math.sin(s.patrolTime) + 1) * 0.5;
      s.r = s.pulse.minR + (s.pulse.maxR - s.pulse.minR) * t;
    } else if (s.targetR !== undefined) {
      s.r = moveToward(s.r, s.targetR, s.rSpeed * dt);
      if (s.r === s.targetR) s.targetR = undefined;
    }

    if (s.chasePlayerX !== undefined && !rt.player.dead) {
      const px = rt.player.x + rt.player.w / 2;
      s.x = moveToward(s.x, px, s.chasePlayerX * dt);
    } else if (s.targetX !== undefined && s.targetY !== undefined) {
      const dx = s.targetX - s.x;
      const dy = s.targetY - s.y;
      const dist = Math.hypot(dx, dy);
      const step = s.moveSpeed * dt;
      if (dist <= step) {
        s.x = s.targetX;
        s.y = s.targetY;
        s.targetX = undefined;
        s.targetY = undefined;
      } else {
        s.x += (dx / dist) * step;
        s.y += (dy / dist) * step;
      }
    } else if (s.patrol) {
      s.patrolTime += s.patrol.speed * dt;
      const wave = Math.sin(s.patrolTime);
      s.x = s.baseX + s.patrol.dx * wave;
      s.y = s.baseY + s.patrol.dy * wave;
    }
  }
}

function updateSpikes(rt: LevelRuntime, dt: number): void {
  for (const sp of rt.spikes) {
    if (!sp.active) continue;
    if (sp.delay > 0) {
      sp.delay = Math.max(0, sp.delay - dt);
      continue;
    }
    if (sp.popping && sp.popProgress < 1) {
      sp.popProgress = Math.min(1, sp.popProgress + dt * 9.5);
    }
    if (sp.targetX !== undefined && sp.targetY !== undefined) {
      const dx = sp.targetX - sp.x;
      const dy = sp.targetY - sp.y;
      const dist = Math.hypot(dx, dy);
      const step = sp.moveSpeed * dt;
      if (dist <= step) {
        sp.x = sp.targetX;
        sp.y = sp.targetY;
        sp.targetX = undefined;
        sp.targetY = undefined;
      } else {
        sp.x += (dx / dist) * step;
        sp.y += (dy / dist) * step;
      }
    }
  }
}

function updateDoors(rt: LevelRuntime, dt: number): void {
  for (const d of rt.doors) {
    if (!d.active) continue;
    if (d.targetX !== undefined && d.targetY !== undefined) {
      const step = d.moveSpeed * dt;
      d.x = moveToward(d.x, d.targetX, step);
      d.y = moveToward(d.y, d.targetY, step);
      if (d.x === d.targetX && d.y === d.targetY) {
        d.targetX = undefined;
        d.targetY = undefined;
      }
    }
  }
}

function updateSprings(rt: LevelRuntime, dt: number): void {
  for (const sp of rt.springs) {
    if (sp.anim > 0) sp.anim = Math.max(0, sp.anim - dt * 5);
    if (sp.delay > 0) {
      sp.delay = Math.max(0, sp.delay - dt);
      continue;
    }
    if (sp.targetX !== undefined && sp.targetY !== undefined) {
      const step = sp.moveSpeed * dt;
      sp.x = moveToward(sp.x, sp.targetX, step);
      sp.y = moveToward(sp.y, sp.targetY, step);
      if (sp.x === sp.targetX && sp.y === sp.targetY) {
        sp.targetX = undefined;
        sp.targetY = undefined;
      }
    }
  }
}

function updateBeatSpikes(rt: LevelRuntime, dt: number): void {
  const interval = rt.def.beatInterval;
  if (!interval || interval <= 0) return;
  rt.beatTimer -= dt;
  if (rt.beatTimer <= 0) {
    rt.beatTimer = interval;
    rt.beatPhase = !rt.beatPhase;
    for (const sp of rt.spikes) {
      if (sp.id.startsWith('beat-a-')) {
        sp.active = rt.beatPhase;
        sp.popping = rt.beatPhase;
        if (!rt.beatPhase) sp.popProgress = 0;
      } else if (sp.id.startsWith('beat-b-')) {
        sp.active = !rt.beatPhase;
        sp.popping = !rt.beatPhase;
        if (rt.beatPhase) sp.popProgress = 0;
      }
    }
  }
}

function updateCannonsAndProjectiles(rt: LevelRuntime, dt: number): void {
  for (const cn of rt.cannons) {
    cn.timer -= dt;
    if (cn.timer <= 0) {
      cn.timer = cn.interval;
      const mag = Math.hypot(cn.dirX, cn.dirY) || 1;
      rt.projectiles.push({
        active: true,
        x: cn.x + cn.w / 2 + (cn.dirX / mag) * (cn.w * 0.55),
        y: cn.y + cn.h / 2 + (cn.dirY / mag) * (cn.h * 0.55),
        vx: (cn.dirX / mag) * cn.speed,
        vy: (cn.dirY / mag) * cn.speed,
        r: cn.bulletR ?? 6,
        color: cn.color ?? '#DC2626',
      });
    }
  }

  for (let i = rt.projectiles.length - 1; i >= 0; i--) {
    const pr = rt.projectiles[i];
    pr.x += pr.vx * dt;
    pr.y += pr.vy * dt;
    if (pr.x < -30 || pr.x > WORLD_W + 30 || pr.y < -30 || pr.y > WORLD_H + 30) {
      rt.projectiles.splice(i, 1);
      continue;
    }
    let hitWall = false;
    for (const t of rt.tiles) {
      if (t.active && t.kind !== 'fake' && circleIntersectsRect(pr.x, pr.y, pr.r * 0.7, t)) {
        hitWall = true;
        break;
      }
    }
    if (hitWall) {
      rt.projectiles.splice(i, 1);
    }
  }
}

/** Zero-GC pooled particle burst helper. */
export function spawnBurst(
  pool: Particle[],
  x: number,
  y: number,
  count: number,
  color: string,
  speedMin: number,
  speedMax: number,
  sizeMin: number,
  sizeMax: number,
  gravity: number,
  lifeMax: number
): void {
  let spawned = 0;
  for (let i = 0; i < pool.length && spawned < count; i++) {
    const pt = pool[i];
    if (pt.active) continue;
    const angle = Math.random() * Math.PI * 2;
    const spd = speedMin + Math.random() * (speedMax - speedMin);
    pt.active = true;
    pt.x = x;
    pt.y = y;
    pt.vx = Math.cos(angle) * spd;
    pt.vy = Math.sin(angle) * spd - 65;
    pt.size = sizeMin + Math.random() * (sizeMax - sizeMin);
    pt.life = lifeMax * (0.65 + Math.random() * 0.35);
    pt.maxLife = pt.life;
    pt.color = color;
    pt.gravity = gravity;
    spawned++;
  }
}

export function updateParticles(pool: Particle[], dt: number): void {
  for (let i = 0; i < pool.length; i++) {
    const pt = pool[i];
    if (!pt.active) continue;
    pt.life -= dt;
    if (pt.life <= 0) {
      pt.active = false;
      continue;
    }
    pt.vy += pt.gravity * dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
  }
}

export function createParticlePool(capacity = 128): Particle[] {
  const pool: Particle[] = [];
  for (let i = 0; i < capacity; i++) {
    pool.push({
      active: false,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      size: 3,
      life: 0,
      maxLife: 1,
      color: '#111111',
      gravity: 600,
    });
  }
  return pool;
}
