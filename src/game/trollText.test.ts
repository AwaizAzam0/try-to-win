import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from './levels';
import { createLevelRuntime, stepSimulation } from './physics';
import {
  getFloatingTextStyle,
  pickTrollQuip,
  SAW_QUIPS,
  spawnFloatingText,
  SPIKE_QUIPS,
  PIT_QUIPS,
  updateFloatingTexts,
  type FloatingText,
} from './trollText';
import type { InputState } from './types';

const IDLE: InputState = { left: false, right: false, jump: false, jumpJustPressed: false };
const DT = 1 / 60;

test('pickTrollQuip returns cause-specific quips and varies across attempts', () => {
  const s0 = pickTrollQuip('saw', 0);
  const s1 = pickTrollQuip('saw', 1);
  assert.ok(SAW_QUIPS.includes(s0));
  assert.ok(SAW_QUIPS.includes(s1));
  assert.notEqual(s0, s1);

  assert.ok(SPIKE_QUIPS.includes(pickTrollQuip('spike', 0)));
  assert.ok(PIT_QUIPS.includes(pickTrollQuip('pit', 0)));

  const custom = pickTrollQuip('saw', 1, ['CUSTOM ROAST']);
  assert.equal(custom, 'CUSTOM ROAST');
});

test('spawnFloatingText clamps inside visible arena and caps simultaneous items', () => {
  const list: FloatingText[] = [];
  const edge = spawnFloatingText(list, 'SLICED!', -50, 10, 'saw', 1.6);
  assert.ok(edge.x >= 96 && edge.x <= 704);
  assert.ok(edge.y >= 76 && edge.y <= 402);

  for (let i = 0; i < 6; i++) {
    spawnFloatingText(list, `Q${i}`, 400, 220, 'spike', 1.5);
  }
  assert.equal(list.length, 4);
  assert.equal(list[0].text, 'Q2');
});

test('updateFloatingTexts drifts upward, eases pop-in/fade-out, and removes expired text', () => {
  const list: FloatingText[] = [];
  const item = spawnFloatingText(list, 'GOTCHA!', 400, 240, 'spike', 1.0);
  const startY = item.y;

  const born = getFloatingTextStyle(item);
  assert.ok(born.scale < 1);
  assert.equal(born.alpha, 1);

  updateFloatingTexts(list, 0.3);
  assert.ok(item.y < startY, 'Expected floating text to rise upward');
  const mid = getFloatingTextStyle(item);
  assert.equal(mid.scale, 1);
  assert.equal(mid.alpha, 1);

  updateFloatingTexts(list, 0.5);
  const fading = getFloatingTextStyle(item);
  assert.ok(fading.alpha > 0 && fading.alpha < 1);

  updateFloatingTexts(list, 0.4);
  assert.equal(list.length, 0);
});

test('stepSimulation reports exact death cause for saw, spike, and pit hazards', () => {
  // Saw death on Level 3
  const rtSaw = createLevelRuntime(LEVELS[2]);
  const saw = rtSaw.saws[0];
  rtSaw.player.invulnTimer = 0;
  rtSaw.player.x = saw.x - rtSaw.player.w / 2;
  rtSaw.player.y = saw.y - rtSaw.player.h / 2;
  stepSimulation(rtSaw, IDLE, DT);
  const sawEv = rtSaw.pendingEvents.find((e) => e.type === 'death');
  assert.equal(sawEv?.cause, 'saw');

  // Spike death on Level 11
  const rtSpike = createLevelRuntime(LEVELS[10]);
  const sp = rtSpike.spikes[0];
  sp.active = true;
  sp.popProgress = 1;
  rtSpike.player.invulnTimer = 0;
  rtSpike.player.x = sp.x + 2;
  rtSpike.player.y = sp.y + 2;
  stepSimulation(rtSpike, IDLE, DT);
  const spikeEv = rtSpike.pendingEvents.find((e) => e.type === 'death');
  assert.equal(spikeEv?.cause, 'spike');

  // Pit death on Level 1
  const rtPit = createLevelRuntime(LEVELS[0]);
  rtPit.player.y = 540;
  stepSimulation(rtPit, IDLE, DT);
  const pitEv = rtPit.pendingEvents.find((e) => e.type === 'death');
  assert.equal(pitEv?.cause, 'pit');
});
