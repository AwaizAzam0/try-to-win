import test from 'node:test';
import assert from 'node:assert/strict';
import {
  GHOST_MAX_FRAMES,
  GhostRecorder,
  isBetterGhost,
  makeStageKey,
  sampleGhostFrame,
  sanitizeGhostStore,
  trimGhostStore,
  type GhostRecording,
  type PackedGhostFrame,
} from './ghost';
import type { DoorState, PlayerState } from './types';

function makePlayer(x: number, y: number, vx = 180, facing: 1 | -1 = 1, grounded = true): PlayerState {
  return {
    x,
    y,
    w: 16,
    h: 26,
    vx,
    vy: 0,
    facing,
    grounded,
    coyoteTimer: 0,
    jumpBufferTimer: 0,
    jumpHeldPrev: false,
    walkDist: Math.abs(x),
    scaleX: 1,
    scaleY: 1,
    dead: false,
    deathTimer: 0,
    cleared: false,
    clearTimer: 0,
    blinkTimer: 0,
    gravityDir: 1,
    invulnTimer: 0,
    invertedTimer: 0,
    invertedPermanent: false,
    sizeScale: 1,
    portalCooldown: 0,
  };
}

const DOORS: DoorState[] = [
  { id: 'fake', x: 300, y: 300, w: 32, h: 48, fake: true, active: true, visible: true, moveSpeed: 0 },
  { id: 'exit', x: 700, y: 300, w: 32, h: 48, fake: false, active: true, visible: true, moveSpeed: 0 },
];

test('GhostRecorder samples at ~30Hz, tracks closest distance to real door, and compacts long runs', () => {
  const rec = new GhostRecorder();
  rec.reset();

  for (let i = 0; i <= 120; i++) {
    const t = i / 60;
    const x = 60 + i * 2;
    rec.record(t, makePlayer(x, 300), DOORS);
  }

  const out = rec.finish(makeStageKey(0, 0), false, 2.0, makePlayer(300, 300), DOORS);
  assert.equal(out.stageKey, '0:0');
  assert.equal(out.completed, false);
  assert.equal(out.durationMs, 2000);
  assert.ok(out.frames.length >= 50 && out.frames.length <= 70, `Expected ~60 frames, got ${out.frames.length}`);
  assert.ok(out.bestDistToGoal < 420 && out.bestDistToGoal > 395, `Unexpected dist: ${out.bestDistToGoal}`);

  // Long run exceeding GHOST_MAX_FRAMES must stay capped and preserve start/end
  const longRec = new GhostRecorder();
  longRec.reset();
  for (let i = 0; i <= 4000; i++) {
    longRec.record(i / 30, makePlayer(60 + (i % 500), 300), DOORS);
  }
  const longOut = longRec.finish('0:1', true, 4000 / 30, makePlayer(700, 300), DOORS);
  assert.ok(longOut.frames.length <= GHOST_MAX_FRAMES);
  assert.equal(longOut.frames[0][0], 0);
  assert.equal(longOut.frames[longOut.frames.length - 1][0], longOut.durationMs);
});

test('isBetterGhost enforces stationary rejection, completed priority, faster time, and closer distance', () => {
  const stationary: GhostRecording = {
    stageKey: '0:0',
    completed: false,
    durationMs: 1000,
    bestDistToGoal: 600,
    frames: [
      [0, 600, 3000, 4, 0],
      [1000, 620, 3000, 4, 20],
    ],
    recordedAt: '2026-01-01T00:00:00Z',
  };
  assert.equal(isBetterGhost(stationary, null), false);

  const incFar: GhostRecording = {
    stageKey: '0:0',
    completed: false,
    durationMs: 1200,
    bestDistToGoal: 400,
    frames: [
      [0, 600, 3000, 4, 0],
      [1200, 3000, 3000, 12, 2400],
    ],
    recordedAt: '2026-01-01T00:00:01Z',
  };
  const incNear: GhostRecording = { ...incFar, bestDistToGoal: 250 };
  const incJitter: GhostRecording = { ...incFar, bestDistToGoal: 397 };
  const compSlow: GhostRecording = { ...incFar, completed: true, durationMs: 5000, bestDistToGoal: 0 };
  const compFast: GhostRecording = { ...incFar, completed: true, durationMs: 3200, bestDistToGoal: 0 };

  assert.equal(isBetterGhost(incFar, null), true);
  assert.equal(isBetterGhost(incNear, incFar), true);
  assert.equal(isBetterGhost(incJitter, incFar), false);
  assert.equal(isBetterGhost(compSlow, incNear), true);
  assert.equal(isBetterGhost(incNear, compSlow), false);
  assert.equal(isBetterGhost(compFast, compSlow), true);
  assert.equal(isBetterGhost(compSlow, compFast), false);
});

test('sampleGhostFrame smoothly interpolates positions, builds trail, and fades out incomplete ghosts', () => {
  const frames: PackedGhostFrame[] = [
    [0, 1000, 3000, 12, 0], // x=100, y=300, grounded+moving
    [500, 2000, 2000, 1, 1000], // x=200, y=200, facing left, air
    [1000, 3000, 3000, 4, 2000], // x=300, y=300, grounded
  ];
  const incomplete: GhostRecording = {
    stageKey: '0:0',
    completed: false,
    durationMs: 1000,
    bestDistToGoal: 200,
    frames,
    recordedAt: '2026-01-01T00:00:00Z',
  };

  const mid = sampleGhostFrame(incomplete, 0.25)!;
  assert.ok(Math.abs(mid.x - 150) < 0.01);
  assert.ok(Math.abs(mid.y - 250) < 0.01);
  assert.equal(mid.alpha, 1);
  assert.equal(mid.facing, 1);
  assert.ok(mid.trail.length >= 2);

  const fading = sampleGhostFrame(incomplete, 1.2)!;
  assert.ok(fading.alpha > 0 && fading.alpha < 1);
  assert.equal(sampleGhostFrame(incomplete, 1.6), null);

  const completed: GhostRecording = { ...incomplete, completed: true };
  assert.equal(sampleGhostFrame(completed, 1.05), null);
});

test('sanitizeGhostStore and trimGhostStore drop corrupt entries and keep completed PBs first', () => {
  const goodFrames: PackedGhostFrame[] = [
    [0, 600, 3000, 4, 0],
    [500, 2000, 3000, 12, 1400],
  ];
  const sanitized = sanitizeGhostStore({
    '0:0': { stageKey: '0:0', completed: true, durationMs: 500, bestDistToGoal: 0, frames: goodFrames, recordedAt: '2026-01-01' },
    bad: { stageKey: 'bad', completed: 'nope' },
    oneFrame: { stageKey: '1:0', completed: false, durationMs: 100, bestDistToGoal: 50, frames: [goodFrames[0]] },
  });
  assert.deepEqual(Object.keys(sanitized), ['0:0']);

  const store = {
    a: { stageKey: 'a', completed: false, durationMs: 500, bestDistToGoal: 50, frames: goodFrames, recordedAt: '2026-03-01' },
    b: { stageKey: 'b', completed: true, durationMs: 500, bestDistToGoal: 0, frames: goodFrames, recordedAt: '2026-01-01' },
    c: { stageKey: 'c', completed: false, durationMs: 500, bestDistToGoal: 50, frames: goodFrames, recordedAt: '2026-02-01' },
  };
  const trimmed = trimGhostStore(store, 2);
  assert.equal(Object.keys(trimmed).length, 2);
  assert.ok('b' in trimmed);
  assert.ok('a' in trimmed);
});
