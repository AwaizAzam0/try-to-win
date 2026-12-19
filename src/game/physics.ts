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

export const MOVE_SPEED = 250;
export const ACCEL_GROUND = 3100;
export const DECEL_GROUND = 3200;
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
    },
    tiles,
    saws,
    spikes,
    buttons,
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
    case 'flipGravity': {
      if (rt.player.gravityDir !== action.value) {
        rt.player.gravityDir = action.value;
        rt.player.grounded = false;
        rt.player.coyoteTimer = 0;
        rt.pendingEvents.push({ type: 'gravity' });
      }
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
  dt: number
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
  updateDoors(rt, dt);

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

  // Decay squash-and-stretch exponentially toward (1, 1)
  const damp = Math.exp(-16 * dt);
  p.scaleX = 1 + (p.scaleX - 1) * damp;
  p.scaleY = 1 + (p.scaleY - 1) * damp;

  // Idle blink timer
  p.blinkTimer -= dt;
  if (p.blinkTimer < -0.14) p.blinkTimer = 2.0 + Math.random() * 2.5;

  // Horizontal movement with crisp acceleration & air control
  const moveDir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
  if (moveDir !== 0) {
    p.facing = moveDir > 0 ? 1 : -1;
    const accel = p.grounded ? ACCEL_GROUND : ACCEL_AIR;
    p.vx = moveToward(p.vx, moveDir * MOVE_SPEED, accel * dt);
  } else {
    const decel = p.grounded ? DECEL_GROUND : DECEL_AIR;
    p.vx = moveToward(p.vx, 0, decel * dt);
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

  if (p.jumpBufferTimer > 0 && p.coyoteTimer > 0) {
    p.vy = -JUMP_VEL * p.gravityDir;
    p.grounded = false;
    p.coyoteTimer = 0;
    p.jumpBufferTimer = 0;
    p.scaleX = 0.82;
    p.scaleY = 1.2;
    rt.pendingEvents.push({ type: 'jump' });
  }

  // Variable jump height cut when jump button released early while ascending
  if (!input.jump && p.jumpHeldPrev) {
    if (p.gravityDir === 1 && p.vy < -120) {
      p.vy *= 0.48;
    } else if (p.gravityDir === -1 && p.vy > 120) {
      p.vy *= 0.48;
    }
  }
  p.jumpHeldPrev = input.jump;

  // Gravity
  p.vy += GRAVITY * p.gravityDir * dt;
  if (p.gravityDir === 1 && p.vy > MAX_FALL_SPEED) p.vy = MAX_FALL_SPEED;
  if (p.gravityDir === -1 && p.vy < -MAX_FALL_SPEED) p.vy = -MAX_FALL_SPEED;

  const wasGrounded = p.grounded;
  const prevX = p.x;

  // Move X + resolve collisions against solid active tiles
  p.x += p.vx * dt;
  // Clamp left/right world bounds lightly
  if (p.x < 0) {
    p.x = 0;
    p.vx = Math.max(0, p.vx);
  } else if (p.x + p.w > WORLD_W) {
    p.x = WORLD_W - p.w;
    p.vx = Math.min(0, p.vx);
  }

  for (const t of rt.tiles) {
    if (!t.active || t.kind === 'fake') continue;
    // Ignore tiny vertical overlaps (<= 3px) so feet brushing floor seams never snag horizontally
    if (p.y + p.h <= t.y + 3 || p.y >= t.y + t.h - 3) continue;
    if (rectsOverlap(p, t)) {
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
  p.y += p.vy * dt;
  p.grounded = false;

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

  // Check out-of-bounds death (fell into pit or flew off ceiling)
  if (p.y > WORLD_H + 55 || p.y + p.h < -75) {
    killPlayer(rt, 'pit');
    return { shouldRespawn: false, shouldAdvanceLevel: false };
  }

  // Check hazards (forgiving inset hitbox so near-misses feel awesome)
  if (p.invulnTimer <= 0) {
    const hurtBox: Rect = {
      x: p.x + 3,
      y: p.y + 3,
      w: p.w - 6,
      h: p.h - 5,
    };

    for (const s of rt.saws) {
      if (!s.active) continue;
      if (circleIntersectsRect(s.x, s.y, Math.max(4, s.r - 3.5), hurtBox)) {
        killPlayer(rt, 'saw');
        return { shouldRespawn: false, shouldAdvanceLevel: false };
      }
    }

    for (const sp of rt.spikes) {
      const hit = getSpikeHitbox(sp);
      if (hit && rectsOverlap(hurtBox, hit)) {
        killPlayer(rt, 'spike');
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
