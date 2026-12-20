import assert from 'node:assert/strict';
import test from 'node:test';
import { SoundFX } from './audio';

interface RecordedParam {
  value: number;
  setValueAtTime: Array<{ v: number; t: number }>;
  exponentialRampToValueAtTime: Array<{ v: number; t: number }>;
}

interface RecordedOsc {
  type: OscillatorType;
  frequency: RecordedParam;
  startedAt: number | null;
  stoppedAt: number | null;
  connectedTo: unknown[];
}

interface RecordedBufferSrc {
  buffer: FakeAudioBuffer | null;
  startedAt: number | null;
  stoppedAt: number | null;
  connectedTo: unknown[];
}

interface FakeAudioBuffer {
  length: number;
  sampleRate: number;
  data: Float32Array;
  getChannelData: () => Float32Array;
}

function makeParam(initial = 0): RecordedParam {
  return {
    value: initial,
    setValueAtTime: [],
    exponentialRampToValueAtTime: [],
  };
}

function wrapParam(rec: RecordedParam) {
  return {
    get value() {
      return rec.value;
    },
    set value(v: number) {
      rec.value = v;
    },
    setValueAtTime(v: number, t: number) {
      rec.value = v;
      rec.setValueAtTime.push({ v, t });
    },
    exponentialRampToValueAtTime(v: number, t: number) {
      rec.exponentialRampToValueAtTime.push({ v, t });
    },
  };
}

function createFakeAudioContextClass() {
  const instances: FakeAudioContext[] = [];

  class FakeAudioContext {
    state: AudioContextState = 'suspended';
    currentTime = 0;
    sampleRate = 44100;
    destination = { kind: 'destination' };
    resumedCount = 0;
    closed = false;
    oscillators: RecordedOsc[] = [];
    bufferSources: RecordedBufferSrc[] = [];
    filtersCreated = 0;
    compressorsCreated = 0;
    gains: RecordedParam[] = [];

    constructor() {
      instances.push(this);
    }

    resume(): Promise<void> {
      this.resumedCount += 1;
      this.state = 'running';
      return Promise.resolve();
    }

    close(): Promise<void> {
      this.closed = true;
      this.state = 'closed';
      return Promise.resolve();
    }

    createGain() {
      const rec = makeParam(1);
      this.gains.push(rec);
      return {
        gain: wrapParam(rec),
        connect() {},
      };
    }

    createDynamicsCompressor() {
      this.compressorsCreated += 1;
      return {
        threshold: wrapParam(makeParam(-24)),
        knee: wrapParam(makeParam(30)),
        ratio: wrapParam(makeParam(12)),
        attack: wrapParam(makeParam(0.003)),
        release: wrapParam(makeParam(0.25)),
        connect() {},
      };
    }

    createBiquadFilter() {
      this.filtersCreated += 1;
      return {
        type: 'lowpass' as BiquadFilterType,
        frequency: wrapParam(makeParam(350)),
        Q: wrapParam(makeParam(1)),
        connect() {},
      };
    }

    createOscillator() {
      const rec: RecordedOsc = {
        type: 'sine',
        frequency: makeParam(440),
        startedAt: null,
        stoppedAt: null,
        connectedTo: [],
      };
      this.oscillators.push(rec);
      return {
        get type() {
          return rec.type;
        },
        set type(v: OscillatorType) {
          rec.type = v;
        },
        frequency: wrapParam(rec.frequency),
        connect(target: unknown) {
          rec.connectedTo.push(target);
        },
        start(t = 0) {
          rec.startedAt = t;
        },
        stop(t = 0) {
          rec.stoppedAt = t;
        },
      };
    }

    createBuffer(_channels: number, length: number, sampleRate: number): FakeAudioBuffer {
      const data = new Float32Array(length);
      return {
        length,
        sampleRate,
        data,
        getChannelData: () => data,
      };
    }

    createBufferSource() {
      const rec: RecordedBufferSrc = {
        buffer: null,
        startedAt: null,
        stoppedAt: null,
        connectedTo: [],
      };
      this.bufferSources.push(rec);
      return {
        get buffer() {
          return rec.buffer;
        },
        set buffer(v: FakeAudioBuffer | null) {
          rec.buffer = v;
        },
        connect(target: unknown) {
          rec.connectedTo.push(target);
        },
        start(t = 0) {
          rec.startedAt = t;
        },
        stop(t = 0) {
          rec.stoppedAt = t;
        },
      };
    }
  }

  return { FakeAudioContext, instances };
}

test('SoundFX unlocks AudioContext with compressor bus and silent warm-up buffer', () => {
  const { FakeAudioContext, instances } = createFakeAudioContextClass();
  const sfx = new SoundFX(FakeAudioContext as unknown as new () => AudioContext);

  sfx.unlock();
  assert.equal(instances.length, 1);
  const ctx = instances[0];
  assert.equal(ctx.resumedCount, 1);
  assert.equal(ctx.compressorsCreated, 1);
  assert.equal(ctx.bufferSources.length, 1, 'should schedule 1-sample warm-up buffer');
  assert.equal(ctx.bufferSources[0].startedAt, 0);

  // Calling unlock again should reuse context and not replay warm-up buffer
  sfx.unlock();
  assert.equal(instances.length, 1);
  assert.equal(ctx.bufferSources.length, 1);
});

