import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from './levels';
import { createLevelRuntime, stepSimulation } from './physics';
import { buildFacebookShareUrl, buildShareMessage, buildXShareUrl, GAME_URL, sanitizeChampionName } from './shareCard';
import { buildLevelStage, STAGES_PER_LEVEL } from './stages';
import { sanitizePlayerColor, sanitizePlayerSkin } from './skins';
import { countTotalStars, decodeCookieSave, encodeCookieSave, mergeSaves, packStarsString, unpackStarsString } from './storage';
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
      const idleFrames = level.autoRun ? 18 : 180;
      for (let i = 0; i < idleFrames; i++) {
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
    currentLevel: 4,
    currentStage: 2,
    completedLevels: [0, 98, 99],
    bestDeaths: { 0: 0 },
    levelStars: stars,
    bestTotalTimeMs: 91000,
    runTimeMs: 42500,
    runDeaths: 7,
    updatedAt: 1700000005000,
    totalDeaths: 47,
    finishes: 2,
    history: [],
    muted: true,
    showTouchControls: false,
    theme: 'black',
    ghostEnabled: true,
    playerSkin: 'ninja',
    playerColor: '#2563EB',
    championName: 'Awaiz',
    gameMode: 'legend',
  };
  const encoded = encodeCookieSave(sample);
  assert.ok(encoded.length < 1024, `Expected compact cookie save < 1KB, got ${encoded.length}`);
  const decoded = decodeCookieSave(encoded)!;
  assert.equal(decoded.highestUnlocked, 5);
  assert.equal(decoded.currentLevel, 4);
  assert.equal(decoded.currentStage, 2);
  assert.equal(decoded.runTimeMs, 42500);
  assert.equal(decoded.runDeaths, 7);
  assert.equal(decoded.updatedAt, 1700000005000);
  assert.equal(decoded.totalDeaths, 47);
  assert.equal(decoded.finishes, 2);
  assert.equal(decoded.bestTotalTimeMs, 91000);
  assert.equal(decoded.muted, true);
  assert.equal(decoded.showTouchControls, false);
  assert.equal(decoded.theme, 'black');
  assert.equal(decoded.playerSkin, 'ninja');
  assert.equal(decoded.playerColor, '#2563EB');
  assert.equal(decoded.championName, 'Awaiz');
  assert.equal(decoded.gameMode, 'legend');
  assert.deepEqual(decoded.levelStars, stars);

  // Skin, color, and champion name sanitizers safely normalize valid and invalid values
  assert.equal(sanitizePlayerSkin('knight'), 'knight');
  assert.equal(sanitizePlayerSkin('invalid-skin'), 'classic');
  assert.equal(sanitizePlayerColor('#0891b2'), '#0891B2');
  assert.equal(sanitizePlayerColor('javascript:alert(1)'), null);
  assert.equal(sanitizePlayerColor(null), null);
  assert.equal(sanitizeChampionName('  Awaiz   Azam\n '), 'Awaiz Azam');
  assert.equal(sanitizeChampionName('A'.repeat(40)).length, 24);
  assert.equal(sanitizeChampionName(null), '');
  assert.ok(buildShareMessage(12, 60000, 1, 'Awaiz').startsWith('Awaiz conquered all 100 brutal levels'));
  assert.ok(buildShareMessage(12, 60000, 1, '').startsWith('I conquered all 100 brutal levels'));

  // Merge restores newer cookie resume state even if localStorage was wiped/older
  const staleLocal: SaveData = {
    ...sample,
    highestUnlocked: 1,
    currentLevel: 0,
    currentStage: 0,
    runTimeMs: 0,
    runDeaths: 0,
    updatedAt: 1700000001000,
    levelStars: { 0: 3 },
  };
  const merged = mergeSaves(staleLocal, decoded);
  assert.equal(merged.highestUnlocked, 5);
  assert.equal(merged.currentLevel, 4);
  assert.equal(merged.currentStage, 2);
  assert.equal(merged.runTimeMs, 42500);
  assert.equal(merged.runDeaths, 7);
  assert.equal(merged.levelStars[99], 3);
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
  const rt = createLevelRuntime(LEVELS[0]);
  rt.player.x = 334;
  rt.player.y = 344 - rt.player.h;
  rt.player.grounded = true;
  stepSimulation(rt, { left: false, right: true, jump: false, jumpJustPressed: false }, DT);
  rt.player.x = 356;
  rt.player.grounded = false;
  rt.player.coyoteTimer = 0.08;
  stepSimulation(rt, { left: false, right: false, jump: true, jumpJustPressed: true }, DT);
  assert.ok(rt.player.vy < -300, 'Expected coyote jump to trigger upward velocity');
});

