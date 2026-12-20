import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from './levels';
import { createLevelRuntime, MOVE_SPEED, stepSimulation } from './physics';
import { buildLevelStage } from './stages';
import { createDefaultSudoModifiers, normalizeKeyToken, SUDO_KEYS, SudoKeyMatcher } from './sudoKeys';
import { WORLD_H, type InputState } from './types';

const IDLE: InputState = { left: false, right: false, jump: false, jumpJustPressed: false };
const DT = 1 / 60;

function typeSequence(matcher: SudoKeyMatcher, sequence: string, startMs = 1000) {
  let lastResult = null;
  let t = startMs;
  for (const ch of sequence) {
    const key =
      ch === '<'
        ? 'ArrowLeft'
        : ch === '>'
          ? 'ArrowRight'
          : ch === '^'
            ? 'ArrowUp'
            : ch === 'v'
              ? 'ArrowDown'
              : ch;
    const hit = matcher.push(key, t);
    if (hit !== null) lastResult = hit;
    t += 120;
  }
  return lastResult;
}

test('exactly 20 distinct hidden sudo keys exist and all match cleanly', () => {
  assert.equal(SUDO_KEYS.length, 20);
  const seenSeq = new Set<string>();
  const seenAct = new Set<string>();

  for (const entry of SUDO_KEYS) {
    assert.equal(seenSeq.has(entry.sequence), false, `Duplicate sequence: ${entry.sequence}`);
    assert.equal(seenAct.has(entry.action), false, `Duplicate action: ${entry.action}`);
    seenSeq.add(entry.sequence);
    seenAct.add(entry.action);

    const matcher = new SudoKeyMatcher();
    const matched = typeSequence(matcher, entry.sequence);
    assert.equal(matched, entry.action, `Expected ${entry.sequence} to trigger ${entry.action}`);
  }
});

test('all 20 sudo keys trigger immediately on any single arrow key (<, >, or ^) without double-firing', () => {
  for (const entry of SUDO_KEYS) {
    const word = entry.sequence.slice(0, -3);
    for (const arrow of ['<', '>', '^'] as const) {
      const matcher = new SudoKeyMatcher();
      assert.equal(typeSequence(matcher, `${word}${arrow}`), entry.action, `Expected ${word}${arrow} to trigger ${entry.action}`);
    }

    // Typing all three arrows after a word still fires only once (no double-toggle)
    const matcher = new SudoKeyMatcher();
    let hits = 0;
    let t = 1000;
    for (const ch of entry.sequence) {
      const key = ch === '<' ? 'ArrowLeft' : ch === '>' ? 'ArrowRight' : ch === '^' ? 'ArrowUp' : ch;
      if (matcher.push(key, t) === entry.action) hits += 1;
      t += 100;
    }
    assert.equal(hits, 1, `Expected ${entry.sequence} to trigger ${entry.action} exactly once`);
  }

  // Explicit examples: skip+>, last+<, next+>, linux+< / > / ^ / Space
  assert.equal(normalizeKeyToken(' ', 'Space'), '^');
  assert.equal(normalizeKeyToken('Spacebar'), '^');
  assert.equal(normalizeKeyToken('', 'Space'), '^');
  assert.equal(typeSequence(new SudoKeyMatcher(), 'skip>'), 'skipStage');
  assert.equal(typeSequence(new SudoKeyMatcher(), 'last<'), 'prevLevel');
  assert.equal(typeSequence(new SudoKeyMatcher(), 'next>'), 'nextLevel');
  assert.equal(typeSequence(new SudoKeyMatcher(), 'linux<'), 'immortal');
  assert.equal(typeSequence(new SudoKeyMatcher(), 'linux>'), 'immortal');
  assert.equal(typeSequence(new SudoKeyMatcher(), 'linux^'), 'immortal');
  assert.equal(typeSequence(new SudoKeyMatcher(), 'aba<'), 'counterShield');
  assert.equal(typeSequence(new SudoKeyMatcher(), '313>'), 'superSpeed');

  // Old replaced words no longer trigger
  assert.equal(typeSequence(new SudoKeyMatcher(), 'awaiz>'), null);
  assert.equal(typeSequence(new SudoKeyMatcher(), 'prev<'), null);

  // Every sudo key also triggers immediately with Spacebar as '^'
  for (const entry of SUDO_KEYS) {
    const word = entry.sequence.slice(0, -3);
    const matcher = new SudoKeyMatcher();
    let t = 500;
    for (const ch of word) {
      matcher.push(ch, t);
      t += 80;
    }
    assert.equal(matcher.push(' ', t, 'Space'), entry.action, `Expected ${word}+Space to trigger ${entry.action}`);
  }

  // Unicode arrows, literal '+' ignored, and physical key code fallback
  assert.equal(normalizeKeyToken('←'), '<');
  assert.equal(normalizeKeyToken('→'), '>');
  assert.equal(normalizeKeyToken('↑'), '^');
  assert.equal(normalizeKeyToken('Unidentified', 'KeyS'), 's');
  assert.equal(normalizeKeyToken('Unidentified', 'Numpad3'), '3');

  const mPlus = new SudoKeyMatcher();
  assert.equal(typeSequence(mPlus, 'skip+>'), 'skipStage');

  const mCode = new SudoKeyMatcher();
  mCode.push('Unidentified', 100, 'KeyS');
  mCode.push('Unidentified', 150, 'KeyK');
  mCode.push('Unidentified', 200, 'KeyI');
  assert.equal(mCode.shouldSuppressHotkey('Unidentified', 240, 'KeyP'), true);
  mCode.push('Unidentified', 250, 'KeyP');
  assert.equal(mCode.push('Unidentified', 300, 'ArrowRight'), 'skipStage');
});

