import assert from 'node:assert/strict';
import test from 'node:test';
import { getHardnessTier, HARDNESS_TIERS } from './hardnessTiers';
import { LEVELS } from './levels';
import { createLevelRuntime, stepSimulation } from './physics';
import { buildLevelStage } from './stages';
import type { LevelDef } from './types';

const DT = 1 / 60;
const BASE_PALETTE = LEVELS[0].palette;

function makeSandbox(overrides: Partial<LevelDef>): LevelDef {
  return {
    index: 0,
    name: 'Sandbox',
    subtitle: '',
    palette: BASE_PALETTE,
    spawn: { x: 100, y: 318 },
    tiles: [
      { id: 'floor', x: 0, y: 344, w: 800, h: 106 },
    ],
    saws: [],
    spikes: [],
    doors: [{ id: 'exit', x: 740, y: 302, w: 32, h: 42 }],
    triggers: [],
    ...overrides,
  };
}

test('all 23 hardness tiers map Levels 1-100 monotonically from 150% to 500%', () => {
  assert.equal(HARDNESS_TIERS.length, 23);
  assert.equal(getHardnessTier(0).hardnessPct, 150);
  assert.equal(getHardnessTier(4).hardnessPct, 165);
  assert.equal(getHardnessTier(9).hardnessPct, 175);
  assert.equal(getHardnessTier(13).hardnessPct, 185);
  assert.equal(getHardnessTier(17).hardnessPct, 200);
  assert.equal(getHardnessTier(49).hardnessPct, 275);
  assert.equal(getHardnessTier(58).hardnessPct, 300);
  assert.equal(getHardnessTier(85).hardnessPct, 400);
  assert.equal(getHardnessTier(94).hardnessPct, 450);
  assert.equal(getHardnessTier(99).hardnessPct, 500);

  let prev = 0;
  for (let i = 0; i < 100; i++) {
    const h = getHardnessTier(i).hardnessPct;
    assert.ok(h >= prev, `Hardness must never decrease at level ${i + 1}`);
    prev = h;
  }
});

test('generated level bands actually carry their signature trap mechanics', () => {
  assert.ok((LEVELS[13].coins?.length ?? 0) > 0, 'L14 should have rigged bait coins');
  assert.ok(
    LEVELS[17].triggers.some((t) => t.actions.some((a) => a.type === 'invertControls')),
    'L18 should have inverted controls tripwire'
  );
  assert.ok((LEVELS[26].springs?.length ?? 0) > 0, 'L27 should have launchpad spring');
  assert.ok((LEVELS[31].portals?.length ?? 0) >= 2, 'L32 should have paired portals');
  assert.ok(
    LEVELS[35].triggers.some((t) => t.actions.some((a) => a.type === 'setPlayerScale')),
    'L36 should have size mutation trigger'
  );
  assert.equal(LEVELS[49].flapMode, true, 'L50 should enable flapMode');
  assert.ok(LEVELS[58].tiles.some((t) => t.kind === 'ice'), 'L59 should have ice tiles');
  assert.equal(buildLevelStage(LEVELS[58], 2).autoRun !== undefined, true, 'L59 Stage 3 should auto-run');
  assert.equal(LEVELS[63].screenWrap, true, 'L64 should enable screenWrap');
  assert.ok((LEVELS[76].cannons?.length ?? 0) > 0, 'L77 should have cannons');
  assert.ok((LEVELS[81].beatInterval ?? 0) > 0, 'L82 should have beat spikes');
  assert.ok(
    LEVELS[90].triggers.some((t) => t.actions.some((a) => a.type === 'rotateRoom')),
    'L91 should rotate the room 180 degrees'
  );
  assert.equal(LEVELS[94].mirrorClone, true, 'L95 should spawn a lethal mirror clone');
});