test('Level 3 (Mini Heart Attack) triggers center drop saw, left rush saw, and edge spike', () => {
  const rt = createLevelRuntime(LEVELS[2]);
  assert.equal(rt.def.name, 'Mini Heart Attack');

  // Step onto Tier 2 right
  rt.player.x = 420;
  rt.player.y = 260;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.triggers.find((t) => t.id === 'tr-mha-1')?.fired, true);
  assert.equal(rt.saws.find((s) => s.id === 's-top-drop')?.targetY, 396);
  assert.equal(rt.tiles.find((t) => t.id === 't-1l')?.falling, true);

  // Step onto Tier 3 left
  rt.player.x = 310;
  rt.player.y = 202;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.triggers.find((t) => t.id === 'tr-mha-2')?.fired, true);
  assert.equal(rt.saws.find((s) => s.id === 's-left-rush')?.targetX, 248);
  assert.equal(rt.spikes.find((sp) => sp.id === 'sp-t4-edge')?.active, true);

  // Saw collision kills player
  const saw = rt.saws.find((s) => s.id === 's-top-drop')!;
  rt.player.invulnTimer = 0;
  rt.player.vx = 0;
  rt.player.vy = 0;
  rt.player.x = saw.x - rt.player.w / 2;
  rt.player.y = saw.y - rt.player.h / 2;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.player.dead, true, 'Expected saw collision to kill player');
});

test('Level 4 (Hidden Door) unlocks hidden alcove gate and activates lower saws', () => {
  const rt = createLevelRuntime(LEVELS[3]);
  assert.equal(rt.def.name, 'Hidden Door');
  assert.equal(rt.tiles.find((t) => t.id === 'door-hatch')?.active, true);

  // Drop down the right shaft
  rt.player.x = 670;
  rt.player.y = 260;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.tiles.find((t) => t.id === 'door-hatch')?.active, false);
  assert.equal(rt.saws.find((s) => s.id === 's-lower-roll')?.active, true);
  assert.equal(rt.saws.find((s) => s.id === 's-lower-roll')?.targetX, 610);

  // Returning left wakes floor pop saw
  rt.player.x = 530;
  rt.player.y = 310;
  stepSimulation(rt, { left: true, right: false, jump: false, jumpJustPressed: false }, DT);
  assert.equal(rt.saws.find((s) => s.id === 's-pop-floor')?.active, true);
});

test('Level 5 (Door Maze) breaks fake doors and slides closing staircase into place', () => {
  const rt = createLevelRuntime(LEVELS[4]);
  assert.equal(rt.def.name, 'Door Maze');

  // Approach fake left door
  rt.player.x = 250;
  rt.player.y = 360;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.doors.find((d) => d.id === 'fake-l')?.active, false);
  assert.equal(rt.spikes.find((s) => s.id === 'sp-fake-l')?.active, true);
  assert.equal(rt.tiles.find((t) => t.id === 'fl-trap-l')?.falling, true);

  // Approach fake right door to deploy closing staircase
  rt.player.x = 510;
  rt.player.y = 360;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.doors.find((d) => d.id === 'fake-r')?.active, false);
  assert.equal(rt.tiles.find((t) => t.id === 'stair-1')?.active, true);
  assert.equal(rt.tiles.find((t) => t.id === 'stair-2')?.targetX, 580);
  assert.equal(rt.tiles.find((t) => t.id === 'stair-3')?.targetX, 500);
});

