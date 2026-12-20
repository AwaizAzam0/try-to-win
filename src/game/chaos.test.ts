import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyFalseConsistency,
  createChaosState,
  mixEntropy,
  mutateChaosRules,
  nextScrambleDelay,
  pickBoundaryChaos,
  pickSymbolLevelLabel,
  sanitizeGameMode,
  tickLyingHealth,
} from './chaos';

test('sanitizeGameMode normalizes valid modes and defaults unknown values to normal', () => {
  assert.equal(sanitizeGameMode('normal'), 'normal');
  assert.equal(sanitizeGameMode('legend'), 'legend');
  assert.equal(sanitizeGameMode('chaos'), 'chaos');
  assert.equal(sanitizeGameMode('invalid'), 'normal');
  assert.equal(sanitizeGameMode(null), 'normal');
});

test('applyFalseConsistency acts normal twice then inverts on the 3rd attempt', () => {
  const st = createChaosState();
  assert.equal(applyFalseConsistency(st), true);
  assert.equal(applyFalseConsistency(st), true);
  assert.equal(applyFalseConsistency(st), false);
  // Cycle resets cleanly
  assert.equal(applyFalseConsistency(st), true);
  assert.equal(applyFalseConsistency(st), true);
  assert.equal(applyFalseConsistency(st), false);
});

test('nextScrambleDelay stays strictly within 3..6 seconds and mutateChaosRules updates state', () => {
  assert.equal(nextScrambleDelay(0), 3);
  assert.ok(nextScrambleDelay(0.5) >= 4.4 && nextScrambleDelay(0.5) <= 4.6);
  assert.ok(nextScrambleDelay(0.9999) < 6 && nextScrambleDelay(0.9999) > 5.9);

  const st = createChaosState();
  const e1 = mixEntropy(1001, 7, 120, 340);
  const e2 = mixEntropy(1002, 7, 120, 340);
  assert.ok(e1 >= 0 && e1 < 1);
  assert.notEqual(e1, e2, '1ms clock shift must produce distinct anti-AI entropy');

  mutateChaosRules(st, 8, e1);
  assert.ok(st.nextScrambleTimer >= 3 && st.nextScrambleTimer <= 6);
  const sym = pickSymbolLevelLabel(e1);
  assert.ok(sym.includes('·') && sym.includes('/'));
});

test('tickLyingHealth fills upward and triggers kill at 100%, then resets', () => {
  const st = createChaosState();
  assert.equal(st.lyingHealthPct, 0);
  const res1 = tickLyingHealth(st, true, 1);
  assert.equal(res1.killed, false);
  assert.ok(st.lyingHealthPct > 0);
  const res2 = tickLyingHealth(st, true, 10);
  assert.equal(res2.killed, true);
  assert.equal(st.lyingHealthPct, 0);
});

test('pickBoundaryChaos covers all three spatial betrayal effects', () => {
  assert.equal(pickBoundaryChaos(0.05), 'hud_corner');
  assert.equal(pickBoundaryChaos(0.5), 'shrink_tiny');
  assert.equal(pickBoundaryChaos(0.95), 'flip_room');
});
