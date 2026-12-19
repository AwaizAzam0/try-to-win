import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from './levels';
import { createLevelRuntime, stepSimulation } from './physics';
import { buildFacebookShareUrl, buildXShareUrl, GAME_URL } from './shareCard';
import { buildLevelStage, STAGES_PER_LEVEL } from './stages';
import { countTotalStars, decodeCookieSave, encodeCookieSave, packStarsString, unpackStarsString } from './storage';
import { applyTheme, BLACK_PALETTE, GREEN_PALETTE } from './themes';
import type { InputState, SaveData } from './types';

const IDLE: InputState = { left: false, right: false, jump: false, jumpJustPressed: false };
const DT = 1 / 60;

test('all 100 levels x 3 stages (300 stages) are valid and survive 3 seconds idle', () => {
  assert.equal(LEVELS.length, 100);
  assert.equal(STAGES_PER_LEVEL, 3);
  let checked = 0;

  for (let idx = 0; idx < LEVELS.length; idx++) {
    const baseLevel = LEVELS[idx];
    assert.equal(baseLevel.index, idx);
    if (idx < 2) {
      assert.equal(baseLevel.difficultyLabel, 'EASY');
    } else if (idx < 98) {
      assert.equal(baseLevel.difficultyLabel, 'BRUTAL');
    } else if (idx === 98) {
      assert.equal(baseLevel.difficultyLabel, 'MESSAGE');
      assert.ok(baseLevel.message?.title && baseLevel.message?.body);
    } else {
      assert.equal(baseLevel.difficultyLabel, 'FINALE');
      assert.ok(baseLevel.message?.title && baseLevel.message?.body);
    }

    for (let stageIdx = 0; stageIdx < STAGES_PER_LEVEL; stageIdx++) {
      const level = buildLevelStage(baseLevel, stageIdx);
      const rt = createLevelRuntime(level);
      for (let i = 0; i < 180; i++) {
        stepSimulation(rt, IDLE, DT);
      }
      assert.equal(
        rt.player.dead,
        false,
        `Level ${idx + 1} Stage ${stageIdx + 1} ("${level.name}") killed an idle player!`
      );
      assert.equal(
        rt.player.cleared,
        false,
        `Level ${idx + 1} Stage ${stageIdx + 1} ("${level.name}") auto-cleared with no input!`
      );
      assert.ok(
        rt.doors.some((d) => !d.fake),
        `Level ${idx + 1} Stage ${stageIdx + 1} must have at least one real exit door.`
      );
      for (const door of rt.doors) {
        for (const tile of rt.tiles) {
          if (!tile.active || tile.kind === 'fake') continue;
          const overlaps =
            door.x < tile.x + tile.w &&
            door.x + door.w > tile.x &&
            door.y < tile.y + tile.h &&
            door.y + door.h > tile.y;
          assert.equal(
            overlaps,
            false,
            `Level ${idx + 1} Stage ${stageIdx + 1}: door "${door.id}" overlaps solid tile "${tile.id}"!`
          );
        }
      }
      checked += 1;
    }
  }
  assert.equal(checked, 300);
});

test('cookie save packs and restores 100 levels of 3-star progress under 4KB', () => {
  const stars: Record<number, number> = { 0: 3, 1: 2, 2: 1, 98: 3, 99: 3 };
  const packed = packStarsString(stars);
  assert.equal(packed.length, 100);
  const unpacked = unpackStarsString(packed);
  assert.deepEqual(unpacked, stars);
  assert.equal(countTotalStars(stars), 12);

  const sample: SaveData = {
    highestUnlocked: 5,
    completedLevels: [0, 98, 99],
    bestDeaths: { 0: 0 },
    levelStars: stars,
    bestTotalTimeMs: 91000,
    totalDeaths: 47,
    finishes: 2,
    history: [],
    muted: true,
    showTouchControls: false,
    theme: 'black',
    ghostEnabled: true,
  };
  const encoded = encodeCookieSave(sample);
  assert.ok(encoded.length < 1024, `Expected compact cookie save < 1KB, got ${encoded.length}`);
  const decoded = decodeCookieSave(encoded)!;
  assert.equal(decoded.highestUnlocked, 5);
  assert.equal(decoded.totalDeaths, 47);
  assert.equal(decoded.finishes, 2);
  assert.equal(decoded.bestTotalTimeMs, 91000);
  assert.equal(decoded.muted, true);
  assert.equal(decoded.showTouchControls, false);
  assert.equal(decoded.theme, 'black');
  assert.deepEqual(decoded.levelStars, stars);
});

test('jump physics respect gravity and variable jump cut', () => {
  const rt = createLevelRuntime(LEVELS[0]);
  for (let i = 0; i < 20; i++) stepSimulation(rt, IDLE, DT);
  assert.equal(rt.player.grounded, true);
  const groundY = rt.player.y;

  stepSimulation(rt, { left: false, right: false, jump: true, jumpJustPressed: true }, DT);
  let minYFull = rt.player.y;
  for (let i = 0; i < 40; i++) {
    stepSimulation(rt, { left: false, right: false, jump: true, jumpJustPressed: false }, DT);
    if (rt.player.y < minYFull) minYFull = rt.player.y;
  }
  const fullHeight = groundY - minYFull;
  assert.ok(fullHeight > 70 && fullHeight < 105, `Expected crisp jump height ~84px, got ${fullHeight.toFixed(1)}px`);

  const rtShort = createLevelRuntime(LEVELS[0]);
  for (let i = 0; i < 20; i++) stepSimulation(rtShort, IDLE, DT);
  stepSimulation(rtShort, { left: false, right: false, jump: true, jumpJustPressed: true }, DT);
  let minYShort = rtShort.player.y;
  for (let i = 0; i < 40; i++) {
    stepSimulation(rtShort, IDLE, DT);
    if (rtShort.player.y < minYShort) minYShort = rtShort.player.y;
  }
  const shortHeight = groundY - minYShort;
  assert.ok(shortHeight < fullHeight * 0.75, `Expected short hop (${shortHeight.toFixed(1)}) < full (${fullHeight.toFixed(1)})`);
});