test('Level 7 (Five Pillars) raises crimson pop blocks and wakes Pillar 3 saw', () => {
  const rt = createLevelRuntime(LEVELS[6]);
  assert.equal(rt.def.name, 'Five Pillars');

  rt.player.x = 135;
  rt.player.y = 322;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.tiles.find((t) => t.id === 'pop-1')?.active, true);
  assert.equal(rt.tiles.find((t) => t.id === 'pop-4')?.targetY, 324);

  rt.player.x = 370;
  rt.player.y = 322;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.saws.find((s) => s.id === 's-pil-3')?.active, true);
});

test('Level 8 (Freefall Chute) drops top pad on move and collapses fake door floors', () => {
  const rt = createLevelRuntime(LEVELS[7]);
  assert.equal(rt.def.name, 'Freefall Chute');
  assert.equal(rt.tiles.find((t) => t.id === 'top-pad')?.falling, false);

  rt.player.x = 350;
  rt.player.y = 34;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.tiles.find((t) => t.id === 'top-pad')?.falling, true);

  rt.player.x = 380;
  rt.player.y = 370;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.tiles.find((t) => t.id === 'bot-fake-3')?.falling, true);
});

test('Level 9 (Twin Corridor) breaks lower fake door and springs center saw pit ambush', () => {
  const rt = createLevelRuntime(LEVELS[8]);
  assert.equal(rt.def.name, 'Twin Corridor');

  rt.player.x = 600;
  rt.player.y = 350;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.doors.find((d) => d.id === 'fake-exit')?.active, false);
  assert.equal(rt.spikes.find((s) => s.id === 'sp-bot-r')?.active, true);

  rt.player.x = 490;
  rt.player.y = 350;
  stepSimulation(rt, { left: true, right: false, jump: false, jumpJustPressed: false }, DT);
  assert.equal(rt.tiles.find((t) => t.id === 'bot-trap-mid')?.falling, true);
  assert.equal(rt.saws.find((s) => s.id === 's-center-drop')?.active, true);
  assert.equal(rt.saws.find((s) => s.id === 's-center-drop')?.targetY, 356);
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

test('Level 6 (Devil Level) triggers ceiling spikes, saw pit floor, and end pocket morph', () => {
  const rt = createLevelRuntime(LEVELS[5]);
  assert.equal(rt.def.name, 'Devil Level');

  rt.player.x = 160;
  rt.player.y = 280;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.spikes.find((s) => s.id === 'sp-ceil-1')?.active, true);
  assert.equal(rt.tiles.find((t) => t.id === 'floor-trap-a')?.falling, true);
  assert.equal(rt.saws.find((s) => s.id === 's-pit-1')?.active, true);

  rt.player.x = 540;
  rt.player.y = 280;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.tiles.find((t) => t.id === 'end-l-wall')?.active, true);
  assert.equal(rt.doors.find((d) => d.id === 'exit')?.targetY, 304);
});

test('Level 10 (What A Game) opens pitfall, drops ceiling spikes, and raises pop-up block', () => {
  const rt = createLevelRuntime(LEVELS[9]);
  assert.equal(rt.def.name, 'What A Game');

  rt.player.x = 280;
  rt.player.y = 300;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.tiles.find((t) => t.id === 'fl-pit1')?.active, false);
  assert.equal(rt.spikes.find((s) => s.id === 'sp-pit-drop')?.active, true);

  rt.player.x = 336;
  rt.player.y = 360;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.spikes.find((s) => s.id === 'sp-pit-drop')?.targetY, 402);

  rt.player.x = 420;
  rt.player.y = 280;
  stepSimulation(rt, IDLE, DT);
  assert.equal(rt.tiles.find((t) => t.id === 'pop-block')?.active, true);
  assert.equal(rt.tiles.find((t) => t.id === 'fl-pit2')?.falling, true);
});

