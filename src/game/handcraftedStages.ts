import { PLAYER_W, WORLD_W, type LevelDef, type TriggerAction } from './types';

/**
 * Mirrors an entire level horizontally across WORLD_W (800px), preserving
 * exact physics symmetry while reversing start side, route, and trap directions.
 */
export function mirrorLevelX(def: LevelDef): LevelDef {
  const tileWidthById = new Map(def.tiles.map((t) => [t.id, t.w]));
  const spikeWidthById = new Map(def.spikes.map((s) => [s.id, s.w]));
  const doorWidthById = new Map(def.doors.map((d) => [d.id, d.w]));
  const springWidthById = new Map((def.springs ?? []).map((sp) => [sp.id, sp.w]));

  const mirrorAction = (a: TriggerAction): TriggerAction => {
    if (a.type === 'moveTile') {
      const w = tileWidthById.get(a.id) ?? 0;
      return { ...a, toX: WORLD_W - (a.toX + w) };
    }
    if (a.type === 'moveSpike') {
      const w = spikeWidthById.get(a.id) ?? 0;
      return { ...a, toX: WORLD_W - (a.toX + w) };
    }
    if (a.type === 'moveDoor') {
      const w = doorWidthById.get(a.id) ?? 0;
      return { ...a, toX: WORLD_W - (a.toX + w) };
    }
    if (a.type === 'moveSpring') {
      const w = springWidthById.get(a.id) ?? 0;
      return { ...a, toX: WORLD_W - (a.toX + w) };
    }
    if (a.type === 'moveSaw') {
      return { ...a, toX: WORLD_W - a.toX };
    }
    return { ...a };
  };

  return {
    ...def,
    spawn: { x: WORLD_W - (def.spawn.x + PLAYER_W), y: def.spawn.y },
    spawnArrow:
      def.spawnArrow === 'left' ? 'right' : def.spawnArrow === 'right' ? 'left' : undefined,
    autoRun: def.autoRun === 1 ? -1 : def.autoRun === -1 ? 1 : undefined,
    tiles: def.tiles.map((t) => ({
      ...t,
      x: WORLD_W - (t.x + t.w),
    })),
    saws: def.saws.map((sw) => ({
      ...sw,
      x: WORLD_W - sw.x,
      patrol: sw.patrol ? { ...sw.patrol, dx: -sw.patrol.dx } : undefined,
    })),
    spikes: def.spikes.map((sp) => ({
      ...sp,
      x: WORLD_W - (sp.x + sp.w),
      dir: sp.dir === 'left' ? 'right' : sp.dir === 'right' ? 'left' : sp.dir,
    })),
    buttons: def.buttons
      ? def.buttons.map((b) => ({
          ...b,
          x: WORLD_W - (b.x + b.w),
        }))
      : undefined,
    coins: def.coins
      ? def.coins.map((c) => ({
          ...c,
          x: WORLD_W - c.x,
        }))
      : undefined,
    springs: def.springs
      ? def.springs.map((sp) => ({
          ...sp,
          x: WORLD_W - (sp.x + sp.w),
        }))
      : undefined,
    portals: def.portals
      ? def.portals.map((pt) => ({
          ...pt,
          x: WORLD_W - (pt.x + pt.w),
          tx: WORLD_W - (pt.tx + PLAYER_W),
        }))
      : undefined,
    cannons: def.cannons
      ? def.cannons.map((cn) => ({
          ...cn,
          x: WORLD_W - (cn.x + cn.w),
          dirX: -cn.dirX,
        }))
      : undefined,
    doors: def.doors.map((d) => ({
      ...d,
      x: WORLD_W - (d.x + d.w),
    })),
    triggers: def.triggers.map((tr) => ({
      ...tr,
      zone: tr.zone ? { ...tr.zone, x: WORLD_W - (tr.zone.x + tr.zone.w) } : undefined,
      requireDir:
        tr.requireDir === 'left' ? 'right' : tr.requireDir === 'right' ? 'left' : undefined,
      actions: tr.actions.map(mirrorAction),
    })),
  };
}

/**
 * Returns custom, completely distinct Stage 2 (stageIdx=1) and Stage 3 (stageIdx=2)
 * layouts for all hand-crafted levels (Levels 1–11 and Levels 99–100) so no two
 * stages inside any level share the same terrain or route.
 */