test('matcher handles uppercase keys, prefix noise, and inactivity timeout reset', () => {
  const matcher = new SudoKeyMatcher();
  assert.equal(normalizeKeyToken('ArrowLeft'), '<');
  assert.equal(normalizeKeyToken('ArrowRight'), '>');
  assert.equal(normalizeKeyToken('ArrowUp'), '^');
  assert.equal(normalizeKeyToken('A'), 'a');

  // Prefix noise + uppercase still matches
  assert.equal(typeSequence(matcher, 'xyzLINUX<>^', 100), 'immortal');

  // Timeout resets partial sequence (> 10s)
  matcher.push('a', 1000);
  matcher.push('b', 1100);
  matcher.push('a', 1200);
  matcher.push('ArrowLeft', 12500);
  matcher.push('ArrowRight', 12600);
  assert.equal(matcher.push('ArrowUp', 12700), null);

  // Any order of Left/Right/Up works right after word (arrow keys or symbol keys)
  assert.equal(typeSequence(matcher, 'aba^><', 14000), 'counterShield');
  assert.equal(typeSequence(matcher, '313><^', 15000), 'superSpeed');
  assert.equal(typeSequence(matcher, 'linux<^>', 16000), 'immortal');

  // Hotkeys R and P are suppressed mid-word (e.g. typing "star", "door", "skip", "flip")
  const m2 = new SudoKeyMatcher();
  m2.push('s', 100);
  m2.push('t', 150);
  m2.push('a', 200);
  assert.equal(m2.shouldSuppressHotkey('r', 250), true);
  assert.equal(m2.shouldSuppressHotkey('p', 250), false);
  const m3 = new SudoKeyMatcher();
  m3.push('s', 100);
  m3.push('k', 150);
  m3.push('i', 200);
  assert.equal(m3.shouldSuppressHotkey('p', 250), true);
  assert.equal(new SudoKeyMatcher().shouldSuppressHotkey('r', 250), false);
});

test('immortal modifier prevents hazard death and bounces player safely out of pits', () => {
  const sudo = { ...createDefaultSudoModifiers(), godMode: true };
  const rt = createLevelRuntime(LEVELS[2]);
  const saw = rt.saws[0];
  rt.player.invulnTimer = 0;
  rt.player.x = saw.x - rt.player.w / 2;
  rt.player.y = saw.y - rt.player.h / 2;
  stepSimulation(rt, IDLE, DT, sudo);
  assert.equal(rt.player.dead, false);
  assert.equal(saw.active, true);

  // Pit safety bounce
  rt.player.y = WORLD_H + 30;
  rt.player.vy = 400;
  stepSimulation(rt, IDLE, DT, sudo);
  assert.equal(rt.player.dead, false);
  assert.ok(rt.player.vy < -500, 'Expected upward rescue bounce from pit');
});

test('counterShield modifier saves player and destroys attacking saw, spike, projectile, and clone', () => {
  const sudo = { ...createDefaultSudoModifiers(), counterShield: true };
  const rt = createLevelRuntime(LEVELS[2]);
  const saw = rt.saws[0];
  rt.player.invulnTimer = 0;
  rt.player.x = saw.x - rt.player.w / 2;
  rt.player.y = saw.y - rt.player.h / 2;
  stepSimulation(rt, IDLE, DT, sudo);
  assert.equal(rt.player.dead, false);
  assert.equal(saw.active, false, 'Expected attacking saw to be destroyed');

  const sp = rt.spikes[0];
  sp.active = true;
  sp.popProgress = 1;
  rt.player.x = sp.x + 2;
  rt.player.y = sp.y + 2;
  stepSimulation(rt, IDLE, DT, sudo);
  assert.equal(rt.player.dead, false);
  assert.equal(sp.active, false, 'Expected attacking spike to be destroyed');

  rt.projectiles.push({ active: true, x: rt.player.x + 6, y: rt.player.y + 10, vx: -120, vy: 0, r: 6, color: '#fff' });
  stepSimulation(rt, IDLE, DT, sudo);
  assert.equal(rt.player.dead, false);
  assert.equal(rt.projectiles[0].active, false, 'Expected attacking projectile to be destroyed');

  rt.elapsed = 1.0;
  rt.clone = { x: rt.player.x, y: rt.player.y, w: rt.player.w, h: rt.player.h, facing: -1, grounded: true, walkDist: 0 };
  // Move player to world center so mirrored clone overlaps during collision check
  rt.player.x = 400 - rt.player.w / 2;
  stepSimulation(rt, IDLE, DT, sudo);
  assert.equal(rt.player.dead, false);
  assert.equal(rt.clone, null, 'Expected mirror clone to be destroyed on contact');
});