test('Level 1, Level 6 (Devil Level), and Level 10 (What A Game) are completable with real inputs', () => {
  // Level 1: hold right and hop across gap
  const rt1 = createLevelRuntime(LEVELS[0]);
  for (let i = 0; i < 240 && !rt1.player.cleared; i++) {
    const needJump = rt1.player.grounded && rt1.player.x >= 325 && rt1.player.x <= 355;
    stepSimulation(rt1, { left: false, right: true, jump: needJump, jumpJustPressed: needJump }, DT);
  }
  assert.equal(rt1.player.dead, false, 'Level 1 run should not die');
  assert.equal(rt1.player.cleared, true, 'Level 1 should clear cleanly');

  // Level 6 (Devil Level): low tap-jumps over saw pits + end sneak spike
  const rt6 = createLevelRuntime(LEVELS[5]);
  for (let i = 0; i < 360 && !rt6.player.cleared; i++) {
    const p = rt6.player;
    // Short tap jump before pit A (x~180..210), pit B (x~365..394), and end spike (x~528..552)
    const wantTapJump =
      p.grounded &&
      ((p.x >= 178 && p.x <= 206) ||
        (p.x >= 362 && p.x <= 390) ||
        (p.x >= 508 && p.x <= 534));
    // Keep jumps low under ceiling spikes (x < 516), then normal jump over end-sneak spike
    const holdLowJump = p.x < 516 ? p.vy < -220 : p.vy < -140;
    stepSimulation(rt6, { left: false, right: true, jump: wantTapJump || holdLowJump, jumpJustPressed: wantTapJump }, DT);
  }
  assert.equal(rt6.player.dead, false, `Level 6 died at x=${rt6.player.x.toFixed(1)}, y=${rt6.player.y.toFixed(1)}`);
  assert.equal(rt6.player.cleared, true, 'Level 6 (Devil Level) should be completable');

  // Level 10 (What A Game): jump early over Pit 1, hop onto pop-block, jump final spikes
  const rt10 = createLevelRuntime(LEVELS[9]);
  for (let i = 0; i < 360 && !rt10.player.cleared; i++) {
    const p = rt10.player;
    const wantJump =
      p.grounded &&
      ((p.x >= 285 && p.x <= 318) ||
        (p.x >= 452 && p.x <= 486) ||
        (p.x >= 545 && p.x <= 584));
    const holdFull = p.x >= 545 ? p.vy < 120 : p.vy < -80;
    stepSimulation(rt10, { left: false, right: true, jump: wantJump || holdFull, jumpJustPressed: wantJump }, DT);
  }
  assert.equal(rt10.player.dead, false, `Level 10 died at x=${rt10.player.x.toFixed(1)}, y=${rt10.player.y.toFixed(1)}`);
  assert.equal(rt10.player.cleared, true, 'Level 10 (What A Game) should be completable');
});