export function buildHandcraftedStageVariant(
  base: LevelDef,
  stageIdx: 1 | 2
): LevelDef | null {
  const s = stageIdx;
  const sub = `${base.subtitle} (Stage ${s + 1}/3)`;

  // ---------------------------------------------------------------------------
  // LEVEL 1 — Warm Up (Stage 2: 3 Stepped Islands + Saw, Stage 3: Reverse Bridge)
  // ---------------------------------------------------------------------------
  if (base.index === 0) {
    if (s === 1) {
      return {
        ...base,
        subtitle: sub,
        spawn: { x: 64, y: 342 },
        spawnArrow: 'right',
        tiles: [
          { id: 'w-left', x: 0, y: 0, w: 32, h: 450 },
          { id: 'w-right', x: 768, y: 0, w: 32, h: 450 },
          { id: 'isl-1', x: 32, y: 368, w: 188, h: 82 },
          { id: 'isl-2', x: 288, y: 322, w: 168, h: 128 },
          { id: 'isl-3', x: 526, y: 278, w: 242, h: 172 },
        ],
        saws: [
          {
            id: 'l1s2-saw',
            x: 490,
            y: 304,
            r: 15,
            patrol: { dx: 0, dy: 34, speed: 2.3 },
            spinSpeed: 8,
          },
        ],
        spikes: [{ id: 'l1s2-sp', x: 604, y: 262, w: 28, h: 16, dir: 'up' }],
        doors: [{ id: 'exit', x: 696, y: 236, w: 32, h: 42 }],
        triggers: [],
      };
    }
    return {
      ...base,
      subtitle: sub,
      spawn: { x: 700, y: 332 },
      spawnArrow: 'left',
      tiles: [
        { id: 'w-left', x: 0, y: 0, w: 32, h: 450 },
        { id: 'w-right', x: 768, y: 0, w: 32, h: 450 },
        { id: 'ceil', x: 250, y: 0, w: 300, h: 158 },
        { id: 'r-start', x: 564, y: 358, w: 204, h: 92 },
        { id: 'mid-br', x: 316, y: 308, w: 176, h: 24 },
        { id: 'l-end', x: 32, y: 256, w: 230, h: 194 },
      ],
      saws: [
        {
          id: 'l1s3-saw',
          x: 404,
          y: 284,
          r: 15,
          patrol: { dx: 48, dy: 0, speed: 2.4 },
          spinSpeed: -9,
        },
      ],
      spikes: [
        { id: 'l1s3-sp1', x: 640, y: 342, w: 28, h: 16, dir: 'up' },
        { id: 'l1s3-sp2', x: 132, y: 240, w: 28, h: 16, dir: 'up' },
      ],
      doors: [{ id: 'exit', x: 64, y: 214, w: 32, h: 42 }],
      triggers: [
        {
          id: 'tr-l1s3-mid',
          zone: { x: 340, y: 240, w: 96, h: 72 },
          actions: [{ type: 'dropTile', id: 'mid-br', delay: 0.62 }],
        },
      ],
    };
  }

  // ---------------------------------------------------------------------------
  // LEVEL 2 — Simple Step (Stage 2: Reverse Cascade, Stage 3: Pop-Lift Corridor)
  // ---------------------------------------------------------------------------
  if (base.index === 1) {
    if (s === 1) {
      return {
        ...base,
        subtitle: sub,
        spawn: { x: 700, y: 158 },
        spawnArrow: 'left',
        tiles: [
          { id: 'w-left', x: 0, y: 0, w: 32, h: 450 },
          { id: 'w-right', x: 768, y: 0, w: 32, h: 450 },
          { id: 'st-r', x: 612, y: 184, w: 156, h: 266 },
          { id: 'st-2', x: 432, y: 246, w: 112, h: 24 },
          { id: 'st-3', x: 256, y: 312, w: 118, h: 138 },
          { id: 'st-l', x: 32, y: 268, w: 156, h: 182 },
        ],
        saws: [
          {
            id: 'l2s2-saw',
            x: 218,
            y: 286,
            r: 16,
            patrol: { dx: 0, dy: 38, speed: 2.5 },
            spinSpeed: 9,
          },
        ],
        spikes: [
          { id: 'l2s2-sp1', x: 472, y: 230, w: 28, h: 16, dir: 'up' },
          { id: 'l2s2-sp2', x: 298, y: 296, w: 28, h: 16, dir: 'up' },
        ],
        doors: [{ id: 'exit', x: 74, y: 226, w: 32, h: 42 }],
        triggers: [
          {
            id: 'tr-l2s2-drop',
            zone: { x: 444, y: 180, w: 80, h: 72 },
            actions: [{ type: 'dropTile', id: 'st-2', delay: 0.34 }],
          },
        ],
      };
    }
    return {
      ...base,
      subtitle: sub,
      spawn: { x: 64, y: 318 },
      spawnArrow: 'right',
      tiles: [
        { id: 'w-left', x: 0, y: 0, w: 32, h: 450 },
        { id: 'w-right', x: 768, y: 0, w: 32, h: 450 },
        { id: 'ceil', x: 210, y: 0, w: 360, h: 176 },
        { id: 'fl-a', x: 32, y: 344, w: 174, h: 106 },
        { id: 'fl-b', x: 258, y: 316, w: 120, h: 134 },
        { id: 'fl-c', x: 432, y: 344, w: 118, h: 106 },
        { id: 'fl-end', x: 610, y: 304, w: 158, h: 146 },
      ],
      saws: [
        {
          id: 'l2s3-saw',
          x: 576,
          y: 230,
          r: 17,
          patrol: { dx: 0, dy: 58, speed: 2.8 },
          spinSpeed: -10,
        },
      ],
      spikes: [
        { id: 'l2s3-sp1', x: 304, y: 300, w: 28, h: 16, dir: 'up' },
        { id: 'l2s3-sp2', x: 356, y: 176, w: 48, h: 18, dir: 'down', hidden: true },
        { id: 'l2s3-sp3', x: 472, y: 328, w: 32, h: 16, dir: 'up' },
      ],
      doors: [{ id: 'exit', x: 696, y: 262, w: 32, h: 42 }],
      triggers: [
        {
          id: 'tr-l2s3-ceil',
          zone: { x: 274, y: 200, w: 72, h: 120 },
          actions: [{ type: 'popSpike', id: 'l2s3-sp2', delay: 0.08 }],
        },
        {
          id: 'tr-l2s3-lift',
          zone: { x: 560, y: 200, w: 60, h: 130 },
          actions: [
            { type: 'moveTile', id: 'fl-end', toX: 610, toY: 264, speed: 340 },
            { type: 'moveDoor', id: 'exit', toX: 696, toY: 222, speed: 340 },
          ],
        },
      ],
    };
  }

  // ---------------------------------------------------------------------------
  // LEVEL 3 — Mini Heart Attack (Stage 2: Twin Towers, Stage 3: Mirrored Chimney)
  // ---------------------------------------------------------------------------
  if (base.index === 2) {
    if (s === 1) {
      return {
        ...base,
        subtitle: sub,
        spawn: { x: 76, y: 350 },
        spawnArrow: 'right',
        tiles: [
          { id: 'w-left', x: 0, y: 0, w: 24, h: 450 },
          { id: 'w-right', x: 776, y: 0, w: 24, h: 450 },
          { id: 'lt-base', x: 44, y: 376, w: 170, h: 74 },
          { id: 'lt-1', x: 148, y: 318, w: 96, h: 22 },
          { id: 'lt-2', x: 76, y: 260, w: 108, h: 22 },
          { id: 'mid-span', x: 256, y: 222, w: 256, h: 22 },
          { id: 'rt-1', x: 570, y: 268, w: 132, h: 22 },
          { id: 'rt-2', x: 632, y: 210, w: 112, h: 22 },
          { id: 'rt-top', x: 564, y: 152, w: 164, h: 24 },
        ],
        saws: [
          {
            id: 's-gap-mid',
            x: 384,
            y: 280,
            r: 20,
            patrol: { dx: 0, dy: 72, speed: 3.1 },
            spinSpeed: 11,
          },
          { id: 's-rush-top', x: 748, y: 134, r: 19, hidden: true, spinSpeed: -11 },
        ],
        spikes: [
          { id: 'sp-mid-span', x: 368, y: 206, w: 32, h: 16, dir: 'up', hidden: true },
          { id: 'sp-rt-top', x: 610, y: 136, w: 28, h: 16, dir: 'up', hidden: true },
        ],
        doors: [{ id: 'exit', x: 684, y: 110, w: 32, h: 42 }],
        triggers: [
          {
            id: 'tr-mha2-span',
            zone: { x: 290, y: 150, w: 72, h: 75 },
            actions: [
              { type: 'popSpike', id: 'sp-mid-span', delay: 0.06 },
              { type: 'dropTile', id: 'mid-span', delay: 0.95 },
            ],
          },
          {
            id: 'tr-mha2-rush',
            zone: { x: 570, y: 160, w: 80, h: 60 },
            actions: [
              { type: 'showSaw', id: 's-rush-top' },
              { type: 'moveSaw', id: 's-rush-top', toX: 460, toY: 134, speed: 440, delay: 0.06 },
              { type: 'popSpike', id: 'sp-rt-top', delay: 0.1 },
              { type: 'quip', text: 'Incoming!' },
            ],
          },
        ],
      };
    }
    return {
      ...base,
      subtitle: sub,
      spawn: { x: 604, y: 376 },
      spawnArrow: 'left',
      tiles: [
        { id: 'w-left', x: 0, y: 0, w: 24, h: 450 },
        { id: 'w-right', x: 776, y: 0, w: 24, h: 450 },
        { id: 't-base', x: 520, y: 402, w: 164, h: 48 },
        { id: 't-1', x: 474, y: 344, w: 112, h: 22 },
        { id: 't-2', x: 586, y: 286, w: 116, h: 22 },
        { id: 't-3', x: 474, y: 228, w: 112, h: 22 },
        { id: 't-4', x: 586, y: 170, w: 116, h: 22 },
        { id: 'top-br', x: 202, y: 122, w: 372, h: 22 },
        { id: 'top-end', x: 60, y: 122, w: 142, h: 24 },
      ],
      saws: [
        { id: 's-chute', x: 586, y: 30, r: 15, spinSpeed: 11 },
        {
          id: 's-br-patrol',
          x: 382,
          y: 88,
          r: 15,
          patrol: { dx: 52, dy: 0, speed: 2.5 },
          spinSpeed: -10,
        },
        { id: 's-chaser', x: 688, y: 102, r: 20, hidden: true, spinSpeed: -12 },
      ],
      spikes: [
        { id: 'sp-t3', x: 500, y: 212, w: 28, h: 16, dir: 'up', hidden: true },
        { id: 'sp-br', x: 274, y: 106, w: 32, h: 16, dir: 'up', hidden: true },
      ],
      doors: [{ id: 'exit', x: 84, y: 80, w: 32, h: 42 }],
      triggers: [
        {
          id: 'tr-mha3-drop',
          zone: { x: 586, y: 240, w: 116, h: 46 },
          actions: [
            { type: 'moveSaw', id: 's-chute', toX: 586, toY: 394, speed: 420, delay: 0.1 },
            { type: 'dropTile', id: 't-1', delay: 0.25 },
          ],
        },
        {
          id: 'tr-mha3-t3',
          zone: { x: 474, y: 180, w: 112, h: 48 },
          actions: [
            { type: 'popSpike', id: 'sp-t3', delay: 0.08 },
            { type: 'dropTile', id: 't-2', delay: 0.35 },
          ],
        },
        {
          id: 'tr-mha3-run',
          zone: { x: 390, y: 70, w: 96, h: 55 },
          actions: [
            { type: 'showSaw', id: 's-chaser' },
            { type: 'chaseSaw', id: 's-chaser', speed: 155, delay: 0.25 },
            { type: 'popSpike', id: 'sp-br', delay: 0.08 },
            { type: 'quip', text: 'Run left!' },
          ],
        },
      ],
    };
  }

  // ---------------------------------------------------------------------------
  // LEVEL 4 — Hidden Door (Stage 2: Mirrored Collapse, Stage 3: Center Vault)
  // ---------------------------------------------------------------------------
  if (base.index === 3) {
    if (s === 1) {
      const mirrored = mirrorLevelX(base);
      return {
        ...mirrored,
        subtitle: sub,
        tiles: mirrored.tiles.map((t) =>
          t.id === 'upper-floor' ? { ...t, w: 300, x: 260 } : { ...t }
        ),
        saws: [
          ...mirrored.saws.map((sw) => ({
            ...sw,
            spinSpeed: (sw.spinSpeed ?? 9) * 1.25,
          })),
          {
            id: 's-mid-pulse',
            x: 380,
            y: 120,
            r: 16,
            pulse: { minR: 12, maxR: 28, speed: 3.4 },
            spinSpeed: 11,
          },
        ],
        spikes: [
          { id: 'sp-bot-ceil', x: 320, y: 230, w: 42, h: 18, dir: 'down', hidden: true },
        ],
        triggers: [
          ...mirrored.triggers,
          {
            id: 'tr-hd2-ceil',
            zone: { x: 290, y: 240, w: 90, h: 100 },
            actions: [{ type: 'popSpike', id: 'sp-bot-ceil', delay: 0.06 }],
          },
        ],
      };
    }
    return {
      ...base,
      subtitle: sub,
      spawn: { x: 96, y: 316 },
      spawnArrow: 'right',
      tiles: [
        { id: 'w-left', x: 0, y: 0, w: 48, h: 450 },
        { id: 'w-right', x: 752, y: 0, w: 48, h: 450 },
        { id: 'ceil', x: 48, y: 0, w: 704, h: 42 },
        { id: 'bot-floor', x: 48, y: 356, w: 704, h: 94 },
        { id: 'mid-l', x: 48, y: 220, w: 210, h: 24 },
        { id: 'mid-vault', x: 296, y: 170, w: 208, h: 24 },
        { id: 'vault-gate-l', x: 296, y: 42, w: 24, h: 128 },
        { id: 'vault-gate-r', x: 480, y: 42, w: 24, h: 128 },
        { id: 'step-r', x: 566, y: 288, w: 112, h: 22 },
        { id: 'step-top-r', x: 540, y: 214, w: 120, h: 22 },
      ],
      saws: [
        {
          id: 's-bot-sweep',
          x: 400,
          y: 332,
          r: 18,
          patrol: { dx: 125, dy: 0, speed: 3.1 },
          spinSpeed: 10,
        },
        { id: 's-vault-chase', x: 700, y: 150, r: 19, hidden: true, spinSpeed: -11 },
      ],
      spikes: [
        { id: 'sp-bot-decoy', x: 256, y: 340, w: 38, h: 16, dir: 'up', hidden: true },
        { id: 'sp-top-step', x: 572, y: 198, w: 30, h: 16, dir: 'up', hidden: true },
      ],
      buttons: [{ id: 'vault-btn', x: 654, y: 348, w: 46, h: 8, dir: 'up' }],
      doors: [{ id: 'exit', x: 384, y: 128, w: 32, h: 42 }],
      triggers: [
        {
          id: 'tr-hd3-decoy',
          zone: { x: 210, y: 260, w: 60, h: 96 },
          actions: [{ type: 'popSpike', id: 'sp-bot-decoy', delay: 0.08 }],
        },
        {
          id: 'tr-hd3-open',
          onButton: 'vault-btn',
          actions: [
            { type: 'hideTile', id: 'vault-gate-r' },
            { type: 'popSpike', id: 'sp-top-step', delay: 0.14 },
            { type: 'showSaw', id: 's-vault-chase' },
            { type: 'chaseSaw', id: 's-vault-chase', speed: 138, delay: 0.3 },
            { type: 'quip', text: 'Vault unlocked!' },
          ],
        },
      ],
    };
  }

  // ---------------------------------------------------------------------------
  // LEVEL 5 — Door Maze (Stage 2: Left Escalator, Stage 3: Inverted Ceiling Maze)
  // ---------------------------------------------------------------------------
  if (base.index === 4) {
    if (s === 1) {
      const mirrored = mirrorLevelX(base);
      return {
        ...mirrored,
        subtitle: sub,
        saws: [
          ...mirrored.saws,
          {
            id: 's-dm2-patrol',
            x: 400,
            y: 268,
            r: 17,
            patrol: { dx: 115, dy: 0, speed: 3.1 },
            spinSpeed: -10,
          },
        ],
        spikes: [
          ...mirrored.spikes,
          { id: 'sp-dm2-mid', x: 364, y: 374, w: 34, h: 16, dir: 'up', hidden: true },
        ],
        triggers: [
          ...mirrored.triggers,
          {
            id: 'tr-dm2-mid',
            zone: { x: 332, y: 310, w: 64, h: 80 },
            actions: [{ type: 'popSpike', id: 'sp-dm2-mid', delay: 0.08 }],
          },
        ],
      };
    }
    return {
      ...base,
      subtitle: sub,
      spawn: { x: 74, y: 362 },
      spawnArrow: 'right',
      tiles: [
        { id: 'w-left', x: 0, y: 0, w: 40, h: 450 },
        { id: 'w-right', x: 760, y: 0, w: 40, h: 450 },
        { id: 'ceil', x: 40, y: 0, w: 720, h: 36 },
        { id: 'fl-main', x: 40, y: 390, w: 720, h: 60 },
        { id: 'col-a', x: 220, y: 36, w: 28, h: 120 },
        { id: 'col-b', x: 420, y: 36, w: 28, h: 132 },
        { id: 'col-c', x: 600, y: 36, w: 28, h: 100 },
        { id: 'fl-block', x: 310, y: 344, w: 64, h: 46 },
      ],
      saws: [
        {
          id: 's-dm3-ceil',
          x: 320,
          y: 80,
          r: 18,
          patrol: { dx: 70, dy: 0, speed: 3.1 },
          spinSpeed: 10,
        },
        {
          id: 's-dm3-mid',
          x: 520,
          y: 224,
          r: 20,
          patrol: { dx: 0, dy: 64, speed: 3.2 },
          spinSpeed: -11,
        },
      ],
      spikes: [
        { id: 'sp-dm3-fk', x: 688, y: 372, w: 38, h: 18, dir: 'up', hidden: true },
        { id: 'sp-dm3-c1', x: 500, y: 36, w: 42, h: 18, dir: 'down', hidden: true },
        { id: 'sp-dm3-c2', x: 152, y: 36, w: 36, h: 18, dir: 'down', hidden: true },
      ],
      doors: [
        { id: 'fake-r', x: 690, y: 348, w: 32, h: 42, fake: true },
        { id: 'exit', x: 84, y: 36, w: 32, h: 42 },
      ],
      triggers: [
        {
          id: 'tr-dm3-flip',
          zone: { x: 642, y: 310, w: 60, h: 80 },
          actions: [
            { type: 'fakeDoorBreak', id: 'fake-r', spawnSpikeId: 'sp-dm3-fk' },
            { type: 'flipGravity', value: -1 },
            { type: 'popSpike', id: 'sp-dm3-c1', delay: 0.25 },
            { type: 'quip', text: 'Ceiling exit!' },
          ],
        },
        {
          id: 'tr-dm3-c2',
          zone: { x: 240, y: 36, w: 65, h: 90 },
          actions: [{ type: 'popSpike', id: 'sp-dm3-c2', delay: 0.1 }],
        },
      ],
    };
  }

  // ---------------------------------------------------------------------------
  // LEVEL 6 — Devil Level (Stage 2: Reverse Island Hops, Stage 3: Pulsing Crusher)
  // ---------------------------------------------------------------------------
  if (base.index === 5) {
    if (s === 1) {
      const mirrored = mirrorLevelX(base);
      return {
        ...mirrored,
        subtitle: sub,
        saws: [
          ...mirrored.saws,
          {
            id: 's-dev2-air',
            x: 400,
            y: 232,
            r: 16,
            patrol: { dx: 80, dy: 0, speed: 3.0 },
            spinSpeed: -11,
          },
        ],
        triggers: mirrored.triggers.map((tr) =>
          tr.id === 'tr-devil-end'
            ? {
                ...tr,
                actions: [
                  { type: 'popSpike', id: 'sp-end-sneak', delay: 0.04 },
                  { type: 'showTile', id: 'end-l-wall' },
                  { type: 'moveTile', id: 'end-l-wall', toX: 156, toY: 196, speed: 480 },
                  { type: 'moveTile', id: 'floor-r-pocket', toX: 64, toY: 282, speed: 360 },
                  { type: 'moveDoor', id: 'exit', toX: 92, toY: 240, speed: 360 },
                ],
              }
            : tr
        ),
      };
    }
    return {
      ...base,
      subtitle: sub,
      spawn: { x: 82, y: 284 },
      spawnArrow: 'right',
      tiles: [
        { id: 'w-left', x: 0, y: 0, w: 56, h: 450 },
        { id: 'w-right', x: 744, y: 0, w: 56, h: 450 },
        { id: 'ceil-a', x: 56, y: 0, w: 240, h: 190 },
        { id: 'ceil-b', x: 296, y: 0, w: 210, h: 144 },
        { id: 'ceil-c', x: 506, y: 0, w: 238, h: 190 },
        { id: 'fl-1', x: 56, y: 310, w: 190, h: 140 },
        { id: 'fl-pit-a', x: 246, y: 310, w: 100, h: 140 },
        { id: 'fl-mid', x: 346, y: 310, w: 112, h: 140 },
        { id: 'fl-pit-b', x: 458, y: 310, w: 100, h: 140 },
        { id: 'fl-end', x: 558, y: 310, w: 186, h: 140 },
        { id: 'exit-gate', x: 650, y: 190, w: 24, h: 120 },
      ],
      saws: [
        {
          id: 's-dev3-pulse',
          x: 402,
          y: 236,
          r: 18,
          pulse: { minR: 14, maxR: 34, speed: 3.6 },
          spinSpeed: 10,
        },
        { id: 's-dev3-a', x: 296, y: 336, r: 22, hidden: true, spinSpeed: 10 },
        { id: 's-dev3-b', x: 508, y: 336, r: 22, hidden: true, spinSpeed: -10 },
        { id: 's-dev3-chs', x: 80, y: 292, r: 19, hidden: true, spinSpeed: 12 },
      ],
      spikes: [
        { id: 'sp-dev3-c1', x: 174, y: 190, w: 72, h: 20, dir: 'down', hidden: true },
        { id: 'sp-dev3-c2', x: 522, y: 190, w: 72, h: 20, dir: 'down', hidden: true },
      ],
      buttons: [{ id: 'dev3-btn', x: 382, y: 302, w: 40, h: 8, dir: 'up' }],
      doors: [{ id: 'exit', x: 694, y: 268, w: 32, h: 42 }],
      triggers: [
        {
          id: 'tr-dev3-1',
          zone: { x: 146, y: 200, w: 56, h: 115 },
          actions: [
            { type: 'popSpike', id: 'sp-dev3-c1', delay: 0.05 },
            { type: 'dropTile', id: 'fl-pit-a', delay: 0.08 },
            { type: 'showSaw', id: 's-dev3-a', delay: 0.1 },
          ],
        },
        {
          id: 'tr-dev3-btn',
          onButton: 'dev3-btn',
          actions: [
            { type: 'hideTile', id: 'exit-gate' },
            { type: 'dropTile', id: 'fl-pit-b', delay: 0.06 },
            { type: 'showSaw', id: 's-dev3-b', delay: 0.08 },
            { type: 'popSpike', id: 'sp-dev3-c2', delay: 0.1 },
            { type: 'showSaw', id: 's-dev3-chs' },
            { type: 'chaseSaw', id: 's-dev3-chs', speed: 152, delay: 0.2 },
            { type: 'quip', text: 'Gate open — sprint!' },
          ],
        },
      ],
    };
  }

  // ---------------------------------------------------------------------------
  // LEVEL 7 — Five Pillars (Stage 2: Wave Pillars, Stage 3: Reversed Ceiling Spikes)
  // ---------------------------------------------------------------------------
  if (base.index === 6) {
    if (s === 1) {
      return {
        ...base,
        subtitle: sub,
        tiles: [
          { id: 'w-left', x: 0, y: 0, w: 40, h: 450 },
          { id: 'w-right', x: 760, y: 0, w: 40, h: 450 },
          { id: 'up-1', x: 48, y: 24, w: 100, h: 210 },
          { id: 'up-2', x: 192, y: 24, w: 100, h: 178 },
          { id: 'up-3', x: 336, y: 24, w: 100, h: 146 },
          { id: 'up-4', x: 480, y: 24, w: 100, h: 178 },
          { id: 'up-5', x: 624, y: 24, w: 100, h: 210 },
          { id: 'lo-1', x: 48, y: 348, w: 108, h: 102 },
          { id: 'lo-2', x: 186, y: 316, w: 112, h: 134 },
          { id: 'lo-3', x: 330, y: 284, w: 112, h: 166 },
          { id: 'lo-4', x: 474, y: 316, w: 112, h: 134 },
          { id: 'lo-5', x: 618, y: 348, w: 116, h: 102 },
          { id: 'pop-1', x: 154, y: 452, w: 32, h: 26, kind: 'hidden' },
          { id: 'pop-2', x: 298, y: 452, w: 30, h: 26, kind: 'hidden' },
          { id: 'pop-3', x: 442, y: 452, w: 30, h: 26, kind: 'hidden' },
          { id: 'pop-4', x: 586, y: 452, w: 30, h: 26, kind: 'hidden' },
        ],
        saws: [
          {
            id: 's-w1',
            x: 242,
            y: 230,
            r: 15,
            patrol: { dx: 0, dy: 34, speed: 2.9 },
            spinSpeed: 10,
          },
          {
            id: 's-w2',
            x: 530,
            y: 230,
            r: 15,
            patrol: { dx: 0, dy: 34, speed: 3.1 },
            spinSpeed: -10,
          },
        ],
        spikes: [
          { id: 'sp-w2', x: 224, y: 302, w: 32, h: 14, dir: 'up', hidden: true },
          { id: 'sp-w3', x: 368, y: 270, w: 32, h: 14, dir: 'up', hidden: true },
          { id: 'sp-w4', x: 512, y: 302, w: 32, h: 14, dir: 'up', hidden: true },
        ],
        triggers: [
          {
            id: 'tr-5p2-wake',
            zone: { x: 120, y: 260, w: 60, h: 90 },
            actions: [
              { type: 'showTile', id: 'pop-1' },
              { type: 'moveTile', id: 'pop-1', toX: 154, toY: 312, speed: 460 },
              { type: 'showTile', id: 'pop-2' },
              { type: 'moveTile', id: 'pop-2', toX: 298, toY: 280, speed: 460 },
              { type: 'showTile', id: 'pop-3' },
              { type: 'moveTile', id: 'pop-3', toX: 442, toY: 280, speed: 460 },
              { type: 'showTile', id: 'pop-4' },
              { type: 'moveTile', id: 'pop-4', toX: 586, toY: 312, speed: 460 },
              { type: 'popSpike', id: 'sp-w2', delay: 0.1 },
              { type: 'popSpike', id: 'sp-w3', delay: 0.18 },
              { type: 'popSpike', id: 'sp-w4', delay: 0.24 },
            ],
          },
        ],
      };
    }
    const mirrored = mirrorLevelX(base);
    return {
      ...mirrored,
      subtitle: sub,
      saws: [
        ...mirrored.saws,
        {
          id: 's-pil3-rush',
          x: 68,
          y: 286,
          r: 17,
          patrol: { dx: 54, dy: 0, speed: 3.3 },
          spinSpeed: 12,
        },
      ],
      spikes: [
        ...mirrored.spikes,
        { id: 'sp-pil-c2', x: 220, y: 250, w: 40, h: 16, dir: 'down', hidden: true },
        { id: 'sp-pil-c4', x: 508, y: 250, w: 40, h: 16, dir: 'down', hidden: true },
      ],
      triggers: [
        ...mirrored.triggers,
        {
          id: 'tr-5p3-c',
          zone: { x: 460, y: 250, w: 80, h: 100 },
          actions: [
            { type: 'popSpike', id: 'sp-pil-c4', delay: 0.06 },
            { type: 'popSpike', id: 'sp-pil-c2', delay: 0.22 },
          ],
        },
      ],
    };
  }

  // ---------------------------------------------------------------------------
  // LEVEL 8 — Freefall Chute (Stage 2: Mirrored Door #5, Stage 3: Funnel + Door #4)
  // ---------------------------------------------------------------------------
  if (base.index === 7) {
    if (s === 1) {
      const mirrored = mirrorLevelX(base);
      return {
        ...mirrored,
        subtitle: sub,
        saws: [
          {
            id: 's-chute-m1',
            x: 340,
            y: 160,
            r: 16,
            patrol: { dx: 48, dy: 0, speed: 3.0 },
            spinSpeed: 10,
          },
          {
            id: 's-chute-m2',
            x: 450,
            y: 315,
            r: 16,
            patrol: { dx: 52, dy: 0, speed: 3.2 },
            spinSpeed: -10,
          },
        ],
      };
    }
    return {
      ...base,
      subtitle: sub,
      spawn: { x: 392, y: 34 },
      spawnArrow: 'left',
      tiles: [
        { id: 'w-left', x: 0, y: 0, w: 40, h: 450 },
        { id: 'w-right', x: 760, y: 0, w: 40, h: 450 },
        { id: 'top-pad', x: 374, y: 60, w: 52, h: 16 },
        { id: 'baffle-l1', x: 40, y: 92, w: 300, h: 40 },
        { id: 'baffle-r1', x: 454, y: 92, w: 306, h: 40 },
        { id: 'baffle-l2', x: 40, y: 172, w: 230, h: 40 },
        { id: 'baffle-r2', x: 390, y: 172, w: 370, h: 40 },
        { id: 'mid-catch', x: 320, y: 248, w: 92, h: 18 },
        { id: 'baffle-l3', x: 40, y: 280, w: 256, h: 40 },
        { id: 'baffle-r3', x: 472, y: 280, w: 288, h: 40 },
        { id: 'bot-l', x: 40, y: 400, w: 228, h: 50 },
        { id: 'bot-fake-1', x: 268, y: 400, w: 44, h: 50 },
        { id: 'bot-fake-2', x: 312, y: 400, w: 44, h: 50 },
        { id: 'bot-fake-3', x: 356, y: 400, w: 44, h: 50 },
        { id: 'bot-real', x: 400, y: 400, w: 54, h: 50 },
        { id: 'bot-fake-5', x: 454, y: 400, w: 44, h: 50 },
        { id: 'bot-r', x: 498, y: 400, w: 262, h: 50 },
      ],
      saws: [
        {
          id: 's-fc3-chase',
          x: 400,
          y: 26,
          r: 17,
          hidden: true,
          spinSpeed: 12,
        },
      ],
      spikes: [
        { id: 'sp-fc3-1', x: 440, y: 96, w: 14, h: 32, dir: 'left' },
        { id: 'sp-fc3-2', x: 270, y: 176, w: 14, h: 32, dir: 'right' },
        { id: 'sp-fc3-3', x: 458, y: 284, w: 14, h: 32, dir: 'left' },
      ],
      doors: [
        { id: 'fake-d1', x: 274, y: 358, w: 32, h: 42, fake: true },
        { id: 'fake-d2', x: 318, y: 358, w: 32, h: 42, fake: true },
        { id: 'fake-d3', x: 362, y: 358, w: 32, h: 42, fake: true },
        { id: 'exit', x: 410, y: 358, w: 32, h: 42 },
        { id: 'fake-d5', x: 460, y: 358, w: 32, h: 42, fake: true },
        { id: 'fake-d6', x: 504, y: 358, w: 32, h: 42, fake: true },
      ],
      triggers: [
        {
          id: 'tr-fc3-sl',
          zone: { x: 310, y: 20, w: 74, h: 54 },
          actions: [{ type: 'dropTile', id: 'top-pad', delay: 0.14 }],
        },
        {
          id: 'tr-fc3-sr',
          zone: { x: 416, y: 20, w: 74, h: 54 },
          actions: [{ type: 'dropTile', id: 'top-pad', delay: 0.14 }],
        },
        {
          id: 'tr-fc3-catch',
          zone: { x: 310, y: 200, w: 112, h: 54 },
          actions: [
            { type: 'dropTile', id: 'mid-catch', delay: 0.14 },
            { type: 'showSaw', id: 's-fc3-chase' },
            { type: 'moveSaw', id: 's-fc3-chase', toX: 400, toY: 320, speed: 220, delay: 0.25 },
          ],
        },
        {
          id: 'tr-fc3-f1',
          zone: { x: 270, y: 350, w: 38, h: 50 },
          actions: [{ type: 'dropTile', id: 'bot-fake-1', delay: 0.03 }],
        },
        {
          id: 'tr-fc3-f2',
          zone: { x: 314, y: 350, w: 38, h: 50 },
          actions: [{ type: 'dropTile', id: 'bot-fake-2', delay: 0.03 }],
        },
        {
          id: 'tr-fc3-f3',
          zone: { x: 358, y: 350, w: 38, h: 50 },
          actions: [{ type: 'dropTile', id: 'bot-fake-3', delay: 0.03 }],
        },
        {
          id: 'tr-fc3-f5',
          zone: { x: 456, y: 350, w: 40, h: 50 },
          actions: [{ type: 'dropTile', id: 'bot-fake-5', delay: 0.03 }],
        },
      ],
    };
  }

  // ---------------------------------------------------------------------------
  // LEVEL 9 — Twin Corridor (Stage 2: Mirrored Twin, Stage 3: Triple Switchback)
  // ---------------------------------------------------------------------------
  if (base.index === 8) {
    if (s === 1) {
      const mirrored = mirrorLevelX(base);
      return {
        ...mirrored,
        subtitle: sub,
        saws: [
          ...mirrored.saws,
          {
            id: 's-tc2-up2',
            x: 240,
            y: 146,
            r: 15,
            patrol: { dx: 70, dy: 0, speed: 3.1 },
            spinSpeed: 10,
          },
        ],
        spikes: [
          ...mirrored.spikes,
          { id: 'sp-tc2-up', x: 486, y: 168, w: 30, h: 16, dir: 'up', hidden: true },
        ],
        triggers: [
          ...mirrored.triggers,
          {
            id: 'tr-tc2-up',
            zone: { x: 420, y: 110, w: 72, h: 75 },
            actions: [{ type: 'popSpike', id: 'sp-tc2-up', delay: 0.08 }],
          },
        ],
      };
    }
    return {
      ...base,
      subtitle: sub,
      spawn: { x: 76, y: 98 },
      spawnArrow: 'right',
      tiles: [
        { id: 'w-left', x: 0, y: 0, w: 44, h: 450 },
        { id: 'w-right', x: 756, y: 0, w: 44, h: 450 },
        { id: 'ceil', x: 44, y: 0, w: 712, h: 24 },
        { id: 'deck-top', x: 44, y: 126, w: 610, h: 24 },
        { id: 'deck-mid', x: 146, y: 262, w: 610, h: 24 },
        { id: 'deck-bot', x: 44, y: 396, w: 712, h: 54 },
        { id: 'bot-gate', x: 540, y: 286, w: 26, h: 110 },
      ],
      saws: [
        {
          id: 's-tc3-top',
          x: 340,
          y: 94,
          r: 16,
          patrol: { dx: 110, dy: 0, speed: 3.1 },
          spinSpeed: 10,
        },
        {
          id: 's-tc3-mid',
          x: 420,
          y: 230,
          r: 17,
          patrol: { dx: 120, dy: 0, speed: 3.4 },
          spinSpeed: -11,
        },
        { id: 's-tc3-chs', x: 70, y: 374, r: 19, hidden: true, spinSpeed: 12 },
      ],
      spikes: [
        { id: 'sp-tc3-m', x: 256, y: 246, w: 32, h: 16, dir: 'up', hidden: true },
        { id: 'sp-tc3-b', x: 340, y: 380, w: 34, h: 16, dir: 'up', hidden: true },
      ],
      buttons: [{ id: 'tc3-btn', x: 176, y: 254, w: 42, h: 8, dir: 'up' }],
      doors: [{ id: 'exit', x: 686, y: 354, w: 32, h: 42 }],
      triggers: [
        {
          id: 'tr-tc3-mid',
          zone: { x: 290, y: 170, w: 72, h: 95 },
          requireDir: 'left',
          actions: [{ type: 'popSpike', id: 'sp-tc3-m', delay: 0.08 }],
        },
        {
          id: 'tr-tc3-open',
          onButton: 'tc3-btn',
          actions: [
            { type: 'hideTile', id: 'bot-gate' },
            { type: 'popSpike', id: 'sp-tc3-b', delay: 0.14 },
            { type: 'showSaw', id: 's-tc3-chs' },
            { type: 'chaseSaw', id: 's-tc3-chs', speed: 158, delay: 0.25 },
            { type: 'quip', text: 'Gate open!' },
          ],
        },
      ],
    };
  }

  // ---------------------------------------------------------------------------
  // LEVEL 10 — What A Game (Stage 2: Mirrored Reversal, Stage 3: Triple Pit Chase)
  // ---------------------------------------------------------------------------
  if (base.index === 9) {
    if (s === 1) {
      const mirrored = mirrorLevelX(base);
      return {
        ...mirrored,
        subtitle: sub,
        saws: [
          {
            id: 's-wag2',
            x: 400,
            y: 236,
            r: 17,
            patrol: { dx: 0, dy: 44, speed: 3.0 },
            spinSpeed: 10,
          },
        ],
      };
    }
    return {
      ...base,
      subtitle: sub,
      saws: [
        {
          id: 's-wag3-trail',
          x: 52,
          y: 306,
          r: 18,
          hidden: true,
          spinSpeed: 12,
        },
      ],
      spikes: [
        ...base.spikes.map((sp) => ({ ...sp })),
        { id: 'sp-wag3-c', x: 180, y: 100, w: 46, h: 20, dir: 'down', hidden: true },
      ],
      triggers: [
        ...base.triggers.map((tr) => ({ ...tr, actions: [...tr.actions] })),
        {
          id: 'tr-wag3-c',
          zone: { x: 145, y: 200, w: 60, h: 130 },
          actions: [{ type: 'popSpike', id: 'sp-wag3-c', delay: 0.06 }],
        },
        {
          id: 'tr-wag3-chase',
          zone: { x: 486, y: 190, w: 72, h: 110 },
          actions: [
            { type: 'showSaw', id: 's-wag3-trail' },
            { type: 'chaseSaw', id: 's-wag3-trail', speed: 162, delay: 0.16 },
          ],
        },
      ],
    };
  }

  // ---------------------------------------------------------------------------
  // LEVEL 11 — noooooo (Stage 2: Mirrored Twin Pillars, Stage 3: Roaming Saw & Loft Exit)
  // ---------------------------------------------------------------------------
  if (base.index === 10) {
    if (s === 1) {
      const mirrored = mirrorLevelX(base);
      return {
        ...mirrored,
        subtitle: sub,
        saws: [
          ...mirrored.saws,
          {
            id: 's-no2-mid',
            x: 396,
            y: 254,
            r: 16,
            patrol: { dx: 0, dy: 42, speed: 3.1 },
            spinSpeed: -10,
          },
        ],
      };
    }
    return {
      ...base,
      subtitle: sub,
      tiles: [
        ...base.tiles.map((t) => ({ ...t })),
        { id: 'loft-br', x: 430, y: 222, w: 128, h: 22, kind: 'hidden' },
      ],
      saws: [
        ...base.saws.map((sw) => ({ ...sw })),
        { id: 's-no3-rush', x: 744, y: 294, r: 17, hidden: true, spinSpeed: -12 },
      ],
      doors: [
        { id: 'fake-no3', x: 734, y: 302, w: 32, h: 42, fake: true },
        { id: 'exit', x: 478, y: 180, w: 32, h: 42 },
      ],
      triggers: [
        ...base.triggers.filter((tr) => tr.id !== 'tr-no-end-troll'),
        {
          id: 'tr-no3-twist',
          zone: { x: 642, y: 240, w: 72, h: 115 },
          actions: [
            { type: 'fakeDoorBreak', id: 'fake-no3' },
            { type: 'dropTile', id: 'end-plank', delay: 0.08 },
            { type: 'showTile', id: 'loft-br' },
            { type: 'showSaw', id: 's-no3-rush' },
            { type: 'moveSaw', id: 's-no3-rush', toX: 220, toY: 294, speed: 290, delay: 0.14 },
            { type: 'quip', text: 'Look up!' },
          ],
        },
      ],
    };
  }

  // ---------------------------------------------------------------------------
  // LEVEL 99 — The Message (Stage 2: Arched Gallery, Stage 3: Reverse Steps)
  // ---------------------------------------------------------------------------
  if (base.index === 98) {
    const message = base.message
      ? {
          title: `LEVEL 99 · ${s === 1 ? 'PART 2/3' : 'PART 3/3'}`,
          body:
            s === 1
              ? 'Halfway through the hall of legends. Grab star 2!'
              : 'Final star of Level 99. Level 100 awaits ahead!',
        }
      : undefined;
    if (s === 1) {
      return {
        ...base,
        subtitle: sub,
        message,
        tiles: [
          { id: 'w-left', x: 0, y: 0, w: 32, h: 450 },
          { id: 'w-right', x: 768, y: 0, w: 32, h: 450 },
          { id: 'hall-1', x: 32, y: 344, w: 196, h: 106 },
          { id: 'hall-2', x: 228, y: 304, w: 132, h: 146 },
          { id: 'hall-3', x: 360, y: 266, w: 120, h: 184 },
          { id: 'hall-4', x: 480, y: 304, w: 288, h: 146 },
        ],
        doors: [{ id: 'exit', x: 684, y: 262, w: 32, h: 42 }],
      };
    }
    return {
      ...base,
      subtitle: sub,
      message,
      spawn: { x: 696, y: 318 },
      spawnArrow: 'left',
      tiles: [
        { id: 'w-left', x: 0, y: 0, w: 32, h: 450 },
        { id: 'w-right', x: 768, y: 0, w: 32, h: 450 },
        { id: 'st-r', x: 560, y: 344, w: 208, h: 106 },
        { id: 'st-m', x: 360, y: 292, w: 150, h: 158 },
        { id: 'st-l', x: 32, y: 242, w: 278, h: 208 },
      ],
      doors: [{ id: 'exit', x: 84, y: 200, w: 32, h: 42 }],
    };
  }

  // ---------------------------------------------------------------------------
  // LEVEL 100 — The Summit (Stage 2: Split Bridge Peak, Stage 3: Reverse Summit)
  // ---------------------------------------------------------------------------
  if (base.index === 99) {
    const message = base.message
      ? {
          title: `LEVEL 100 · ${s === 1 ? 'PART 2/3' : 'PART 3/3'}`,
          body:
            s === 1
              ? 'One more climb toward the summit crown. Star 2 ahead!'
              : 'Final step to Hilltop Champion status. Step through the door!',
        }
      : undefined;
    if (s === 1) {
      return {
        ...base,
        subtitle: sub,
        message,
        tiles: [
          { id: 'w-left', x: 0, y: 0, w: 32, h: 450 },
          { id: 'w-right', x: 768, y: 0, w: 32, h: 450 },
          { id: 's-base', x: 32, y: 350, w: 164, h: 100 },
          { id: 's-step1', x: 236, y: 306, w: 112, h: 24 },
          { id: 's-step2', x: 392, y: 262, w: 120, h: 24 },
          { id: 's-peak', x: 560, y: 214, w: 208, h: 236 },
        ],
        doors: [{ id: 'exit', x: 686, y: 172, w: 32, h: 42 }],
      };
    }
    return {
      ...base,
      subtitle: sub,
      message,
      spawn: { x: 704, y: 324 },
      spawnArrow: 'left',
      tiles: [
        { id: 'w-left', x: 0, y: 0, w: 32, h: 450 },
        { id: 'w-right', x: 768, y: 0, w: 32, h: 450 },
        { id: 's-base', x: 616, y: 350, w: 152, h: 100 },
        { id: 's-1', x: 484, y: 308, w: 132, h: 142 },
        { id: 's-2', x: 352, y: 266, w: 132, h: 184 },
        { id: 's-3', x: 220, y: 224, w: 132, h: 226 },
        { id: 's-peak', x: 32, y: 182, w: 188, h: 268 },
      ],
      doors: [{ id: 'exit', x: 84, y: 140, w: 32, h: 42 }],
    };
  }

  return null;
}