test('new trap physics (bait coins, springs, portals, invertControls, sizeScale, flapMode, screenWrap, cannons, mirrorClone, rotateRoom) work accurately', () => {
  // Bait coin fires linked spike trigger
  const coinRt = createLevelRuntime(
    makeSandbox({
      coins: [{ id: 'c1', x: 130, y: 328, r: 10 }],
      spikes: [{ id: 'sp1', x: 200, y: 326, w: 30, h: 18, dir: 'up', hidden: true }],
      triggers: [{ id: 'tc1', onCoin: 'c1', actions: [{ type: 'popSpike', id: 'sp1' }] }],
    })
  );
  for (let i = 0; i < 20; i++) stepSimulation(coinRt, { left: false, right: true, jump: false, jumpJustPressed: false }, DT);
  assert.equal(coinRt.coins[0].collected, true);
  assert.equal(coinRt.spikes[0].active, true);

  // Spring launches player violently upward
  const sprRt = createLevelRuntime(
    makeSandbox({
      springs: [{ id: 's1', x: 100, y: 332, w: 36, h: 12, power: 680 }],
    })
  );
  stepSimulation(sprRt, { left: false, right: false, jump: false, jumpJustPressed: false }, DT);
  assert.ok(sprRt.player.vy < -500, 'Spring should launch player high upward');

  // Portal teleports player to destination coordinates
  const portRt = createLevelRuntime(
    makeSandbox({
      portals: [{ id: 'p1', x: 96, y: 300, w: 32, h: 44, tx: 520, ty: 240 }],
    })
  );
  stepSimulation(portRt, { left: false, right: false, jump: false, jumpJustPressed: false }, DT);
  assert.equal(portRt.player.x, 520);
  assert.equal(portRt.player.y, 240);

  // Invert controls swaps Left and Right movement
  const invRt = createLevelRuntime(
    makeSandbox({
      triggers: [{ id: 'ti', zone: { x: 90, y: 290, w: 40, h: 60 }, actions: [{ type: 'invertControls', value: true, duration: 3 }] }],
    })
  );
  const startX = invRt.player.x;
  for (let i = 0; i < 15; i++) stepSimulation(invRt, { left: false, right: true, jump: false, jumpJustPressed: false }, DT);
  assert.ok(invRt.player.x < startX, 'Holding Right under inverted controls should move Left');

  // Screen wrap warps left edge to right edge
  const wrapRt = createLevelRuntime(
    makeSandbox({
      spawn: { x: 2, y: 318 },
      screenWrap: true,
    })
  );
  for (let i = 0; i < 15; i++) stepSimulation(wrapRt, { left: true, right: false, jump: false, jumpJustPressed: false }, DT);
  assert.ok(wrapRt.player.x > 650, 'Running off left edge in screenWrap mode should warp to right side');

  // Flap mode permits mid-air upward flaps
  const flapRt = createLevelRuntime(
    makeSandbox({
      spawn: { x: 100, y: 180 },
      flapMode: true,
    })
  );
  stepSimulation(flapRt, { left: false, right: false, jump: false, jumpJustPressed: false }, DT);
  stepSimulation(flapRt, { left: false, right: false, jump: true, jumpJustPressed: true }, DT);
  assert.ok(flapRt.player.vy < -250, 'flapMode should allow jumping while airborne');

  // Cannons spawn projectiles along firing direction
  const canRt = createLevelRuntime(
    makeSandbox({
      cannons: [{ id: 'cn1', x: 740, y: 280, w: 24, h: 24, dirX: -1, dirY: 0, interval: 1, firstDelay: 0.05, speed: 240 }],
    })
  );
  for (let i = 0; i < 12; i++) stepSimulation(canRt, { left: false, right: false, jump: false, jumpJustPressed: false }, DT);
  assert.ok(canRt.projectiles.length >= 1, 'Cannon should spawn at least one projectile');

  // Mirror clone mirrors player horizontally across WORLD_W (800) and kills on center collision
  const clRt = createLevelRuntime(
    makeSandbox({
      spawn: { x: 300, y: 318 },
      mirrorClone: true,
    })
  );
  for (let i = 0; i < 60 && !clRt.player.dead; i++) {
    stepSimulation(clRt, { left: false, right: true, jump: false, jumpJustPressed: false }, DT);
  }
  assert.equal(clRt.player.dead, true, 'Colliding with the mirror clone should kill the player');

  // Rotate room updates targetRotationDeg and lerps roomRotationDeg smoothly
  const rotRt = createLevelRuntime(
    makeSandbox({
      triggers: [{ id: 'tr', zone: { x: 90, y: 290, w: 40, h: 60 }, actions: [{ type: 'rotateRoom', deg: 180 }] }],
    })
  );
  for (let i = 0; i < 10; i++) stepSimulation(rotRt, { left: false, right: false, jump: false, jumpJustPressed: false }, DT);
  assert.equal(rotRt.targetRotationDeg, 180);
  assert.ok(rotRt.roomRotationDeg > 0, 'roomRotationDeg should smoothly rotate toward 180');
});