test('Levels 3, 4, 5, 7, 8, and 9 are completable with real inputs', () => {
  // Level 3 (Mini Heart Attack): zig-zag up tiers dodging the center saw
  const rt3 = createLevelRuntime(LEVELS[2]);
  let lastFloorY3 = 402;
  for (let i = 0; i < 480 && !rt3.player.cleared; i++) {
    const p = rt3.player;
    if (p.grounded) lastFloorY3 = Math.round(p.y + p.h);
    let left = false;
    let right = false;
    let wantJump = false;
    if (lastFloorY3 >= 400) {
      if (p.grounded) {
        right = p.x < 448;
        wantJump = p.x >= 444;
      } else if (p.y + p.h <= 344) {
        left = true;
      } else if (p.x < 448) {
        right = true;
      }
    } else if (lastFloorY3 >= 342) {
      if (p.grounded) {
        left = p.x > 316;
        wantJump = p.x <= 324;
      } else if (p.y + p.h <= 286 || p.x < 342) {
        right = true;
      }
    } else if (lastFloorY3 >= 284) {
      if (p.grounded) {
        right = p.x < 454;
        wantJump = p.x >= 450;
      } else if (p.y + p.h <= 228) {
        left = true;
      } else if (p.x < 452) {
        right = true;
      }
    } else if (lastFloorY3 >= 226) {
      if (p.grounded) {
        left = p.x > 332;
        wantJump = p.x <= 336;
      } else if (p.y + p.h <= 170) {
        right = true;
      } else if (p.x > 332) {
        left = true;
      }
    } else if (lastFloorY3 >= 168) {
      if (p.grounded) {
        right = p.x < 454;
        wantJump = p.x >= 450;
      } else if (p.y + p.h <= 112) {
        left = true;
      } else if (p.x < 452) {
        right = true;
      }
    } else {
      if (p.x > 392) left = true;
      else if (p.x < 386) right = true;
    }
    const hold = p.vy < 40;
    stepSimulation(rt3, { left, right, jump: wantJump || hold, jumpJustPressed: wantJump }, DT);
  }
  assert.equal(rt3.player.dead, false, `Level 3 died at x=${rt3.player.x.toFixed(1)}, y=${rt3.player.y.toFixed(1)}`);
  assert.equal(rt3.player.cleared, true, 'Level 3 (Mini Heart Attack) should be completable');

  // Level 4 (Hidden Door): run right, jump upper saw, drop right shaft, return left over lower & pop saws
  const rt4 = createLevelRuntime(LEVELS[3]);
  for (let i = 0; i < 600 && !rt4.player.cleared; i++) {
    const p = rt4.player;
    const upperSaw = rt4.saws.find((s) => s.id === 's-upper-roll')!;
    const lowerSaw = rt4.saws.find((s) => s.id === 's-lower-roll')!;
    const popSaw = rt4.saws.find((s) => s.id === 's-pop-floor')!;
    const inUpper = p.y < 230;
    const left = !inUpper;
    const right = inUpper;
    const distUpper = upperSaw.x - (p.x + p.w / 2);
    const distLower = (p.x + p.w / 2) - lowerSaw.x;
    const distPop = (p.x + p.w / 2) - popSaw.x;
    const wantJump =
      p.grounded &&
      ((inUpper && distUpper > 10 && distUpper < 85) ||
        (!inUpper && Math.abs(distLower) < 85 && lowerSaw.active) ||
        (!inUpper && distPop > 0 && distPop < 85 && popSaw.active));
    stepSimulation(rt4, { left, right, jump: wantJump || p.vy < -40, jumpJustPressed: wantJump }, DT);
  }
  assert.equal(rt4.player.dead, false, `Level 4 died at x=${rt4.player.x.toFixed(1)}, y=${rt4.player.y.toFixed(1)}`);
  assert.equal(rt4.player.cleared, true, 'Level 4 (Hidden Door) should be completable');

  // Level 5 (Door Maze): head right, hop over fake-r trap onto right floor, climb stair-1 -> stair-2 -> stair-3 -> exit-ledge
  const rt5 = createLevelRuntime(LEVELS[4]);
  for (let i = 0; i < 540 && !rt5.player.cleared; i++) {
    const p = rt5.player;
    const floorY = Math.round(p.y + p.h);
    const stairsReady = rt5.triggers.find((t) => t.id === 'tr-dm-stairs')?.fired ?? false;
    let left = false;
    let right = false;
    let wantJump = false;
    if (stairsReady && floorY <= 210 && p.x >= 590) {
      right = true;
    } else if (stairsReady && floorY <= 254 && p.x >= 490) {
      right = p.x < 605;
      wantJump = p.grounded && p.x >= 565;
    } else if (stairsReady && floorY <= 300 && p.x >= 560) {
      left = p.x > 602;
      wantJump = p.grounded && p.x <= 616;
    } else if (stairsReady && floorY <= 346 && p.x >= 650) {
      left = p.x > 688;
      wantJump = p.grounded && p.x <= 698;
    } else {
      // On pedestal or main floor: go right, jump fake-r trap (x=472..496), then jump onto stair-1 at x>=632
      right = p.x < 710;
      wantJump = p.grounded && ((p.x >= 472 && p.x <= 496) || (p.x >= 632 && p.x <= 666));
    }
    if (!p.grounded && stairsReady) {
      if (p.y + p.h < 252 && p.x < 630 && p.x >= 500) right = true;
      else if (p.y + p.h < 298 && p.x > 580 && floorY > 254) left = true;
    }
    stepSimulation(rt5, { left, right, jump: wantJump || p.vy < 40, jumpJustPressed: wantJump }, DT);
  }
  assert.equal(rt5.player.dead, false, `Level 5 died at x=${rt5.player.x.toFixed(1)}, y=${rt5.player.y.toFixed(1)}`);
  assert.equal(rt5.player.cleared, true, 'Level 5 (Door Maze) should be completable');

  // Level 7 (Five Pillars): run right and low-hop each crimson bridge & pillar spike
  const rt7 = createLevelRuntime(LEVELS[6]);
  for (let i = 0; i < 420 && !rt7.player.cleared; i++) {
    const p = rt7.player;
    const wantJump =
      p.grounded &&
      ((p.x >= 124 && p.x <= 140) ||
        (p.x >= 196 && p.x <= 216) ||
        (p.x >= 268 && p.x <= 284) ||
        (p.x >= 340 && p.x <= 360) ||
        (p.x >= 412 && p.x <= 428) ||
        (p.x >= 484 && p.x <= 504) ||
        (p.x >= 556 && p.x <= 572));
    const holdLow = p.vy < -170;
    stepSimulation(rt7, { left: false, right: true, jump: wantJump || holdLow, jumpJustPressed: wantJump }, DT);
  }
  assert.equal(rt7.player.dead, false, `Level 7 died at x=${rt7.player.x.toFixed(1)}, y=${rt7.player.y.toFixed(1)}`);
  assert.equal(rt7.player.cleared, true, 'Level 7 (Five Pillars) should be completable');

  // Level 8 (Freefall Chute): step right off top-pad, steer through chute center (395..415) then left into Door #2 (x=322)
  const rt8 = createLevelRuntime(LEVELS[7]);
  for (let i = 0; i < 420 && !rt8.player.cleared; i++) {
    const p = rt8.player;
    let left = false;
    let right = false;
    if (p.y < 80 && p.x < 432) {
      right = true;
    } else if (p.y < 150) {
      if (p.x > 416) left = true;
      else if (p.x < 395) right = true;
    } else if (p.y < 230) {
      if (p.x > 412) left = true;
      else if (p.x < 398) right = true;
    } else {
      // Lower chute & bottom chamber: aim straight for real Door #2 at x=330
      if (p.x > 336) left = true;
      else if (p.x < 322) right = true;
    }
    stepSimulation(rt8, { left, right, jump: false, jumpJustPressed: false }, DT);
  }
  assert.equal(rt8.player.dead, false, `Level 8 died at x=${rt8.player.x.toFixed(1)}, y=${rt8.player.y.toFixed(1)}`);
  assert.equal(rt8.player.cleared, true, 'Level 8 (Freefall Chute) should be completable');

  // Level 9 (Twin Corridor): run right on upper shelf jumping patrol saw, drop right shaft, go left jumping sp-bot-r and center saw pit
  const rt9 = createLevelRuntime(LEVELS[8]);
  for (let i = 0; i < 600 && !rt9.player.cleared; i++) {
    const p = rt9.player;
    const upper = p.y < 200;
    const upSaw = rt9.saws.find((s) => s.id === 's-up-patrol')!;
    const right = upper;
    const left = !upper;
    const distUpSaw = upSaw.x - (p.x + p.w / 2);
    const wantJump =
      p.grounded &&
      ((upper && distUpSaw > 10 && distUpSaw < 85) ||
        (!upper && ((p.x >= 570 && p.x <= 596) || (p.x >= 454 && p.x <= 482))));
    const hold = !upper && p.x < 500 ? p.vy < 140 : p.vy < -280;
    stepSimulation(rt9, { left, right, jump: wantJump || hold, jumpJustPressed: wantJump }, DT);
  }
  assert.equal(rt9.player.dead, false, `Level 9 died at x=${rt9.player.x.toFixed(1)}, y=${rt9.player.y.toFixed(1)}`);
  assert.equal(rt9.player.cleared, true, 'Level 9 (Twin Corridor) should be completable');
});

