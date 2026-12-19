import type { LevelDef, Palette } from './types';

const PALETTES: Palette[] = [
  {
    bg: '#FFDDC2',
    tile: '#C95439',
    tileDark: '#9B3A24',
    tileAccent: '#E37A5E',
    saw: '#D13B32',
    sawCore: '#FFE0C2',
    spike: '#9B3A24',
    player: '#121212',
    doorFrame: '#6C6C72',
    doorFill: '#B8B8C0',
    uiAccent: '#C95439',
    uiBg: 'rgba(255, 238, 224, 0.94)',
    uiText: '#3A1912',
    buttonStroke: '#D97C2B',
  },
  {
    bg: '#C8CF98',
    tile: '#2E5B69',
    tileDark: '#1F414B',
    tileAccent: '#467B8A',
    saw: '#1F414B',
    sawCore: '#C8CF98',
    spike: '#1F414B',
    player: '#121212',
    doorFrame: '#586066',
    doorFill: '#BCC2C7',
    uiAccent: '#2E5B69',
    uiBg: 'rgba(235, 240, 206, 0.94)',
    uiText: '#1A3138',
    buttonStroke: '#D48A3B',
  },
  {
    bg: '#FFB880',
    tile: '#A2783E',
    tileDark: '#755326',
    tileAccent: '#C59A5B',
    saw: '#755326',
    sawCore: '#FFB880',
    spike: '#755326',
    player: '#111111',
    doorFrame: '#6C6C72',
    doorFill: '#C2C4C9',
    uiAccent: '#A2783E',
    uiBg: 'rgba(255, 232, 208, 0.94)',
    uiText: '#3A260D',
    buttonStroke: '#D9862B',
  },
  {
    bg: '#BAC96B',
    tile: '#2C443B',
    tileDark: '#1E3029',
    tileAccent: '#486B5D',
    saw: '#2C443B',
    sawCore: '#BAC96B',
    spike: '#1E3029',
    player: '#111111',
    doorFrame: '#58605C',
    doorFill: '#BCC2BF',
    uiAccent: '#2C443B',
    uiBg: 'rgba(229, 237, 179, 0.94)',
    uiText: '#1A2B24',
    buttonStroke: '#D9862B',
  },
  {
    bg: '#A7D8F8',
    tile: '#0F8BC2',
    tileDark: '#0A628B',
    tileAccent: '#3BAFE0',
    saw: '#0F8BC2',
    sawCore: '#A7D8F8',
    spike: '#0A628B',
    player: '#111111',
    doorFrame: '#5B6770',
    doorFill: '#C2CDD6',
    uiAccent: '#0F8BC2',
    uiBg: 'rgba(220, 241, 255, 0.94)',
    uiText: '#08364A',
    buttonStroke: '#D9862B',
  },
  {
    bg: '#EED0CC',
    tile: '#4E2D3E',
    tileDark: '#361E2A',
    tileAccent: '#74485E',
    saw: '#B83948',
    sawCore: '#EED0CC',
    spike: '#361E2A',
    player: '#111111',
    doorFrame: '#665E63',
    doorFill: '#CAC2C7',
    uiAccent: '#4E2D3E',
    uiBg: 'rgba(247, 231, 229, 0.94)',
    uiText: '#2E1823',
    buttonStroke: '#D47F3B',
  },
  {
    bg: '#DDD7F0',
    tile: '#39306B',
    tileDark: '#26204B',
    tileAccent: '#584D96',
    saw: '#8F3174',
    sawCore: '#DDD7F0',
    spike: '#26204B',
    player: '#111111',
    doorFrame: '#5C5A6E',
    doorFill: '#C5C3D4',
    uiAccent: '#39306B',
    uiBg: 'rgba(238, 235, 249, 0.94)',
    uiText: '#1E1842',
    buttonStroke: '#D4863B',
  },
  {
    bg: '#FCE3AE',
    tile: '#C94A38',
    tileDark: '#8E2E21',
    tileAccent: '#E26A58',
    saw: '#C94A38',
    sawCore: '#FCE3AE',
    spike: '#C94A38',
    player: '#111111',
    doorFrame: '#6C6C72',
    doorFill: '#BCC0C6',
    uiAccent: '#C94A38',
    uiBg: 'rgba(255, 241, 212, 0.94)',
    uiText: '#47150E',
    buttonStroke: '#E0922C',
  },
];