test('coyote time allows jumping briefly after walking off a ledge', () => {
  const rt = createLevelRuntime(LEVELS[2]);
  rt.player.x = 674;
  rt.player.y = 174 - rt.player.h;
  rt.player.grounded = true;
  stepSimulation(rt, { left: false, right: true, jump: false, jumpJustPressed: false }, DT);
  rt.player.x = 690;
  rt.player.grounded = false;
  rt.player.coyoteTimer = 0.08;
  stepSimulation(rt, { left: false, right: false, jump: true, jumpJustPressed: true }, DT);
  assert.ok(rt.player.vy < -300, 'Expected coyote jump to trigger upward velocity');
});

test('Level 3 (Saw Wave) triggers brutal saw wave and collision kills player', () => {
  const rt = createLevelRuntime(LEVELS[2]);
  assert.equal(rt.def.name, 'Saw Wave');
  for (let i = 0; i < 90; i++) {
    stepSimulation(rt, { left: false, right: true, jump: false, jumpJustPressed: false }, DT);
  }
  const tr = rt.triggers.find((t) => t.id === 'tr-wave-1');
  assert.equal(tr?.fired, true, 'Expected Level 3 saw wave trigger to fire');

  const saw = rt.saws[0];
  rt.player.invulnTimer = 0;
  rt.player.vx = 0;
  rt.player.vy = 0;
  rt.player.x = saw.x - rt.player.w / 2;
  rt.player.y = 174 - rt.player.h;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.player.dead, true, 'Expected saw collision to kill player');
});

test('Level 4 (Trust the Stairs) teleports exit door back to top-left', () => {
  const rt = createLevelRuntime(LEVELS[3]);
  assert.equal(rt.def.name, 'Trust the Stairs');
  const door = rt.doors.find((d) => d.id === 'exit')!;
  assert.equal(door.x, 662);

  rt.player.x = 560;
  rt.player.y = 300;
  stepSimulation(rt, IDLE, DT);
  assert.equal(door.x, 84);
  assert.equal(door.y, 78);
});

test('Level 8 (Up Is Down) reverses gravity upward', () => {
  const rt = createLevelRuntime(LEVELS[7]);
  assert.equal(rt.def.name, 'Up Is Down');
  assert.equal(rt.player.gravityDir, 1);
  rt.player.x = 245;
  rt.player.y = 300;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.player.gravityDir, -1);
});

test('Level 9 (Phantom Door) fake door explodes into a spike without clearing', () => {
  const rt = createLevelRuntime(LEVELS[8]);
  assert.equal(rt.def.name, 'Phantom Door');
  const fakeDoor = rt.doors.find((d) => d.id === 'fake-exit')!;
  assert.equal(fakeDoor.fake, true);
  rt.player.x = 310;
  rt.player.y = 260;
  stepSimulation(rt, IDLE, DT);
  assert.equal(fakeDoor.active, false);
  assert.equal(rt.player.cleared, false);
  assert.equal(rt.spikes.find((s) => s.id === 'fake-door-spike')?.active, true);
});

test('Level 11 (noooooo) triggers hanging saw pillar, air spikes, and end plank drop', () => {
  const rt = createLevelRuntime(LEVELS[10]);
  assert.equal(rt.def.name, 'noooooo');

  const btn = rt.buttons.find((b) => b.id === 'btn-no')!;
  rt.player.x = btn.x + 6;
  rt.player.y = btn.y - 6;
  stepSimulation(rt, IDLE, DT);
  assert.equal(btn.pressed, true);
  assert.equal(rt.saws.find((s) => s.id === 'saw-no')?.targetY, 248);

  rt.player.x = 550;
  rt.player.y = 300;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.spikes.find((sp) => sp.id === 'sp-air-no')?.active, true);

  rt.player.x = 640;
  rt.player.y = 300;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.tiles.find((t) => t.id === 'end-plank')?.falling, true);
  assert.equal(rt.doors.find((d) => d.id === 'exit')?.targetY, 266);
});

test('Level 100 (The Summit) clears game and themes/share URLs behave properly', () => {
  const rt = createLevelRuntime(buildLevelStage(LEVELS[99], 2));
  assert.equal(rt.def.name, 'The Summit');
  assert.ok(rt.def.message?.title.includes('PART 3/3'));
  const door = rt.doors.find((d) => d.id === 'exit')!;
  rt.player.x = door.x + 8;
  rt.player.y = door.y + 8;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.player.cleared, true);
  let advance = false;
  for (let i = 0; i < 40; i++) {
    const res = stepSimulation(rt, IDLE, DT);
    if (res.shouldAdvanceLevel) advance = true;
  }
  assert.equal(advance, true);

  assert.equal(applyTheme(LEVELS[0].palette, 'classic'), LEVELS[0].palette);
  assert.equal(applyTheme(LEVELS[0].palette, 'green'), GREEN_PALETTE);
  assert.equal(applyTheme(LEVELS[0].palette, 'black'), BLACK_PALETTE);

  const fb = buildFacebookShareUrl(42, 125000, 2);
  const x = buildXShareUrl(42, 125000, 2);
  assert.ok(fb.includes(encodeURIComponent(GAME_URL)));
  assert.ok(x.includes(encodeURIComponent(GAME_URL)));
  assert.ok(fb.includes('42'));
  assert.ok(x.includes('02%3A05'));
});