test('all 300 stages (100 levels x 3 stages) have unique layouts and no two stages repeat', () => {
  const seenGlobal = new Set<string>();

  for (let idx = 0; idx < LEVELS.length; idx++) {
    const levelSigs = new Set<string>();
    for (let s = 0; s < STAGES_PER_LEVEL; s++) {
      const def = buildLevelStage(LEVELS[idx], s);
      const signature = JSON.stringify({
        spawn: def.spawn,
        tiles: def.tiles.map((t) => [t.x, t.y, t.w, t.h, t.kind ?? 'solid']),
        doors: def.doors.map((d) => [d.x, d.y, d.w, d.h, Boolean(d.fake)]),
        saws: def.saws.map((sw) => [sw.x, sw.y, sw.r, Boolean(sw.hidden), sw.patrol ?? null, sw.pulse ?? null]),
        spikes: def.spikes.map((sp) => [sp.x, sp.y, sp.w, sp.h, sp.dir, Boolean(sp.hidden)]),
      });
      assert.equal(
        levelSigs.has(signature),
        false,
        `Level ${idx + 1} Stage ${s + 1} repeated another stage in the same level!`
      );
      levelSigs.add(signature);

      assert.equal(
        seenGlobal.has(signature),
        false,
        `Level ${idx + 1} Stage ${s + 1} duplicated another stage elsewhere in the 300-stage campaign!`
      );
      seenGlobal.add(signature);
    }
  }
  assert.equal(seenGlobal.size, 300);
});