const ARCHETYPE_NAMES = [
  ['Saw Barrage', 'Blade Storm', 'Razor Tunnel', 'Falling Fury', 'Red Horizon'],
  ['Pillar Panic', 'Crumble Run', 'Thin Edge', 'Falling Steps', 'No Mercy Stairs'],
  ['Lie & Die', 'Door Roulette', 'False Hope', 'Trick Floor', 'Mirror Exit'],
  ['Sky Fall', 'Inverted Dread', 'Ceiling Sprint', 'Wrong Gravity', 'Flip Chaos'],
  ['Giant Pulse', 'Blade Expand', 'Tiny Window', 'Crusher Saw', 'Shrink Trap'],
  ['Devil Trial', 'Final Gambit', 'Mindbreaker', 'Unfair Rush', 'Zero Chance'],
  ['Devil Pit', 'Spike Shaft', 'Low Ceiling', 'Trap Corridor', 'No Escape'],
];

const BRUTAL_QUIPS = [
  '100% unfair.',
  'Try blinking less.',
  'Even bots quit here.',
  'Floor says bye.',
  'Nope.',
  'Trust nothing.',
  'Wait for it...',
  'Calculated.',
  'Still trying?',
];

function seeded(index: number, salt: number): number {
  const x = Math.sin((index + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Generates deterministic, brutally difficult, mathematically beatable troll levels
 * for indices 11..97 (Levels 12–98).
 */
export function buildGeneratedLevel(index: number): LevelDef {
  const diff = Math.min(1, (index - 2) / 95); // 0..1 escalating brutality
  const archetype = index % 7;
  const pal = PALETTES[(index + Math.floor(index / 7)) % PALETTES.length];
  const names = ARCHETYPE_NAMES[archetype];
  const name = `${names[Math.floor(index / 7) % names.length]} ${index + 1}`;

  // Scaling knobs (brutal from Level 3 onward!)
  const sawSpeed = Math.round(310 + diff * 210);
  const chaseSpeed = Math.round(145 + diff * 80);
  const dropDelay = Number(Math.max(0.06, 0.24 - diff * 0.16).toFixed(2));
  const waveGap = Number(Math.max(0.14, 0.28 - diff * 0.11).toFixed(2));

  if (archetype === 0) {
    // Saw Wave Gauntlet — rapid falling saw wave + sneaky floor spikes + ambush return!
    const sawsCount = 6 + (index % 2);
    const startX = 165;
    const spacing = Math.floor(470 / (sawsCount - 1));
    const flipDoor = seeded(index, 1) > 0.45;
    return {
      index,
      name,
      subtitle: 'Outrun the blades.',
      difficultyLabel: 'BRUTAL',
      palette: pal,
      spawn: { x: 52, y: 148 },
      spawnArrow: 'right',
      quips: BRUTAL_QUIPS,
      tiles: [
        { id: 'w-l', x: 0, y: 0, w: 28, h: 450 },
        { id: 'w-r', x: 772, y: 0, w: 28, h: 450 },
        { id: 'ceil', x: 28, y: 0, w: 744, h: 20 },
        { id: 'f-top', x: 28, y: 174, w: 658, h: 28 },
        { id: 'f-bot', x: 28, y: 374, w: 744, h: 76 },
        { id: 'drop-1', x: 320, y: 374, w: 58, h: 76 },
      ],
      saws: [
        ...Array.from({ length: sawsCount }).map((_, i) => ({
          id: `sw-${i}`,
          x: startX + i * spacing,
          y: 44,
          r: 17,
          spinSpeed: (i % 2 === 0 ? 1 : -1) * (8 + diff * 5),
        })),
        { id: 'sw-amb', x: 560, y: 208, r: 17, spinSpeed: 10 + diff * 4 },
        { id: 'sw-amb2', x: 340, y: 208, r: 16, spinSpeed: -10 - diff * 4 },
      ],
      spikes: [
        { id: 'sp-sh', x: 726, y: 356, w: 38, h: 18, dir: 'up', hidden: true },
        { id: 'sp-mid', x: 460, y: 158, w: 32, h: 16, dir: 'up', hidden: true },
      ],
      doors: [
        { id: 'exit', x: flipDoor ? 76 : 120, y: 332, w: 32, h: 42 },
      ],
      triggers: [
        {
          id: 'tr-wave',
          zone: { x: 112, y: 80, w: 48, h: 100 },
          actions: [
            ...Array.from({ length: sawsCount }).map((_, i) => ({
              type: 'moveSaw' as const,
              id: `sw-${i}`,
              toX: startX + i * spacing,
              toY: 160,
              speed: sawSpeed,
              delay: Number((0.12 + i * waveGap).toFixed(2)),
            })),
            { type: 'popSpike', id: 'sp-mid', delay: 0.45 },
          ],
        },
        {
          id: 'tr-sh',
          zone: { x: 686, y: 200, w: 84, h: 180 },
          actions: [{ type: 'popSpike', id: 'sp-sh', delay: 0.04 }],
        },
        {
          id: 'tr-ret',
          zone: { x: 490, y: 260, w: 140, h: 120 },
          requireDir: 'left',
          actions: [
            { type: 'moveSaw', id: 'sw-amb', toX: 560, toY: 360, speed: sawSpeed, delay: 0.0 },
            { type: 'moveSaw', id: 'sw-amb2', toX: 340, toY: 360, speed: sawSpeed, delay: 0.22 },
            { type: 'dropTile', id: 'drop-1', delay: dropDelay },
          ],
        },
      ],
    };
  }

  if (archetype === 1) {
    // Collapsing Pillar Sprint — fast crumbling pillars + sneaky air spike!
    const pillarW = Math.max(40, Math.round(56 - diff * 14));
    const stepCoords = [586, 510, 434, 358, 282, 206, 130];
    return {
      index,
      name,
      subtitle: 'Don’t look back.',
      difficultyLabel: 'BRUTAL',
      palette: pal,
      spawn: { x: 702, y: 342 },
      spawnArrow: 'left',
      quips: BRUTAL_QUIPS,
      tiles: [
        { id: 'w-l', x: 0, y: 0, w: 28, h: 450 },
        { id: 'ped', x: 28, y: 112, w: 92, h: 338 },
        { id: 'w-r', x: 760, y: 0, w: 40, h: 450 },
        { id: 'start', x: 644, y: 368, w: 116, h: 82 },
        ...stepCoords.map((px, i) => ({
          id: `pl-${i}`,
          x: px,
          y: 334 - i * 36,
          w: pillarW,
          h: 116 + i * 36,
        })),
        { id: 'save-l', x: 48, y: 142, w: 72, h: 20, kind: 'hidden' as const },
      ],
      saws:
        seeded(index, 2) > 0.4
          ? [{ id: 'p-saw', x: 380, y: 92, r: 17, patrol: { dx: 120, dy: 0, speed: 2.6 + diff * 1.4 }, spinSpeed: 9 }]
          : [],
      spikes: [
        { id: 'p-sp-air', x: 256, y: 134, w: 36, h: 16, dir: 'up', hidden: true },
        { id: 'p-sp-top', x: 142, y: 102, w: 28, h: 16, dir: 'up', hidden: true },
      ],
      doors: [{ id: 'exit', x: 62, y: 70, w: 32, h: 42 }],
      triggers: [
        ...stepCoords.map((px, i) => ({
          id: `tr-pl-${i}`,
          zone: { x: px - 6, y: 260 - i * 36, w: pillarW + 14, h: 90 },
          actions: [
            { type: 'dropTile' as const, id: `pl-${i}`, delay: Number((dropDelay + (i === 0 ? 0.08 : 0)).toFixed(2)) },
            ...(i === 0 ? [{ type: 'dropTile' as const, id: 'start', delay: 0.14 }] : []),
            ...(i === 3 ? [{ type: 'popSpike' as const, id: 'p-sp-air', delay: 0.08 }] : []),
            ...(i === 6 ? [{ type: 'moveTile' as const, id: 'save-l', toX: 120, toY: 142, speed: 520 }] : []),
          ],
        })),
      ],
    };
  }

  if (archetype === 2) {
    // Phantom Door Labyrinth — fake plank + fake door exploding into spikes + button bridge!
    const swapDoor = seeded(index, 3) > 0.35;
    return {
      index,
      name,
      subtitle: 'Only one door is real.',
      difficultyLabel: 'BRUTAL',
      palette: pal,
      spawn: { x: 52, y: 292 },
      spawnArrow: 'right',
      quips: BRUTAL_QUIPS,
      tiles: [
        { id: 'w-l', x: 0, y: 0, w: 28, h: 450 },
        { id: 'w-r', x: 772, y: 0, w: 28, h: 450 },
        { id: 'i-1', x: 28, y: 318, w: 120, h: 132 },
        { id: 'fk-1', x: 148, y: 318, w: 72, h: 24, kind: 'fake' },
        { id: 'i-2', x: 220, y: 300, w: 250, h: 150 },
        { id: 'drp-2', x: 470, y: 300, w: 74, h: 26 },
        { id: 'i-3', x: 576, y: 282, w: 196, h: 168 },
        { id: 'ret-br', x: 300, y: 210, w: 220, h: 20, kind: 'hidden' },
        { id: 'ret-pad', x: 28, y: 174, w: 180, h: 24, kind: 'hidden' },
      ],
      saws: [
        { id: 'ph-saw', x: 520, y: 186, r: 21, patrol: { dx: 0, dy: 72, speed: 3.1 + diff * 1.6 }, spinSpeed: -9 },
      ],
      spikes: [
        { id: 'fk-sp', x: 344, y: 274, w: 42, h: 26, dir: 'up', hidden: true },
        { id: 'mid-sp', x: 268, y: 282, w: 32, h: 18, dir: 'up', hidden: true },
      ],
      buttons: [{ id: 'ph-btn', x: 236, y: 292, w: 40, h: 8, dir: 'up' }],
      doors: [
        { id: 'fake-exit', x: 348, y: 258, w: 32, h: 42, fake: true },
        { id: 'exit', x: 696, y: 240, w: 32, h: 42 },
      ],
      triggers: [
        {
          id: 'tr-fk',
          zone: { x: 292, y: 210, w: 60, h: 95 },
          actions: [
            { type: 'fakeDoorBreak', id: 'fake-exit', spawnSpikeId: 'fk-sp' },
            { type: 'quip', text: 'Fake!' },
          ],
        },
        {
          id: 'tr-btn',
          onButton: 'ph-btn',
          actions: [
            { type: 'popSpike', id: 'mid-sp', delay: 0.16 },
          ],
        },
        {
          id: 'tr-drp',
          zone: { x: 468, y: 220, w: 72, h: 85 },
          actions: [{ type: 'dropTile', id: 'drp-2', delay: dropDelay }],
        },
        ...(swapDoor
          ? [
              {
                id: 'tr-swap',
                zone: { x: 608, y: 200, w: 80, h: 88 },
                actions: [
                  { type: 'showTile' as const, id: 'ret-br' },
                  { type: 'showTile' as const, id: 'ret-pad' },
                  { type: 'moveDoor' as const, id: 'exit', toX: 66, toY: 132, instant: true },
                  { type: 'quip' as const, text: 'Up top!' },
                ],
              },
            ]
          : []),
      ],
    };
  }

  if (archetype === 3) {
    // Gravity Inversion Corridor — double flip with ceiling & floor spikes!
    const bumpX = 360 + Math.round(seeded(index, 4) * 56);
    return {
      index,
      name,
      subtitle: 'Gravity disagrees.',
      difficultyLabel: 'BRUTAL',
      palette: pal,
      spawn: { x: 58, y: 326 },
      spawnArrow: 'right',
      quips: BRUTAL_QUIPS,
      tiles: [
        { id: 'w-l', x: 0, y: 0, w: 28, h: 450 },
        { id: 'w-r', x: 772, y: 0, w: 28, h: 450 },
        { id: 'ceil', x: 28, y: 0, w: 744, h: 52 },
        { id: 'fl-1', x: 28, y: 352, w: 280, h: 98 },
        { id: 'fl-pit', x: 308, y: 406, w: 256, h: 44 },
        { id: 'fl-2', x: 564, y: 352, w: 208, h: 98 },
        { id: 'c-bump', x: bumpX, y: 52, w: 62, h: 66 },
      ],
      saws: [
        { id: 'gr-saw', x: 526, y: 204, r: 22, patrol: { dx: 0, dy: 76, speed: 3.0 + diff * 1.8 }, spinSpeed: 9 },
      ],
      spikes: [
        { id: 'sp-p', x: 318, y: 384, w: 236, h: 22, dir: 'up' },
        { id: 'sp-c', x: 200, y: 52, w: 46, h: 22, dir: 'down', hidden: true },
        { id: 'sp-c2', x: 468, y: 52, w: 38, h: 22, dir: 'down', hidden: true },
      ],
      doors: [{ id: 'exit', x: 696, y: 310, w: 32, h: 42 }],
      triggers: [
        {
          id: 'tr-f1',
          zone: { x: 226, y: 220, w: 54, h: 136 },
          actions: [
            { type: 'flipGravity', value: -1 },
            { type: 'popSpike', id: 'sp-c', delay: 0.34 },
          ],
        },
        {
          id: 'tr-sc2',
          zone: { x: bumpX + 20, y: 52, w: 60, h: 160 },
          actions: [{ type: 'popSpike', id: 'sp-c2', delay: 0.14 }],
        },
        {
          id: 'tr-f2',
          zone: { x: 576, y: 52, w: 72, h: 260 },
          actions: [{ type: 'flipGravity', value: 1 }],
        },
      ],
    };
  }

  if (archetype === 4) {
    // Shrink-Ray Saw Corridor — twin pulsing giant saws + rising exit!
    return {
      index,
      name,
      subtitle: 'Tiny gaps, huge blades.',
      difficultyLabel: 'BRUTAL',
      palette: pal,
      spawn: { x: 54, y: 318 },
      spawnArrow: 'right',
      quips: BRUTAL_QUIPS,
      tiles: [
        { id: 'w-l', x: 0, y: 0, w: 28, h: 450 },
        { id: 'w-r', x: 772, y: 0, w: 28, h: 450 },
        { id: 'fl-main', x: 28, y: 344, w: 744, h: 106 },
        { id: 'mid-blk', x: 372, y: 294, w: 68, h: 50 },
        { id: 'ex-ldg', x: 632, y: 284, w: 140, h: 60 },
      ],
      saws: [
        { id: 'ps-1', x: 215, y: 260, r: 22, pulse: { minR: 16, maxR: 48, speed: 3.1 + diff * 1.6 }, spinSpeed: 8 },
        { id: 'ps-2', x: 528, y: 290, r: 20, pulse: { minR: 16, maxR: 44, speed: 3.6 + diff * 1.8 }, spinSpeed: -9 },
        { id: 'ch-s', x: 744, y: 120, r: 20, hidden: true, spinSpeed: 11 },
      ],
      spikes: [
        { id: 'sr-sp', x: 288, y: 322, w: 48, h: 22, dir: 'up', hidden: true },
        { id: 'sr-sp2', x: 452, y: 322, w: 38, h: 22, dir: 'up', hidden: true },
      ],
      doors: [{ id: 'exit', x: 696, y: 242, w: 32, h: 42 }],
      triggers: [
        {
          id: 'tr-sp1',
          zone: { x: 225, y: 240, w: 62, h: 105 },
          actions: [{ type: 'popSpike', id: 'sr-sp', delay: 0.08 }],
        },
        {
          id: 'tr-sp2',
          zone: { x: 400, y: 230, w: 50, h: 110 },
          actions: [{ type: 'popSpike', id: 'sr-sp2', delay: 0.09 }],
        },
        {
          id: 'tr-hop',
          zone: { x: 568, y: 190, w: 86, h: 150 },
          actions: [
            { type: 'moveDoor', id: 'exit', toX: 696, toY: 226, speed: 500 },
            { type: 'moveTile', id: 'ex-ldg', toX: 632, toY: 268, speed: 500 },
            { type: 'showSaw', id: 'ch-s' },
            { type: 'moveSaw', id: 'ch-s', toX: 350, toY: 266, speed: sawSpeed * 0.72, delay: 0.1 },
          ],
        },
      ],
    };
  }

  if (archetype === 6) {
    // Video 1 & 2 Hybrid: Low Ceiling Spikes + Pitfall Falling Spikes + Saw Floor + Pop-Up Block!
    const pitOffset = Math.round(seeded(index, 7) * 32);
    const pitX = 286 + pitOffset;
    return {
      index,
      name,
      subtitle: 'Watch the ceiling and every step.',
      difficultyLabel: 'BRUTAL',
      palette: pal,
      spawn: { x: 70, y: 294 },
      spawnArrow: 'right',
      quips: BRUTAL_QUIPS,
      tiles: [
        { id: 'w-l', x: 0, y: 0, w: 40, h: 450 },
        { id: 'w-r', x: 760, y: 0, w: 40, h: 450 },
        { id: 'ceil', x: 40, y: 0, w: 720, h: 176 },
        { id: 'fl-1', x: 40, y: 320, w: pitX - 40, h: 130 },
        { id: 'fl-pit', x: pitX, y: 320, w: 54, h: 130 },
        { id: 'fl-pit-bot', x: pitX, y: 422, w: 54, h: 28 },
        { id: 'fl-mid', x: pitX + 54, y: 320, w: 124, h: 130 },
        { id: 'fl-saw-pit', x: pitX + 178, y: 320, w: 112, h: 130 },
        { id: 'fl-end', x: pitX + 290, y: 320, w: 760 - (pitX + 290), h: 130 },
        { id: 'pop-blk', x: pitX + 178, y: 326, w: 84, h: 36, kind: 'hidden' },
      ],
      saws: [
        { id: 'sp-saw-1', x: pitX + 214, y: 344, r: 21, hidden: true, spinSpeed: 10 + diff * 3 },
        { id: 'sp-saw-2', x: pitX + 266, y: 344, r: 21, hidden: true, spinSpeed: -10 - diff * 3 },
      ],
      spikes: [
        { id: 'c-sp1', x: 160, y: 176, w: 92, h: 22, dir: 'down', hidden: true },
        { id: 'pit-drp', x: pitX + 7, y: 176, w: 40, h: 22, dir: 'down', hidden: true },
        { id: 'end-sp', x: pitX + 300, y: 302, w: 56, h: 18, dir: 'up', hidden: true },
      ],
      doors: [{ id: 'exit', x: 702, y: 278, w: 32, h: 42 }],
      triggers: [
        {
          id: 'tr-v-ceil',
          zone: { x: 130, y: 180, w: 54, h: 145 },
          actions: [
            { type: 'popSpike', id: 'c-sp1', delay: 0.04 },
            { type: 'hideTile', id: 'fl-pit', delay: 0.06 },
            { type: 'popSpike', id: 'pit-drp', delay: 0.1 },
          ],
        },
        {
          id: 'tr-v-crush',
          zone: { x: pitX - 2, y: 328, w: 58, h: 95 },
          actions: [
            { type: 'moveSpike', id: 'pit-drp', toX: pitX + 7, toY: 400, speed: sawSpeed, delay: 0.28 },
          ],
        },
        {
          id: 'tr-v-pop',
          zone: { x: pitX + 86, y: 200, w: 68, h: 125 },
          actions: [
            { type: 'showTile', id: 'pop-blk' },
            { type: 'moveTile', id: 'pop-blk', toX: pitX + 178, toY: 266, speed: 540 },
            { type: 'dropTile', id: 'fl-saw-pit', delay: 0.06 },
            { type: 'showSaw', id: 'sp-saw-1', delay: 0.12 },
            { type: 'showSaw', id: 'sp-saw-2', delay: 0.12 },
          ],
        },
        {
          id: 'tr-v-end',
          zone: { x: pitX + 186, y: 185, w: 72, h: 90 },
          actions: [
            { type: 'dropTile', id: 'pop-blk', delay: 0.26 },
            { type: 'popSpike', id: 'end-sp', delay: 0.05 },
          ],
        },
      ],
    };
  }

  // Archetype 5: Boss Combo Room — collapsing plank + button bridge + fake door + chasing saw + teleport exit!
  return {
    index,
    name,
    subtitle: 'Everything at once.',
    difficultyLabel: 'BRUTAL',
    palette: pal,
    spawn: { x: 52, y: 318 },
    spawnArrow: 'right',
    quips: BRUTAL_QUIPS,
    tiles: [
      { id: 'w-l', x: 0, y: 0, w: 28, h: 450 },
      { id: 'w-r', x: 772, y: 0, w: 28, h: 450 },
      { id: 'b-st', x: 28, y: 344, w: 118, h: 106 },
      { id: 'b-plk', x: 146, y: 344, w: 88, h: 26 },
      { id: 'b-mid', x: 282, y: 316, w: 198, h: 134 },
      { id: 'b-brg', x: 480, y: 278, w: 124, h: 22, kind: 'hidden' },
      { id: 'b-rt', x: 604, y: 278, w: 168, h: 172 },
      { id: 'b-rmid', x: 320, y: 218, w: 216, h: 22, kind: 'hidden' },
      { id: 'b-rend', x: 28, y: 178, w: 204, h: 24, kind: 'hidden' },
    ],
    saws: [
      { id: 'bs-drp', x: 258, y: 46, r: 20, hidden: true, spinSpeed: 10 },
      { id: 'bs-chs', x: 720, y: 262, r: 28, hidden: true, spinSpeed: -10 },
    ],
    spikes: [
      { id: 'bs-fksp', x: 406, y: 290, w: 40, h: 26, dir: 'up', hidden: true },
    ],
    buttons: [{ id: 'bs-btn', x: 318, y: 308, w: 44, h: 8, dir: 'up' }],
    doors: [
      { id: 'fake-exit', x: 410, y: 274, w: 32, h: 42, fake: true },
      { id: 'exit', x: 696, y: 236, w: 32, h: 42 },
    ],
    triggers: [
      {
        id: 'tr-b1',
        zone: { x: 146, y: 265, w: 88, h: 85 },
        actions: [
          { type: 'dropTile', id: 'b-plk', delay: dropDelay },
          { type: 'showSaw', id: 'bs-drp' },
          { type: 'moveSaw', id: 'bs-drp', toX: 258, toY: 324, speed: sawSpeed * 0.85, delay: 0.06 },
        ],
      },
      {
        id: 'tr-bbtn',
        onButton: 'bs-btn',
        actions: [
          { type: 'showTile', id: 'b-brg' },
          { type: 'fakeDoorBreak', id: 'fake-exit', spawnSpikeId: 'bs-fksp' },
        ],
      },
      {
        id: 'tr-btwist',
        zone: { x: 612, y: 196, w: 84, h: 90 },
        actions: [
          { type: 'showTile', id: 'b-rmid' },
          { type: 'showTile', id: 'b-rend' },
          { type: 'moveDoor', id: 'exit', toX: 66, toY: 136, instant: true },
          { type: 'showSaw', id: 'bs-chs' },
          { type: 'chaseSaw', id: 'bs-chs', speed: chaseSpeed, delay: 0.16 },
          { type: 'quip', text: 'Run back!' },
        ],
      },
    ],
  };
}