test('SoundFX synthesizes jump, death, star, and goal SFX and respects mute state', () => {
  const { FakeAudioContext, instances } = createFakeAudioContextClass();
  const sfx = new SoundFX(FakeAudioContext as unknown as new () => AudioContext);
  sfx.unlock();
  const ctx = instances[0];
  ctx.bufferSources.length = 0;

  // Jump: dual-layer square + triangle upward sweep
  sfx.playJump();
  assert.equal(ctx.oscillators.length, 2);
  assert.equal(ctx.oscillators[0].type, 'square');
  assert.equal(ctx.oscillators[1].type, 'triangle');
  for (const osc of ctx.oscillators) {
    assert.ok(osc.startedAt !== null && osc.stoppedAt !== null && osc.stoppedAt > osc.startedAt);
    assert.ok(osc.frequency.exponentialRampToValueAtTime[0].v > osc.frequency.setValueAtTime[0].v);
  }

  // Death: hazard-specific body + sub thump + saw buzz + filtered noise burst
  ctx.oscillators.length = 0;
  ctx.bufferSources.length = 0;
  sfx.playDeath('saw');
  assert.equal(ctx.oscillators.length, 3, 'saw death should include body, thump, and metallic buzz');
  assert.equal(ctx.bufferSources.length, 1, 'saw death should include crunch noise buffer');
  assert.equal(ctx.filtersCreated, 1, 'death noise should run through lowpass filter');

  ctx.oscillators.length = 0;
  ctx.bufferSources.length = 0;
  sfx.playDeath('spike');
  assert.equal(ctx.oscillators.length, 2, 'spike death should include body and thump');
  assert.equal(ctx.bufferSources.length, 1);

  ctx.oscillators.length = 0;
  ctx.bufferSources.length = 0;
  sfx.playDeath('pit');
  assert.equal(ctx.oscillators.length, 2);
  assert.equal(ctx.bufferSources.length, 1);

  // Star: rising 4-note triangle+sine shimmer arpeggio escalating across stars 1..3
  ctx.oscillators.length = 0;
  sfx.playStar(1);
  assert.equal(ctx.oscillators.length, 8);
  const star1Base = ctx.oscillators[0].frequency.setValueAtTime[0].v;

  ctx.oscillators.length = 0;
  sfx.playStar(3);
  assert.equal(ctx.oscillators.length, 8);
  const star3Base = ctx.oscillators[0].frequency.setValueAtTime[0].v;
  assert.ok(star3Base > star1Base, 'Star 3 should chime higher than Star 1');

  // Goal / Clear: harmonized 4-note ascending chime fanfare
  ctx.oscillators.length = 0;
  sfx.playGoal();
  assert.equal(ctx.oscillators.length, 8, 'goal fanfare should layer lead and harmony voices');
  const firstFreq = ctx.oscillators[0].frequency.setValueAtTime[0].v;
  const lastLeadFreq = ctx.oscillators[6].frequency.setValueAtTime[0].v;
  assert.ok(lastLeadFreq > firstFreq, 'goal fanfare should ascend to final chord');

  // Firework burst: boom + crackle noise + 3 sparkle shimmer pings
  ctx.oscillators.length = 0;
  ctx.bufferSources.length = 0;
  sfx.playFireworkBurst(1.1);
  assert.equal(ctx.oscillators.length, 4, 'firework burst should play boom + 3 sparkle pings');
  assert.equal(ctx.bufferSources.length, 1, 'firework burst should play crackle noise buffer');

  // Victory fanfare: supercharged adds harmony layer
  ctx.oscillators.length = 0;
  sfx.playVictory(false);
  const normalCount = ctx.oscillators.length;
  ctx.oscillators.length = 0;
  sfx.playVictory(true);
  assert.ok(ctx.oscillators.length > normalCount, 'supercharged victory should add harmony oscillators');

  // UI click: snappy two-step 8-bit square blip
  ctx.oscillators.length = 0;
  sfx.playUiClick();
  assert.equal(ctx.oscillators.length, 1);
  assert.equal(ctx.oscillators[0].type, 'square');
  assert.equal(ctx.oscillators[0].frequency.setValueAtTime.length, 2);
  assert.ok(
    ctx.oscillators[0].frequency.setValueAtTime[1].v >
      ctx.oscillators[0].frequency.setValueAtTime[0].v,
    'UI click should step upward cleanly'
  );

  // Powerup / skin customization chirp: 3 rising square notes
  ctx.oscillators.length = 0;
  sfx.playPowerup();
  assert.equal(ctx.oscillators.length, 3);
  assert.ok(ctx.oscillators.every((osc) => osc.type === 'square'));
  assert.ok(
    ctx.oscillators[2].frequency.setValueAtTime[0].v >
      ctx.oscillators[0].frequency.setValueAtTime[0].v,
    'Powerup chirp should ascend across 3 notes'
  );

  // Mute suppresses all playback and zeroes master gain
  sfx.setMuted(true);
  assert.equal(sfx.isMuted(), true);
  assert.equal(ctx.gains[0].value, 0);
  ctx.oscillators.length = 0;
  ctx.bufferSources.length = 0;
  sfx.playJump();
  sfx.playDeath('saw');
  sfx.playStar(2);
  sfx.playGoal();
  sfx.playUiClick();
  sfx.playPowerup();
  assert.equal(ctx.oscillators.length, 0);
  assert.equal(ctx.bufferSources.length, 0);

  // Close cleans up context cleanly
  sfx.close();
  assert.equal(ctx.closed, true);
});