test('Stage 2 and Stage 3 of Levels 1, 2, 3, and 8 are completable with real inputs', () => {
  // Level 1 Stage 2: 3 rising islands + vertical center saw + floor spike
  const l1s2 = createLevelRuntime(buildLevelStage(LEVELS[0], 1));
  for (let i = 0; i < 420 && !l1s2.player.cleared; i++) {
    const p = l1s2.player;
    const wantJump =
      p.grounded &&
      ((p.x >= 195 && p.x <= 216) ||
        (p.x >= 425 && p.x <= 454) ||
        (p.x >= 565 && p.x <= 596));
    stepSimulation(l1s2, { left: false, right: true, jump: wantJump || p.vy < 40, jumpJustPressed: wantJump }, DT);
  }
  assert.equal(l1s2.player.dead, false, `L1 S2 died at x=${l1s2.player.x.toFixed(1)}, y=${l1s2.player.y.toFixed(1)}`);
  assert.equal(l1s2.player.cleared, true, 'L1 S2 should be completable');

  // Level 1 Stage 3: reverse bridge right -> left
  const l1s3 = createLevelRuntime(buildLevelStage(LEVELS[0], 2));
  for (let i = 0; i < 480 && !l1s3.player.cleared; i++) {
    const p = l1s3.player;
    const wantJump =
      p.grounded &&
      ((p.x >= 668 && p.x <= 692) ||
        (p.x >= 566 && p.x <= 594) ||
        (p.x >= 420 && p.x <= 454) ||
        (p.x >= 300 && p.x <= 340) ||
        (p.x >= 164 && p.x <= 194));
    const hold = p.x > 610 || p.x < 210 || (p.x > 342 && p.x < 460) ? p.vy < -180 && p.x <= 610 && p.x >= 210 : p.vy < 40;
    stepSimulation(l1s3, { left: true, right: false, jump: wantJump || hold, jumpJustPressed: wantJump }, DT);
  }
  assert.equal(l1s3.player.dead, false, `L1 S3 died at x=${l1s3.player.x.toFixed(1)}, y=${l1s3.player.y.toFixed(1)}`);
  assert.equal(l1s3.player.cleared, true, 'L1 S3 should be completable');

  // Level 2 Stage 2: reverse cascade from top-right -> left
  const l2s2 = createLevelRuntime(buildLevelStage(LEVELS[1], 1));
  for (let i = 0; i < 480 && !l2s2.player.cleared; i++) {
    const p = l2s2.player;
    const saw = l2s2.saws.find((s) => s.id === 'l2s2-saw')!;
    const sawClear = saw.y > 295;
    const wantJump =
      p.grounded &&
      ((p.x >= 606 && p.x <= 632) ||
        (p.x >= 496 && p.x <= 534) ||
        (p.x >= 332 && p.x <= 358) ||
        (p.x >= 254 && p.x <= 284 && sawClear));
    const waitAtLedge = p.x <= 280 && p.x >= 254 && p.y > 270 && !sawClear;
    const hold = p.x > 288 ? false : p.vy < 20;
    stepSimulation(l2s2, { left: !waitAtLedge, right: false, jump: wantJump || hold, jumpJustPressed: wantJump }, DT);
  }
  assert.equal(l2s2.player.dead, false, `L2 S2 died at x=${l2s2.player.x.toFixed(1)}, y=${l2s2.player.y.toFixed(1)}`);
  assert.equal(l2s2.player.cleared, true, 'L2 S2 should be completable');

  // Level 8 Stage 2: mirrored chute -> Door #5 (x=446)
  const l8s2 = createLevelRuntime(buildLevelStage(LEVELS[7], 1));
  for (let i = 0; i < 480 && !l8s2.player.cleared; i++) {
    const p = l8s2.player;
    const s1 = l8s2.saws[0];
    const s2 = l8s2.saws[1];
    let left = false;
    let right = false;
    if (p.y < 140) {
      if (p.x < 430) right = true;
      else if (p.x > 445) left = true;
    } else if (p.y < 190) {
      if (p.x > 395 && s1.x > 340) right = false;
      else if (p.x > 372) left = true;
    } else if (p.y < 235) {
      if (p.x < 355) right = true;
      else if (s2.x > 475) right = true;
    } else {
      if (p.x < 448) right = true;
      else if (p.x > 462) left = true;
    }
    stepSimulation(l8s2, { left, right, jump: false, jumpJustPressed: false }, DT);
  }
  assert.equal(l8s2.player.dead, false, `L8 S2 died at x=${l8s2.player.x.toFixed(1)}, y=${l8s2.player.y.toFixed(1)}`);
  assert.equal(l8s2.player.cleared, true, 'L8 S2 should be completable');
});

test('Shift sprint input accelerates horizontal movement speed', () => {
  const rtNormal = createLevelRuntime(LEVELS[0]);
  const rtSprint = createLevelRuntime(LEVELS[0]);
  for (let i = 0; i < 12; i++) {
    stepSimulation(rtNormal, IDLE, DT);
    stepSimulation(rtSprint, IDLE, DT);
  }
  const startX = rtNormal.player.x;
  for (let i = 0; i < 20; i++) {
    stepSimulation(rtNormal, { left: false, right: true, jump: false, jumpJustPressed: false, sprint: false }, DT);
    stepSimulation(rtSprint, { left: false, right: true, jump: false, jumpJustPressed: false, sprint: true }, DT);
  }
  const normalDist = rtNormal.player.x - startX;
  const sprintDist = rtSprint.player.x - startX;
  assert.ok(
    sprintDist > normalDist * 1.4,
    `Expected Shift sprint displacement (${sprintDist.toFixed(1)}) > 1.4× normal (${normalDist.toFixed(1)})`
  );
});
