import { mirrorLevelX } from './handcraftedStages';
import { getHardnessTier } from './hardnessTiers';
import { WORLD_W, type LevelDef, type Palette } from './types';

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

function seeded(seedBase: number, salt: number): number {
  const x = Math.sin((seedBase + 1) * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

/**
 * Generates deterministic, brutally difficult, mathematically beatable troll levels
 * for indices 11..97 (Levels 12–98), supporting distinct room archetypes & variants per stage.
 */
export function buildGeneratedLevel(
  index: number,
  stageIdx = 0,
  forcedArchetype?: number
): LevelDef {
  const s = Math.max(0, Math.min(2, Math.floor(stageIdx)));
  const diff = Math.min(1, (index - 2) / 95 + s * 0.12); // escalating brutality across levels & stages
  const archetype = forcedArchetype ?? index % 7;
  const seedKey = index * 19 + s * 7 + archetype * 3;
  const pal = PALETTES[(index + Math.floor(index / 7)) % PALETTES.length];
  const baseArchetype = index % 7;
  const names = ARCHETYPE_NAMES[baseArchetype];
  const name = `${names[Math.floor(index / 7) % names.length]} ${index + 1}`;
  const shouldMirror = seeded(seedKey, 11) > 0.52;

  // Scaling knobs (brutal from Level 3 onward, escalating per stage!)
  const sawSpeed = Math.round(310 + diff * 220);
  const chaseSpeed = Math.round(145 + diff * 84);
  const dropDelay = Number(Math.max(0.08, 0.24 - diff * 0.14).toFixed(2));
  const pillarDropDelay = Number(Math.max(0.14, 0.28 - diff * 0.12).toFixed(2));
  const waveGap = Number(Math.max(0.14, 0.28 - diff * 0.11).toFixed(2));

  let def: LevelDef;

  if (archetype === 0) {
    // Saw Wave Gauntlet — rapid falling saw wave + sneaky floor spikes + ambush return!
    const sawsCount = 6 + ((index + s) % 3);
    const startX = 165;
    const spacing = Math.floor(470 / (sawsCount - 1));
    const flipDoor = seeded(seedKey, 1) > 0.45;
    const fTopY = 166 + Math.round(seeded(seedKey, 2) * 16);
    const dropX = 288 + Math.round(seeded(seedKey, 3) * 64);
    const amb2X = 330 + Math.round(seeded(seedKey, 4) * 70);
    def = {
      index,
      name,
      subtitle: 'Outrun the blades.',
      difficultyLabel: 'BRUTAL',
      palette: pal,
      spawn: { x: 52, y: fTopY - 26 },
      spawnArrow: 'right',
      quips: BRUTAL_QUIPS,
      tiles: [
        { id: 'w-l', x: 0, y: 0, w: 28, h: 450 },
        { id: 'w-r', x: 772, y: 0, w: 28, h: 450 },
        { id: 'ceil', x: 28, y: 0, w: 744, h: 20 },
        { id: 'f-top', x: 28, y: fTopY, w: 658, h: 28 },
        { id: 'f-bot', x: 28, y: 374, w: 744, h: 76 },
        { id: 'drop-1', x: dropX, y: 374, w: 58, h: 76 },
      ],
      saws: [
        ...Array.from({ length: sawsCount }).map((_, i) => ({
          id: `sw-${i}`,
          x: startX + i * spacing,
          y: 44,
          r: 17,
          spinSpeed: (i % 2 === 0 ? 1 : -1) * (8 + diff * 5),
        })),
        { id: 'sw-amb', x: 560, y: 214, r: 17, spinSpeed: 10 + diff * 4 },
        { id: 'sw-amb2', x: amb2X, y: 214, r: 16, spinSpeed: -10 - diff * 4 },
        ...(s >= 1
          ? [
              {
                id: 'sw-extra',
                x: 224,
                y: 282,
                r: 15,
                patrol: { dx: 0, dy: 42, speed: 2.5 + s * 0.6 },
                spinSpeed: 11,
              },
            ]
          : []),
      ],
      spikes: [
        { id: 'sp-sh', x: 726, y: 356, w: 38, h: 18, dir: 'up', hidden: true },
        { id: 'sp-mid', x: 452, y: fTopY - 16, w: 32, h: 16, dir: 'up', hidden: true },
      ],
      doors: [{ id: 'exit', x: flipDoor ? 76 : 120, y: 332, w: 32, h: 42 }],
      triggers: [
        {
          id: 'tr-wave',
          zone: { x: 112, y: fTopY - 94, w: 48, h: 100 },
          actions: [
            ...Array.from({ length: sawsCount }).map((_, i) => ({
              type: 'moveSaw' as const,
              id: `sw-${i}`,
              toX: startX + i * spacing,
              toY: fTopY - 14,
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
            { type: 'moveSaw', id: 'sw-amb2', toX: amb2X, toY: 360, speed: sawSpeed, delay: 0.22 },
            { type: 'dropTile', id: 'drop-1', delay: dropDelay },
          ],
        },
      ],
    };
  } else if (archetype === 1) {
    // Collapsing Pillar Sprint — fast crumbling pillars + sneaky air spike!
    const pillarW = Math.max(42, Math.round(56 - diff * 12));
    const stepShift = Math.round(seeded(seedKey, 21) * 10) - 5;
    const stepCoords = [586, 510, 434, 358, 282, 206, 130].map((px, i) => px + (i % 2 === 0 ? stepShift : -stepShift));
    const pSawX = 340 + Math.round(seeded(seedKey, 22) * 80);
    def = {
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
      saws: [
        ...(seeded(seedKey, 2) > 0.35 || s >= 1
          ? [
              {
                id: 'p-saw',
                x: pSawX,
                y: 88,
                r: 17,
                patrol: { dx: 120, dy: 0, speed: 2.6 + diff * 1.4 },
                spinSpeed: 9,
              },
            ]
          : []),
        ...(s === 2
          ? [
              {
                id: 'p-saw-2',
                x: 520,
                y: 128,
                r: 15,
                patrol: { dx: 64, dy: 0, speed: 3.1 },
                spinSpeed: -11,
              },
            ]
          : []),
      ],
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
            {
              type: 'dropTile' as const,
              id: `pl-${i}`,
              delay: Number((pillarDropDelay + (i === 0 ? 0.08 : 0)).toFixed(2)),
            },
            ...(i === 0 ? [{ type: 'dropTile' as const, id: 'start', delay: 0.16 }] : []),
            ...(i === 3 ? [{ type: 'popSpike' as const, id: 'p-sp-air', delay: 0.08 }] : []),
            ...(i === 6
              ? [{ type: 'moveTile' as const, id: 'save-l', toX: 120, toY: 142, speed: 520 }]
              : []),
          ],
        })),
      ],
    };
  } else if (archetype === 2) {
    // Phantom Door Labyrinth — fake plank + fake door exploding into spikes + button bridge!
    const swapDoor = seeded(seedKey, 3) > 0.3 || s >= 1;
    const fkW = 64 + Math.round(seeded(seedKey, 23) * 18);
    const i2X = 148 + fkW;
    const phSawX = 508 + Math.round(seeded(seedKey, 24) * 24);
    const midSpX = i2X + 46 + Math.round(seeded(seedKey, 25) * 18);
    def = {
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
        { id: 'fk-1', x: 148, y: 318, w: fkW, h: 24, kind: 'fake' },
        { id: 'i-2', x: i2X, y: 300, w: 470 - i2X, h: 150 },
        { id: 'drp-2', x: 470, y: 300, w: 74, h: 26 },
        { id: 'i-3', x: 576, y: 282, w: 196, h: 168 },
        { id: 'ret-br', x: 290, y: 218, w: 235, h: 20, kind: 'hidden' },
        { id: 'ret-pad', x: 28, y: 174, w: 185, h: 24, kind: 'hidden' },
      ],
      saws: [
        {
          id: 'ph-saw',
          x: phSawX,
          y: 186,
          r: 20,
          patrol: { dx: 0, dy: 72, speed: 3.1 + diff * 1.5 },
          spinSpeed: -9,
        },
        ...(s === 2
          ? [
              {
                id: 'ph-saw-2',
                x: 245,
                y: 148,
                r: 15,
                patrol: { dx: 0, dy: 44, speed: 2.8 },
                spinSpeed: 10,
              },
            ]
          : []),
      ],
      spikes: [
        { id: 'fk-sp', x: 344, y: 274, w: 42, h: 26, dir: 'up', hidden: true },
        { id: 'mid-sp', x: midSpX, y: 282, w: 32, h: 18, dir: 'up', hidden: true },
      ],
      buttons: [{ id: 'ph-btn', x: i2X + 16, y: 292, w: 40, h: 8, dir: 'up' }],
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
          actions: [{ type: 'popSpike', id: 'mid-sp', delay: 0.16 }],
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
  } else if (archetype === 3) {
    // Gravity Inversion Corridor — double flip with ceiling & floor spikes!
    const bumpX = 345 + Math.round(seeded(seedKey, 4) * 66);
    const bumpH = 54 + Math.round(seeded(seedKey, 5) * 18);
    def = {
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
        { id: 'c-bump', x: bumpX, y: 52, w: 62, h: bumpH },
      ],
      saws: [
        {
          id: 'gr-saw',
          x: 526,
          y: 204,
          r: 21,
          patrol: { dx: 0, dy: 76, speed: 3.0 + diff * 1.8 },
          spinSpeed: 9,
        },
      ],
      spikes: [
        { id: 'sp-p', x: 318, y: 384, w: 236, h: 22, dir: 'up' },
        { id: 'sp-c', x: 200, y: 52, w: 46, h: 22, dir: 'down', hidden: true },
        { id: 'sp-c2', x: bumpX + 94, y: 52, w: 38, h: 22, dir: 'down', hidden: true },
        ...(s >= 1
          ? [{ id: 'sp-end-gr', x: 624, y: 334, w: 30, h: 18, dir: 'up' as const, hidden: true }]
          : []),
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
          zone: { x: bumpX + 16, y: 52, w: 60, h: 160 },
          actions: [{ type: 'popSpike', id: 'sp-c2', delay: 0.14 }],
        },
        {
          id: 'tr-f2',
          zone: { x: 576, y: 52, w: 72, h: 260 },
          actions: [
            { type: 'flipGravity', value: 1 },
            ...(s >= 1 ? [{ type: 'popSpike' as const, id: 'sp-end-gr', delay: 0.14 }] : []),
          ],
        },
      ],
    };
  } else if (archetype === 4) {
    // Shrink-Ray Saw Corridor — twin pulsing giant saws + rising exit!
    const midX = 352 + Math.round(seeded(seedKey, 6) * 44);
    const ps1X = 202 + Math.round(seeded(seedKey, 26) * 24);
    const ps2X = 516 + Math.round(seeded(seedKey, 27) * 24);
    def = {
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
        { id: 'mid-blk', x: midX, y: 294, w: 68, h: 50 },
        { id: 'ex-ldg', x: 632, y: 284, w: 140, h: 60 },
      ],
      saws: [
        {
          id: 'ps-1',
          x: ps1X,
          y: 260,
          r: 22,
          pulse: { minR: 16, maxR: 46 + s * 3, speed: 3.1 + diff * 1.6 },
          spinSpeed: 8,
        },
        {
          id: 'ps-2',
          x: ps2X,
          y: 290,
          r: 20,
          pulse: { minR: 16, maxR: 42 + s * 3, speed: 3.6 + diff * 1.8 },
          spinSpeed: -9,
        },
        { id: 'ch-s', x: 744, y: 120, r: 20, hidden: true, spinSpeed: 11 },
      ],
      spikes: [
        { id: 'sr-sp', x: 286, y: 322, w: 46, h: 22, dir: 'up', hidden: true },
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
  } else if (archetype === 6) {
    // Video 1 & 2 Hybrid: Low Ceiling Spikes + Pitfall Falling Spikes + Saw Floor + Pop-Up Block!
    const pitOffset = Math.round(seeded(seedKey, 7) * 32);
    const pitX = 282 + pitOffset;
    const flY = 314 + Math.round(seeded(seedKey, 31) * 14);
    const ceilH = 166 + Math.round(seeded(seedKey, 32) * 14);
    const cSp1X = 148 + Math.round(seeded(seedKey, 33) * 28);
    def = {
      index,
      name,
      subtitle: 'Watch the ceiling and every step.',
      difficultyLabel: 'BRUTAL',
      palette: pal,
      spawn: { x: 70, y: flY - 26 },
      spawnArrow: 'right',
      quips: BRUTAL_QUIPS,
      tiles: [
        { id: 'w-l', x: 0, y: 0, w: 40, h: 450 },
        { id: 'w-r', x: 760, y: 0, w: 40, h: 450 },
        { id: 'ceil', x: 40, y: 0, w: 720, h: ceilH },
        { id: 'fl-1', x: 40, y: flY, w: pitX - 40, h: 450 - flY },
        { id: 'fl-pit', x: pitX, y: flY, w: 54, h: 450 - flY },
        { id: 'fl-pit-bot', x: pitX, y: 422, w: 54, h: 28 },
        { id: 'fl-mid', x: pitX + 54, y: flY, w: 124, h: 450 - flY },
        { id: 'fl-saw-pit', x: pitX + 178, y: flY, w: 112, h: 450 - flY },
        { id: 'fl-end', x: pitX + 290, y: flY, w: 760 - (pitX + 290), h: 450 - flY },
        { id: 'pop-blk', x: pitX + 178, y: flY + 6, w: 84, h: 36, kind: 'hidden' },
      ],
      saws: [
        { id: 'sp-saw-1', x: pitX + 214, y: flY + 24, r: 21, hidden: true, spinSpeed: 10 + diff * 3 },
        { id: 'sp-saw-2', x: pitX + 266, y: flY + 24, r: 21, hidden: true, spinSpeed: -10 - diff * 3 },
      ],
      spikes: [
        { id: 'c-sp1', x: cSp1X, y: ceilH, w: 92, h: 22, dir: 'down', hidden: true },
        { id: 'pit-drp', x: pitX + 7, y: ceilH, w: 40, h: 22, dir: 'down', hidden: true },
        { id: 'end-sp', x: pitX + 300, y: flY - 18, w: 56 + s * 6, h: 18, dir: 'up', hidden: true },
      ],
      doors: [{ id: 'exit', x: 702, y: flY - 42, w: 32, h: 42 }],
      triggers: [
        {
          id: 'tr-v-ceil',
          zone: { x: 130, y: ceilH + 4, w: 54, h: flY - ceilH },
          actions: [
            { type: 'popSpike', id: 'c-sp1', delay: 0.04 },
            { type: 'hideTile', id: 'fl-pit', delay: 0.06 },
            { type: 'popSpike', id: 'pit-drp', delay: 0.1 },
          ],
        },
        {
          id: 'tr-v-crush',
          zone: { x: pitX - 2, y: flY + 8, w: 58, h: 95 },
          actions: [
            {
              type: 'moveSpike',
              id: 'pit-drp',
              toX: pitX + 7,
              toY: 400,
              speed: sawSpeed,
              delay: 0.28,
            },
          ],
        },
        {
          id: 'tr-v-pop',
          zone: { x: pitX + 86, y: ceilH + 20, w: 68, h: flY - ceilH },
          actions: [
            { type: 'showTile', id: 'pop-blk' },
            { type: 'moveTile', id: 'pop-blk', toX: pitX + 178, toY: flY - 54, speed: 540 },
            { type: 'dropTile', id: 'fl-saw-pit', delay: 0.06 },
            { type: 'showSaw', id: 'sp-saw-1', delay: 0.12 },
            { type: 'showSaw', id: 'sp-saw-2', delay: 0.12 },
          ],
        },
        {
          id: 'tr-v-end',
          zone: { x: pitX + 186, y: ceilH + 10, w: 72, h: 90 },
          actions: [
            { type: 'dropTile', id: 'pop-blk', delay: 0.26 },
            { type: 'popSpike', id: 'end-sp', delay: 0.05 },
          ],
        },
      ],
    };
  } else {
    // Archetype 5: Boss Combo Room — collapsing plank + button bridge + fake door + chasing saw + teleport exit!
    const plkW = Math.max(72, 88 - s * 4 - Math.round(seeded(seedKey, 28) * 8));
    const bsDrpX = 246 + Math.round(seeded(seedKey, 29) * 20);
    const rmidY = 212 + Math.round(seeded(seedKey, 30) * 14);
    def = {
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
        { id: 'b-plk', x: 146, y: 344, w: plkW, h: 26 },
        { id: 'b-mid', x: 282, y: 316, w: 198, h: 134 },
        { id: 'b-brg', x: 480, y: 278, w: 124, h: 22, kind: 'hidden' },
        { id: 'b-rt', x: 604, y: 278, w: 168, h: 172 },
        { id: 'b-rmid', x: 320, y: rmidY, w: 216, h: 22, kind: 'hidden' },
        { id: 'b-rend', x: 28, y: 178, w: 204, h: 24, kind: 'hidden' },
      ],
      saws: [
        { id: 'bs-drp', x: bsDrpX, y: 46, r: 20, hidden: true, spinSpeed: 10 },
        { id: 'bs-chs', x: 720, y: 262, r: 26 + s * 2, hidden: true, spinSpeed: -10 },
      ],
      spikes: [{ id: 'bs-fksp', x: 406, y: 290, w: 40, h: 26, dir: 'up', hidden: true }],
      buttons: [{ id: 'bs-btn', x: 318, y: 308, w: 44, h: 8, dir: 'up' }],
      doors: [
        { id: 'fake-exit', x: 410, y: 274, w: 32, h: 42, fake: true },
        { id: 'exit', x: 696, y: 236, w: 32, h: 42 },
      ],
      triggers: [
        {
          id: 'tr-b1',
          zone: { x: 146, y: 265, w: plkW, h: 85 },
          actions: [
            { type: 'dropTile', id: 'b-plk', delay: dropDelay },
            { type: 'showSaw', id: 'bs-drp' },
            { type: 'moveSaw', id: 'bs-drp', toX: bsDrpX, toY: 324, speed: sawSpeed * 0.85, delay: 0.06 },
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

  const tier = getHardnessTier(index);
  def = applyHardnessTierMechanic(def, index, s, seedKey, tier.hardnessPct, tier.trapSummary);

  return shouldMirror ? mirrorLevelX(def) : def;
}

function applyHardnessTierMechanic(
  def: LevelDef,
  index: number,
  s: number,
  seedKey: number,
  hardnessPct: number,
  trapSummary: string
): LevelDef {
  const lvl = index + 1;
  const sub = `${hardnessPct}% · ${trapSummary}`;
  const out: LevelDef = {
    ...def,
    subtitle: sub,
    spikes: [...def.spikes],
    saws: [...def.saws],
    tiles: [...def.tiles],
    doors: [...def.doors],
    triggers: [...def.triggers],
    buttons: def.buttons ? [...def.buttons] : undefined,
    coins: def.coins ? [...def.coins] : undefined,
    springs: def.springs ? [...def.springs] : undefined,
    portals: def.portals ? [...def.portals] : undefined,
    cannons: def.cannons ? [...def.cannons] : undefined,
  };

  // Safe spawn distance so no hazard kills an idle player during the 3-second idle test
  const sx = out.spawn.x;
  const sy = out.spawn.y;
  const baitX = Math.max(190, Math.min(600, 310 + Math.round(seeded(seedKey, 41) * 180)));
  const baitY = Math.max(110, Math.min(280, sy - 42 - Math.round(seeded(seedKey, 42) * 32)));

  if (lvl >= 14 && lvl <= 17) {
    // 14% · 185% Pure Psychological Torture — rigged golden bait coins!
    const coinId = `coin-t-${index}-${s}`;
    const trapSpId = `sp-bait-${index}-${s}`;
    out.coins = [...(out.coins ?? []), { id: coinId, x: baitX, y: baitY, r: 10 }];
    out.spikes.push({ id: trapSpId, x: Math.max(160, baitX - 18), y: Math.min(340, baitY + 46), w: 36, h: 18, dir: 'up', hidden: true });
    out.triggers.push({
      id: `tr-coin-${index}-${s}`,
      onCoin: coinId,
      actions: [
        { type: 'popSpike', id: trapSpId, delay: 0.04 },
        { type: 'quip', text: 'Golden bait!' },
      ],
    });
  } else if (lvl >= 18 && lvl <= 22) {
    // 18% · 200% Mind-Shattering Chaos — inverted control tripwires
    const zoneX = sx < 400 ? 290 + (s * 24) : 430 - (s * 24);
    out.triggers.push({
      id: `tr-inv-${index}-${s}`,
      zone: { x: zoneX, y: 120, w: 68, h: 250 },
      actions: [
        { type: 'invertControls', value: true, duration: 3.4 + s * 0.6 },
        { type: 'quip', text: 'Left is Right!' },
      ],
    });
  } else if (lvl >= 23 && lvl <= 26) {
    // 23% · 210% Nerve-Shredding Panic — phantom vanishing ledge
    const ledgeId = `phantom-${index}-${s}`;
    out.tiles.push({ id: ledgeId, x: baitX - 36, y: Math.max(150, sy - 10), w: 72, h: 18, kind: 'fake' });
  } else if (lvl >= 27 && lvl <= 31) {
    // 27% · 220% Sky-High Slaughter — booby-trapped launchpad spring
    const springX = sx < 400 ? 235 + Math.round(seeded(seedKey, 43) * 110) : 460 + Math.round(seeded(seedKey, 43) * 60);
    const springId = `spr-${index}-${s}`;
    const cSpId = `sp-sprc-${index}-${s}`;
    out.springs = [...(out.springs ?? []), { id: springId, x: springX, y: Math.min(350, sy + 14), w: 36, h: 12, power: 680 }];
    out.spikes.push({ id: cSpId, x: springX - 8, y: 52, w: 52, h: 20, dir: 'down', hidden: true });
    out.triggers.push({
      id: `tr-spr-${index}-${s}`,
      zone: { x: springX - 70, y: 160, w: 56, h: 220 },
      actions: [
        { type: 'popSpike', id: cSpId, delay: 0.08 },
        { type: 'moveSpring', id: springId, toX: Math.min(680, springX + (s === 0 ? 18 : -22)), toY: Math.min(350, sy + 14), speed: 180 },
      ],
    });
  } else if (lvl >= 32 && lvl <= 35) {
    // 32% · 230% Blind Dimensional Ambush — paired teleporter portal
    const ptX = sx < 400 ? 260 + s * 30 : 480 - s * 30;
    const dstX = sx < 400 ? 520 : 210;
    out.portals = [
      ...(out.portals ?? []),
      { id: `pt-a-${index}-${s}`, x: ptX, y: Math.max(96, sy - 64), w: 34, h: 46, tx: dstX, ty: Math.max(120, sy - 72), color: '#7C3AED' },
      { id: `pt-b-${index}-${s}`, x: dstX, y: Math.max(96, sy - 64), w: 34, h: 46, tx: ptX, ty: Math.max(120, sy - 72), color: '#06B6D4' },
    ];
  } else if (lvl >= 36 && lvl <= 40) {
    // 36% · 240% Body-Horror Deathtrap — shrink / giant mutation tripwire
    const mutX = sx < 400 ? 270 + s * 22 : 440 - s * 22;
    const scale = (index + s) % 2 === 0 ? 0.64 : 1.32;
    out.triggers.push({
      id: `tr-mut-${index}-${s}`,
      zone: { x: mutX, y: 120, w: 66, h: 250 },
      actions: [
        { type: 'setPlayerScale', scale },
        { type: 'quip', text: scale < 1 ? 'Shrunk!' : 'Giant target!' },
      ],
    });
  } else if (lvl >= 41 && lvl <= 44) {
    // 41% · 250% Ultimate Betrayal — mimic fake door
    const fakeX = Math.max(180, Math.min(600, baitX));
    if (!out.doors.some((d) => d.fake)) {
      let fakeY = Math.max(110, sy - 16);
      for (let attempt = 0; attempt < 6; attempt++) {
        const blocker = out.tiles.find(
          (t) =>
            (t.kind ?? 'solid') === 'solid' &&
            fakeX < t.x + t.w &&
            fakeX + 32 > t.x &&
            fakeY < t.y + t.h &&
            fakeY + 42 > t.y
        );
        if (!blocker) break;
        fakeY = Math.max(24, blocker.y - 42);
      }
      const stillBlocked = out.tiles.some(
        (t) =>
          (t.kind ?? 'solid') === 'solid' &&
          fakeX < t.x + t.w &&
          fakeX + 32 > t.x &&
          fakeY < t.y + t.h &&
          fakeY + 42 > t.y
      );
      if (!stillBlocked) {
        out.doors.push({ id: `mimic-${index}-${s}`, x: fakeX, y: fakeY, w: 32, h: 42, fake: true });
      }
    }
  } else if (lvl >= 45 && lvl <= 49) {
    // 45% · 265% Relentless Carnage — high-RPM hunting buzzsaw
    const huntSawId = `saw-hunt-${index}-${s}`;
    out.saws.push({
      id: huntSawId,
      x: sx < 400 ? 640 : 160,
      y: Math.max(110, sy - 30),
      r: 16,
      spinSpeed: 14,
      patrol: { dx: 0, dy: 44, speed: 3.8 + s * 0.5 },
    });
  } else if (lvl >= 50 && lvl <= 54) {
    // 50% · 275% Finger-Breaking Hell — flappy mid-air tap tunnel
    out.flapMode = true;
    out.spikes.push(
      { id: `sp-flp-u-${index}-${s}`, x: 380 + s * 28, y: 52, w: 42, h: 22, dir: 'down' },
      { id: `sp-flp-d-${index}-${s}`, x: 460 - s * 24, y: 398, w: 42, h: 22, dir: 'up' }
    );
  } else if (lvl >= 55 && lvl <= 58) {
    // 55% · 290% Vertigo Nightmare — gravity flip zone
    const gZoneX = sx < 400 ? 310 + s * 20 : 410 - s * 20;
    out.triggers.push({
      id: `tr-vgrav-${index}-${s}`,
      zone: { x: gZoneX, y: 90, w: 58, h: 240 },
      actions: [
        { type: 'flipGravity', value: -1 },
        { type: 'quip', text: 'Ceiling is floor!' },
      ],
    });
  } else if (lvl >= 59 && lvl <= 63) {
    // 59% · 300% Zero-Control Skid — frictionless ice tiles (+ auto-run on Stage 3!)
    out.tiles = out.tiles.map((t) =>
      t.w >= 120 && t.h <= 150 && t.y >= 160 && (t.kind ?? 'solid') === 'solid'
        ? { ...t, kind: 'ice' as const }
        : t
    );
    if (s === 2) {
      out.autoRun = out.spawnArrow === 'left' ? -1 : 1;
    }
  } else if (lvl >= 64 && lvl <= 67) {
    // 64% · 315% Infinite Loop Madness — screen-edge wraparound
    out.screenWrap = true;
  } else if (lvl >= 68 && lvl <= 72) {
    // 68% · 330% Heavy Artillery Crush — bouncing wrecking spheres
    out.saws.push({
      id: `wreck-${index}-${s}`,
      x: Math.max(220, Math.min(580, baitX)),
      y: 112,
      r: 22 + s * 2,
      spinSpeed: -12,
      patrol: { dx: 48, dy: 68, speed: 3.1 + s * 0.4 },
    });
  } else if (lvl >= 73 && lvl <= 76) {
    // 73% · 345% Trap-Rigged Puzzle Torture — booby-trapped switch
    const btnId = `sw-btn-${index}-${s}`;
    const pstId = `pst-sp-${index}-${s}`;
    out.buttons = [...(out.buttons ?? []), { id: btnId, x: Math.max(200, Math.min(580, baitX)), y: Math.min(352, sy + 18), w: 36, h: 8, dir: 'up', color: '#DC2626' }];
    out.spikes.push({ id: pstId, x: Math.max(240, Math.min(620, baitX + 64)), y: 52, w: 38, h: 20, dir: 'down', hidden: true });
    out.triggers.push({
      id: `tr-pzl-${index}-${s}`,
      onButton: btnId,
      actions: [
        { type: 'popSpike', id: pstId, delay: 0.05 },
        { type: 'quip', text: 'Wrong switch!' },
      ],
    });
  } else if (lvl >= 77 && lvl <= 81) {
    // 77% · 360% Explosive Warzone — directional cannons firing live bullets
    const fromRight = sx < 400;
    out.cannons = [
      ...(out.cannons ?? []),
      {
        id: `cn-${index}-${s}`,
        x: fromRight ? 744 : 30,
        y: Math.max(88, Math.min(240, sy - 42)),
        w: 24,
        h: 24,
        dirX: fromRight ? -1 : 1,
        dirY: 0,
        interval: Math.max(1.2, 2.0 - s * 0.25),
        firstDelay: 1.8,
        speed: 240 + s * 30,
        bulletR: 6,
      },
    ];
  } else if (lvl >= 82 && lvl <= 85) {
    // 82% · 380% Sensory Overload — rhythmic beat spikes + scrambled controls
    out.beatInterval = Math.max(0.55, 0.9 - s * 0.12);
    out.spikes.push(
      { id: `beat-a-${index}-${s}`, x: 260 + s * 20, y: 52, w: 42, h: 20, dir: 'down' },
      { id: `beat-b-${index}-${s}`, x: 460 - s * 20, y: 52, w: 42, h: 20, dir: 'down', hidden: true }
    );
  } else if (lvl >= 86 && lvl <= 90) {
    // 86% · 400% Pixel-Perfect Execution — closing horizontal death wall
    const wallId = `close-w-${index}-${s}`;
    out.tiles.push({ id: wallId, x: sx < 400 ? -36 : WORLD_W + 4, y: 40, w: 32, h: 360, color: '#7F1D1D' });
    out.triggers.push({
      id: `tr-close-${index}-${s}`,
      zone: { x: sx < 400 ? 220 : 520, y: 80, w: 60, h: 280 },
      actions: [
        { type: 'moveTile', id: wallId, toX: sx < 400 ? 150 : 620, toY: 40, speed: 55 + s * 15 },
        { type: 'quip', text: 'Walls closing!' },
      ],
    });
  } else if (lvl >= 91 && lvl <= 94) {
    // 91% · 425% Motion-Sickness Slaughter — 180° room rotation!
    out.triggers.push({
      id: `tr-spin-${index}-${s}`,
      zone: { x: 340 + s * 20, y: 90, w: 68, h: 270 },
      actions: [
        { type: 'rotateRoom', deg: 180 },
        { type: 'quip', text: 'Room flipped!' },
      ],
    });
  } else if (lvl >= 95 && lvl <= 98) {
    // 95% · 450% Mirror-Image Murder — lethal shadow doppelgänger clone!
    out.mirrorClone = true;
    out.triggers.push({
      id: `tr-gl-${index}-${s}`,
      zone: { x: 350, y: 90, w: 64, h: 270 },
      actions: [
        { type: 'toggleGlitch', duration: 0.9 },
        { type: 'quip', text: 'Don’t touch your clone!' },
      ],
    });
  }

  return out;
}