test('superSpeed, infiniteJump, and moonGravity modifiers boost physics cleanly', () => {
  const fast = { ...createDefaultSudoModifiers(), speedMult: 1.85 };
  const rt = createLevelRuntime(LEVELS[0]);
  rt.player.grounded = true;
  for (let i = 0; i < 20; i++) {
    stepSimulation(rt, { left: false, right: true, jump: false, jumpJustPressed: false }, DT, fast);
  }
  assert.ok(rt.player.vx > MOVE_SPEED * 1.6, `Expected boosted vx > ${(MOVE_SPEED * 1.6).toFixed(0)}, got ${rt.player.vx.toFixed(0)}`);

  const fly = { ...createDefaultSudoModifiers(), infiniteJump: true, moonGravity: true };
  const rtFly = createLevelRuntime(LEVELS[0]);
  rtFly.player.grounded = false;
  rtFly.player.coyoteTimer = 0;
  rtFly.player.vy = 200;
  stepSimulation(rtFly, { left: false, right: false, jump: true, jumpJustPressed: true }, DT, fly);
  assert.ok(rtFly.player.vy < -400, 'Expected mid-air jump under infiniteJump');
});

test('Level 3 Stage 1 top ledge stays solid and Stage 3 top jump is safe', () => {
  // Stage 1: standing on top right ledge near exit never drops player into abyss
  const rt1 = createLevelRuntime(LEVELS[2]);
  rt1.player.x = 424;
  rt1.player.y = 112 - rt1.player.h;
  rt1.player.grounded = true;
  for (let i = 0; i < 120; i++) {
    stepSimulation(rt1, IDLE, DT);
  }
  assert.equal(rt1.player.dead, false);
  assert.equal(rt1.tiles.find((t) => t.id === 't-5r')?.falling, false);
  assert.equal(rt1.player.y, 112 - rt1.player.h);

  // Stage 3: jumping left from t-4 to top-br never hits s-chute and lands safely across start positions
  for (const sx of [588, 612, 636, 660, 684]) {
    const rt3 = createLevelRuntime(buildLevelStage(LEVELS[2], 2));
    rt3.player.x = sx;
    rt3.player.y = 170 - rt3.player.h;
    rt3.player.grounded = true;
    let landedOnTopBridge = false;
    for (let i = 0; i < 80; i++) {
      const p = rt3.player;
      const j = i === 0;
      stepSimulation(rt3, { left: true, right: false, jump: p.vy < 0 || j, jumpJustPressed: j }, DT);
      assert.equal(rt3.player.dead, false, `L3 S3 died on top jump (sx=${sx}) at frame ${i}, x=${p.x.toFixed(1)}, y=${p.y.toFixed(1)}`);
      if (p.grounded && Math.round(p.y + p.h) === 122) {
        landedOnTopBridge = true;
        break;
      }
    }
    assert.equal(landedOnTopBridge, true, `Expected clean landing on L3 S3 top bridge from sx=${sx}`);
  }

  // Stage 3: running across seamless top deck (top-br -> top-end) never drops into a pit
  const rtTop = createLevelRuntime(buildLevelStage(LEVELS[2], 2));
  rtTop.saws.forEach((s) => (s.active = false));
  rtTop.spikes.forEach((sp) => (sp.active = false));
  rtTop.triggers.length = 0;
  rtTop.player.x = 560;
  rtTop.player.y = 122 - rtTop.player.h;
  rtTop.player.grounded = true;
  for (let i = 0; i < 160 && !rtTop.player.cleared; i++) {
    stepSimulation(rtTop, { left: true, right: false, jump: false, jumpJustPressed: false }, DT);
    assert.equal(rtTop.player.dead, false, `Unexpected fall/death on L3 S3 top deck at x=${rtTop.player.x.toFixed(1)}`);
    assert.equal(Math.round(rtTop.player.y + rtTop.player.h), 122, 'Player should stay smoothly grounded across top deck seam');
  }
  assert.equal(rtTop.player.cleared, true, 'Expected smooth run straight into L3 S3 exit door');

  // Collision corner step-up: descending 5-8px below a ledge corner snaps onto top instead of rejecting sideways
  for (const dy of [1, 3, 5, 7, 8]) {
    const rtCorner = createLevelRuntime(buildLevelStage(LEVELS[2], 2));
    rtCorner.player.x = 574;
    rtCorner.player.y = 122 - rtCorner.player.h + dy;
    rtCorner.player.vx = -250;
    rtCorner.player.vy = 220;
    stepSimulation(rtCorner, { left: true, right: false, jump: false, jumpJustPressed: false }, DT);
    assert.equal(rtCorner.player.grounded, true, `Expected corner snap onto top-br at dy=${dy}px`);
    assert.equal(Math.round(rtCorner.player.y + rtCorner.player.h), 122);
    assert.ok(rtCorner.player.vx < 0, `Expected preserved leftward momentum at dy=${dy}px`);
  }
});
