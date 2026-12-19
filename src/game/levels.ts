import { buildGeneratedLevel } from './levelGenerator';
import type { LevelDef } from './types';

export const LEVELS: LevelDef[] = [
  // ---------------------------------------------------------------------------
  // LEVEL 1 — Very Easy Warmup (Peach / Terracotta)
  // ---------------------------------------------------------------------------
  {
    index: 0,
    name: 'Warm Up',
    subtitle: 'Just run right and hop the gap.',
    difficultyLabel: 'EASY',
    palette: {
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
      uiBg: 'rgba(255, 238, 224, 0.96)',
      uiText: '#3A1912',
      buttonStroke: '#D97C2B',
    },
    spawn: { x: 68, y: 318 },
    spawnArrow: 'right',
    quips: ['Easy one!', 'Press Space to jump.', 'Right through the door!'],
    tiles: [
      { id: 'w-left', x: 0, y: 0, w: 32, h: 450 },
      { id: 'w-right', x: 768, y: 0, w: 32, h: 450 },
      { id: 'floor-a', x: 32, y: 344, w: 320, h: 106 },
      { id: 'floor-b', x: 408, y: 344, w: 360, h: 106 },
    ],
    saws: [],
    spikes: [],
    doors: [
      { id: 'exit', x: 688, y: 302, w: 32, h: 42 },
    ],
    triggers: [],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 2 — Very Easy Step & Hop (Sage / Slate-Teal)
  // ---------------------------------------------------------------------------
  {
    index: 1,
    name: 'Simple Step',
    subtitle: 'One gentle hop. Enjoy it while it lasts.',
    difficultyLabel: 'EASY',
    palette: {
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
      uiBg: 'rgba(235, 240, 206, 0.96)',
      uiText: '#1A3138',
      buttonStroke: '#D48A3B',
    },
    spawn: { x: 68, y: 318 },
    spawnArrow: 'right',
    quips: ['Warmup done soon...', 'Hop the spike!', 'Next level hurts.'],
    tiles: [
      { id: 'w-left', x: 0, y: 0, w: 32, h: 450 },
      { id: 'w-right', x: 768, y: 0, w: 32, h: 450 },
      { id: 'floor-1', x: 32, y: 344, w: 280, h: 106 },
      { id: 'step-mid', x: 312, y: 310, w: 180, h: 140 },
      { id: 'floor-2', x: 492, y: 286, w: 276, h: 164 },
    ],
    saws: [],
    spikes: [
      { id: 'sp-easy', x: 388, y: 292, w: 28, h: 18, dir: 'up' },
    ],
    doors: [
      { id: 'exit', x: 686, y: 244, w: 32, h: 42 },
    ],
    triggers: [],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 3 — Brutal Saw Wave (100% Difficulty Begins Here!)
  // ---------------------------------------------------------------------------
  {
    index: 2,
    name: 'Saw Wave',
    subtitle: '100% difficulty starts now. Trust nothing.',
    difficultyLabel: 'BRUTAL',
    palette: {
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
      uiBg: 'rgba(255, 238, 224, 0.92)',
      uiText: '#3A1912',
      buttonStroke: '#D97C2B',
    },
    spawn: { x: 56, y: 148 },
    spawnArrow: 'right',
    quips: ['Keep moving.', 'Mind the ceiling.', 'Classic.', 'Look down next time.'],
    tiles: [
      // Outer left wall
      { id: 'w-left', x: 0, y: 0, w: 32, h: 450 },
      // Outer right wall
      { id: 'w-right', x: 768, y: 0, w: 32, h: 450 },
      // Upper corridor floor (gap at right shaft x=686..768)
      { id: 'floor-top', x: 32, y: 174, w: 654, h: 32 },
      // Bottom floor
      { id: 'floor-bot', x: 32, y: 374, w: 736, h: 76 },
      // Ceiling trim
      { id: 'ceil', x: 32, y: 0, w: 736, h: 18 },
      // Sneaky little right-side riser block
      { id: 'drop-blocker', x: 644, y: 206, w: 42, h: 64, kind: 'hidden' },
    ],
    saws: [
      // Upper wave saws (hover neatly along top ceiling, drop sequentially!)
      { id: 's-top-1', x: 165, y: 42, r: 17, spinSpeed: 7 },
      { id: 's-top-2', x: 245, y: 42, r: 17, spinSpeed: -7 },
      { id: 's-top-3', x: 325, y: 42, r: 17, spinSpeed: 7 },
      { id: 's-top-4', x: 405, y: 42, r: 17, spinSpeed: -7 },
      { id: 's-top-5', x: 485, y: 42, r: 17, spinSpeed: 7 },
      { id: 's-top-6', x: 565, y: 42, r: 17, spinSpeed: -7 },
      { id: 's-top-7', x: 645, y: 42, r: 17, spinSpeed: 7 },
      // Lower corridor decorative row embedded under upper floor — two drop down!
      { id: 's-bot-1', x: 520, y: 212, r: 16, spinSpeed: 8 },
      { id: 's-bot-2', x: 390, y: 212, r: 16, spinSpeed: -8 },
      { id: 's-bot-3', x: 270, y: 212, r: 16, spinSpeed: 8 },
      { id: 's-bot-4', x: 180, y: 212, r: 16, spinSpeed: -8 },
      // Sneaky saw that pops from far right corner toward lower floor
      { id: 's-ambush', x: 600, y: 212, r: 16, spinSpeed: 9 },
    ],
    spikes: [
      // Sneaky floor spike near the bottom of the right drop shaft
      { id: 'sp-shaft', x: 730, y: 354, w: 32, h: 20, dir: 'up', hidden: true },
    ],
    doors: [
      { id: 'exit', x: 76, y: 332, w: 32, h: 42 },
    ],
    triggers: [
      // Trigger upper wave of saws dropping behind/on player
      {
        id: 'tr-wave-1',
        zone: { x: 120, y: 80, w: 40, h: 100 },
        actions: [
          { type: 'moveSaw', id: 's-top-1', toX: 165, toY: 162, speed: 440, delay: 0.14 },
          { type: 'moveSaw', id: 's-top-2', toX: 245, toY: 162, speed: 440, delay: 0.34 },
          { type: 'moveSaw', id: 's-top-3', toX: 325, toY: 162, speed: 440, delay: 0.54 },
          { type: 'moveSaw', id: 's-top-4', toX: 405, toY: 162, speed: 440, delay: 0.74 },
          { type: 'moveSaw', id: 's-top-5', toX: 485, toY: 162, speed: 440, delay: 0.94 },
          { type: 'moveSaw', id: 's-top-6', toX: 565, toY: 162, speed: 440, delay: 1.14 },
          { type: 'moveSaw', id: 's-top-7', toX: 645, toY: 162, speed: 440, delay: 1.34 },
        ],
      },
      // Right shaft landing spike pops as you fall down
      {
        id: 'tr-shaft-spike',
        zone: { x: 686, y: 210, w: 82, h: 170 },
        actions: [
          { type: 'popSpike', id: 'sp-shaft', delay: 0.03 },
        ],
      },
      // Lower corridor saw ambushes when walking left back to the door
      {
        id: 'tr-lower-1',
        zone: { x: 540, y: 260, w: 120, h: 120 },
        requireDir: 'left',
        actions: [
          { type: 'moveSaw', id: 's-ambush', toX: 600, toY: 362, speed: 480, delay: 0.0 },
          { type: 'moveSaw', id: 's-bot-1', toX: 520, toY: 362, speed: 460, delay: 0.16 },
        ],
      },
      {
        id: 'tr-lower-2',
        zone: { x: 320, y: 260, w: 140, h: 120 },
        requireDir: 'left',
        actions: [
          { type: 'moveSaw', id: 's-bot-2', toX: 390, toY: 362, speed: 480, delay: 0.0 },
          { type: 'moveSaw', id: 's-bot-3', toX: 270, toY: 362, speed: 460, delay: 0.18 },
          { type: 'moveSaw', id: 's-bot-4', toX: 180, toY: 362, speed: 440, delay: 0.36 },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 2 — Inspired by Video 2 (Sage / Slate-Teal Staircase + Teleport Door)
  // ---------------------------------------------------------------------------
  {
    index: 3,
    name: 'Trust the Stairs',
    difficultyLabel: 'BRUTAL',
    subtitle: 'Going down is easy. Staying there is not.',
    palette: {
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
      uiBg: 'rgba(235, 240, 206, 0.92)',
      uiText: '#1A3138',
      buttonStroke: '#D48A3B',
    },
    spawn: { x: 64, y: 92 },
    spawnArrow: 'right',
    quips: ['Where did the door go?', 'Watch your head.', 'Mind the thorns.'],
    tiles: [
      { id: 'w-left', x: 0, y: 0, w: 32, h: 450 },
      { id: 'w-right', x: 768, y: 0, w: 32, h: 450 },
      // Top platform (spawn & eventual door destination!)
      { id: 'st-0', x: 32, y: 120, w: 130, h: 330 },
      // Descending staircase
      { id: 'st-1', x: 162, y: 158, w: 66, h: 292 },
      { id: 'st-2', x: 228, y: 196, w: 66, h: 254 },
      { id: 'st-3', x: 294, y: 234, w: 66, h: 216 },
      { id: 'st-4', x: 360, y: 272, w: 66, h: 178 },
      { id: 'st-5', x: 426, y: 310, w: 66, h: 140 },
      // Lower landing leading to door
      { id: 'st-bot', x: 492, y: 348, w: 276, h: 102 },
      // Giant floating slate block that drops overhead then floats safely up
      { id: 'big-block', x: 175, y: 28, w: 112, h: 86, kind: 'hidden' },
    ],
    saws: [],
    spikes: [
      // Curved thorn spikes that pop up on step 4 when descending!
      { id: 'sp-thorn-1', x: 366, y: 238, w: 54, h: 34, dir: 'up', hidden: true, style: 'thorn' },
      // Spike right in front of the top-left door? No, keep return climb fun & fair!
      { id: 'sp-step-2', x: 242, y: 168, w: 38, h: 28, dir: 'up', hidden: true, style: 'thorn' },
    ],
    doors: [
      { id: 'exit', x: 662, y: 306, w: 32, h: 42 },
    ],
    triggers: [
      // Pop thorn spike on step 4 as player approaches step 3
      {
        id: 'tr-thorn',
        zone: { x: 265, y: 130, w: 80, h: 130 },
        requireDir: 'right',
        actions: [
          { type: 'popSpike', id: 'sp-thorn-1', delay: 0.05 },
        ],
      },
      // Teleport the door back to the top-left just before they reach it!
      {
        id: 'tr-door-swap',
        zone: { x: 545, y: 260, w: 110, h: 95 },
        actions: [
          { type: 'moveDoor', id: 'exit', toX: 84, toY: 78, instant: true },
          { type: 'hideSpike', id: 'sp-thorn-1' },
          { type: 'showTile', id: 'big-block' },
          { type: 'moveTile', id: 'big-block', toX: 175, toY: 42, speed: 300 },
          { type: 'quip', text: 'Up you go.' },
        ],
      },
      // While climbing back up, drop step 2 slightly & pop a spike near the top?
      {
        id: 'tr-return-drop',
        afterTrigger: 'tr-door-swap',
        zone: { x: 290, y: 140, w: 80, h: 150 },
        requireDir: 'left',
        actions: [
          { type: 'popSpike', id: 'sp-step-2', delay: 0.06 },
          { type: 'moveTile', id: 'st-3', toX: 294, toY: 260, speed: 180 },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 3 — Inspired by Video 3 (Apricot / Ochre Collapsing Stair Pillars)
  // ---------------------------------------------------------------------------
  {
    index: 4,
    name: 'Crumbling Stairs',
    difficultyLabel: 'BRUTAL',
    subtitle: 'Every step is temporary.',
    palette: {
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
      uiBg: 'rgba(255, 232, 208, 0.92)',
      uiText: '#3A260D',
      buttonStroke: '#D9862B',
    },
    spawn: { x: 702, y: 342 },
    spawnArrow: 'left',
    quips: ['Don’t hesitate.', 'Gravity wins.', 'Almost there!'],
    tiles: [
      { id: 'w-outer-l', x: 0, y: 0, w: 28, h: 450 },
      { id: 'w-left', x: 28, y: 104, w: 92, h: 346 },
      { id: 'w-right', x: 760, y: 0, w: 40, h: 450 },
      // Right landing
      { id: 'start-pad', x: 644, y: 368, w: 116, h: 82 },
      // Ascending ochre pillars stepping left toward the top-left door
      { id: 'p-1', x: 572, y: 332, w: 60, h: 118 },
      { id: 'p-2', x: 498, y: 294, w: 60, h: 156 },
      { id: 'p-3', x: 424, y: 256, w: 60, h: 194 },
      { id: 'p-4', x: 350, y: 218, w: 60, h: 232 },
      { id: 'p-5', x: 276, y: 180, w: 60, h: 270 },
      { id: 'p-6', x: 202, y: 142, w: 60, h: 308 },
      { id: 'p-7', x: 128, y: 104, w: 60, h: 346 },
      // Sneaky safety ledge that slides out from left wall when pillar 7 drops!
      { id: 'save-ledge', x: 48, y: 132, w: 72, h: 22, kind: 'hidden' },
    ],
    saws: [],
    spikes: [],
    doors: [
      { id: 'exit', x: 64, y: 62, w: 32, h: 42 },
    ],
    triggers: [
      // As you step onto pillar 1, pillars narrow and start crumbling sequentially behind you!
      {
        id: 'tr-p1',
        zone: { x: 560, y: 260, w: 70, h: 90 },
        actions: [
          { type: 'dropTile', id: 'start-pad', delay: 0.2 },
          { type: 'dropTile', id: 'p-1', delay: 0.42 },
        ],
      },
      {
        id: 'tr-p2',
        zone: { x: 488, y: 220, w: 70, h: 90 },
        actions: [{ type: 'dropTile', id: 'p-2', delay: 0.38 }],
      },
      {
        id: 'tr-p3',
        zone: { x: 414, y: 180, w: 70, h: 90 },
        actions: [{ type: 'dropTile', id: 'p-3', delay: 0.35 }],
      },
      {
        id: 'tr-p4',
        zone: { x: 340, y: 140, w: 70, h: 90 },
        actions: [{ type: 'dropTile', id: 'p-4', delay: 0.35 }],
      },
      {
        id: 'tr-p5',
        zone: { x: 266, y: 100, w: 70, h: 90 },
        actions: [{ type: 'dropTile', id: 'p-5', delay: 0.34 }],
      },
      {
        id: 'tr-p6',
        zone: { x: 192, y: 60, w: 70, h: 90 },
        actions: [{ type: 'dropTile', id: 'p-6', delay: 0.34 }],
      },
      // Final pillar drops when stepped on — sneaky safety ledge pops out!
      {
        id: 'tr-p7',
        zone: { x: 120, y: 30, w: 70, h: 90 },
        actions: [
          { type: 'dropTile', id: 'p-7', delay: 0.28 },
          { type: 'moveTile', id: 'save-ledge', toX: 120, toY: 132, speed: 500 },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 4 — Inspired by Video 4 (Chartreuse / Pine Bridge + Giant Chasing Saw)
  // ---------------------------------------------------------------------------
  {
    index: 5,
    name: 'Big Blade',
    difficultyLabel: 'BRUTAL',
    subtitle: 'Just one saw. How bad could it be?',
    palette: {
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
      uiBg: 'rgba(229, 237, 179, 0.92)',
      uiText: '#1A2B24',
      buttonStroke: '#D9862B',
    },
    spawn: { x: 76, y: 274 },
    spawnArrow: 'right',
    quips: ['Too slow.', 'Oh, it grows.', 'Wrong side!'],
    tiles: [
      { id: 'w-left', x: 0, y: 0, w: 28, h: 450 },
      { id: 'w-right', x: 772, y: 0, w: 28, h: 450 },
      // Left bridge section
      { id: 'b-left', x: 28, y: 300, w: 492, h: 48 },
      // Collapsible middle gap section (drops when approaching right!)
      { id: 'b-gap', x: 520, y: 300, w: 86, h: 48 },
      // Right bridge section
      { id: 'b-right', x: 606, y: 300, w: 166, h: 48 },
    ],
    saws: [
      // Huge menacing saw embedded in the bridge
      { id: 'big-saw', x: 350, y: 300, r: 44, spinSpeed: 6 },
    ],
    spikes: [],
    doors: [
      { id: 'exit', x: 696, y: 258, w: 32, h: 42 },
    ],
    triggers: [
      // Approach the giant saw: it rushes right and shrinks to a cute tiny saw — bait!
      {
        id: 'tr-saw-bait',
        zone: { x: 185, y: 220, w: 60, h: 90 },
        actions: [
          { type: 'moveSaw', id: 'big-saw', toX: 540, toY: 300, speed: 290 },
          { type: 'resizeSaw', id: 'big-saw', toR: 18, speed: 70, delay: 0.25 },
        ],
      },
      // As you near the right half, the gap drops and the saw grows HUGE and slowly chases!
      {
        id: 'tr-saw-grow',
        zone: { x: 430, y: 220, w: 70, h: 90 },
        actions: [
          { type: 'dropTile', id: 'b-gap', delay: 0.1 },
          { type: 'resizeSaw', id: 'big-saw', toR: 38, speed: 120 },
          { type: 'moveSaw', id: 'big-saw', toX: 696, toY: 286, speed: 300, delay: 0.1 },
        ],
      },
      // Cross toward the right door: door teleports to the left side!
      {
        id: 'tr-door-flip',
        zone: { x: 590, y: 200, w: 90, h: 110 },
        actions: [
          { type: 'moveDoor', id: 'exit', toX: 68, toY: 258, instant: true },
          { type: 'showTile', id: 'b-gap' },
          { type: 'moveTile', id: 'b-gap', toX: 520, toY: 300, speed: 1000 },
          { type: 'chaseSaw', id: 'big-saw', speed: 145, delay: 0.18 },
          { type: 'quip', text: 'Run back!' },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 5 — Inspired by Video 5 (Sky Blue / Cerulean Enclosed Maze "Room 14")
  // ---------------------------------------------------------------------------
  {
    index: 6,
    name: 'Room 14',
    difficultyLabel: 'BRUTAL',
    subtitle: 'Press the button. Or don’t.',
    palette: {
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
      uiBg: 'rgba(220, 241, 255, 0.92)',
      uiText: '#08364A',
      buttonStroke: '#D9862B',
    },
    spawn: { x: 102, y: 120 },
    spawnArrow: 'right',
    quips: ['Sneaky button.', 'Watch the tunnel!', 'One more saw.'],
    tiles: [
      // Enclosed box frame
      { id: 'box-top', x: 40, y: 20, w: 720, h: 36 },
      { id: 'box-bot', x: 40, y: 394, w: 720, h: 36 },
      { id: 'box-left', x: 40, y: 20, w: 40, h: 410 },
      { id: 'box-right', x: 720, y: 20, w: 40, h: 410 },
      // Upper ledge platform
      { id: 'mid-upper', x: 80, y: 150, w: 340, h: 34 },
      // Right upper stopper
      { id: 'mid-step', x: 486, y: 150, w: 120, h: 34 },
      // Center divider tunnel floor (leads back left to drop shaft at x=606..720)
      { id: 'mid-lower', x: 196, y: 256, w: 410, h: 34 },
      // Small safety lip near left drop so player can jump down cleanly
      { id: 'left-nub', x: 80, y: 256, w: 36, h: 34 },
    ],
    saws: [
      // Upper sneaky ambush saw
      { id: 'saw-up', x: 380, y: 150, r: 16, hidden: true, spinSpeed: 9 },
      // Lower corridor horizontal charging saws
      { id: 'saw-low-1', x: 110, y: 378, r: 18, hidden: true, spinSpeed: -9 },
      { id: 'saw-low-2', x: 690, y: 378, r: 18, hidden: true, spinSpeed: 9 },
      // Tunnel saw above mid-lower
      { id: 'saw-mid', x: 520, y: 244, r: 16, hidden: true, spinSpeed: 8 },
    ],
    spikes: [],
    buttons: [
      { id: 'btn-1', x: 298, y: 142, w: 44, h: 8, dir: 'up' },
    ],
    doors: [
      { id: 'exit', x: 144, y: 352, w: 32, h: 42 },
    ],
    triggers: [
      // Button triggers sneaky upper saw pop & opens middle surprise
      {
        id: 'tr-btn',
        onButton: 'btn-1',
        actions: [
          { type: 'showSaw', id: 'saw-up' },
          { type: 'moveSaw', id: 'saw-up', toX: 215, toY: 150, speed: 250 },
          { type: 'quip', text: 'Oops.' },
        ],
      },
      // Jumping onto right upper step triggers tunnel saw
      {
        id: 'tr-right-step',
        zone: { x: 495, y: 80, w: 100, h: 80 },
        actions: [
          { type: 'showSaw', id: 'saw-mid' },
          { type: 'moveSaw', id: 'saw-mid', toX: 340, toY: 244, speed: 210 },
        ],
      },
      // Dropping to lower floor triggers two charging corridor saws (hop them!)
      {
        id: 'tr-lower-charge',
        zone: { x: 480, y: 300, w: 230, h: 100 },
        actions: [
          { type: 'showSaw', id: 'saw-low-1' },
          { type: 'moveSaw', id: 'saw-low-1', toX: 670, toY: 378, speed: 245, delay: 0.12 },
        ],
      },
      {
        id: 'tr-door-saw',
        zone: { x: 220, y: 300, w: 160, h: 100 },
        requireDir: 'left',
        actions: [
          { type: 'showSaw', id: 'saw-low-2' },
          { type: 'moveSaw', id: 'saw-low-2', toX: 110, toY: 378, speed: 215, delay: 0.1 },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 6 — Gravity Flip (Dusty Rose / Deep Plum)
  // ---------------------------------------------------------------------------
  {
    index: 7,
    name: 'Up Is Down',
    difficultyLabel: 'BRUTAL',
    subtitle: 'Check the ceiling before jumping.',
    palette: {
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
      uiBg: 'rgba(247, 231, 229, 0.92)',
      uiText: '#2E1823',
      buttonStroke: '#D47F3B',
    },
    spawn: { x: 64, y: 326 },
    spawnArrow: 'right',
    quips: ['Ceiling says hi.', 'Which way is up?', 'Gravity disagrees.'],
    tiles: [
      { id: 'w-left', x: 0, y: 0, w: 30, h: 450 },
      { id: 'w-right', x: 770, y: 0, w: 30, h: 450 },
      { id: 'ceil', x: 30, y: 0, w: 740, h: 52 },
      { id: 'floor-1', x: 30, y: 352, w: 280, h: 98 },
      { id: 'floor-gap-spikes', x: 310, y: 404, w: 250, h: 46 },
      { id: 'floor-2', x: 560, y: 352, w: 210, h: 98 },
      // Mid ceiling pillar obstacle
      { id: 'ceil-bump', x: 388, y: 52, w: 68, h: 64 },
    ],
    saws: [
      { id: 'g-saw', x: 520, y: 210, r: 22, patrol: { dx: 0, dy: 70, speed: 3.1 }, spinSpeed: 7 },
    ],
    spikes: [
      { id: 'sp-pit', x: 320, y: 382, w: 230, h: 22, dir: 'up' },
      // Sneaky ceiling spike right where naive flippers hit!
      { id: 'sp-ceil-trap', x: 210, y: 52, w: 48, h: 22, dir: 'down', hidden: true },
    ],
    doors: [
      { id: 'exit', x: 688, y: 310, w: 32, h: 42 },
    ],
    triggers: [
      {
        id: 'tr-flip-up',
        zone: { x: 230, y: 220, w: 56, h: 136 },
        actions: [
          { type: 'flipGravity', value: -1 },
          { type: 'popSpike', id: 'sp-ceil-trap', delay: 0.42 },
          { type: 'quip', text: 'Gravity: OFF' },
        ],
      },
      {
        id: 'tr-flip-down',
        zone: { x: 575, y: 52, w: 72, h: 260 },
        actions: [
          { type: 'flipGravity', value: 1 },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 7 — Phantom Floor & Fake Door (Lavender / Indigo)
  // ---------------------------------------------------------------------------
  {
    index: 8,
    name: 'Phantom Door',
    difficultyLabel: 'BRUTAL',
    subtitle: 'Not every exit wants you to leave.',
    palette: {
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
      uiBg: 'rgba(238, 235, 249, 0.92)',
      uiText: '#1E1842',
      buttonStroke: '#D4863B',
    },
    spawn: { x: 54, y: 284 },
    spawnArrow: 'right',
    quips: ['Wrong door.', 'Cardboard floor.', 'Nice try!'],
    tiles: [
      { id: 'w-left', x: 0, y: 0, w: 28, h: 450 },
      { id: 'w-right', x: 772, y: 0, w: 28, h: 450 },
      // Island 1 (spawn)
      { id: 'i-1', x: 28, y: 310, w: 120, h: 140 },
      // Fake bridge plank!
      { id: 'fake-plank', x: 148, y: 310, w: 76, h: 28, kind: 'fake' },
      // Island 2
      { id: 'i-2', x: 224, y: 294, w: 240, h: 156 },
      // Dropping plank to Island 3
      { id: 'drop-plank', x: 464, y: 294, w: 80, h: 28 },
      // Island 3 (real exit)
      { id: 'i-3', x: 580, y: 274, w: 192, h: 176 },
    ],
    saws: [
      { id: 's-patrol', x: 520, y: 178, r: 22, patrol: { dx: 0, dy: 70, speed: 3.4 }, spinSpeed: -8 },
    ],
    spikes: [
      // Hidden spike replacing the fake door!
      { id: 'fake-door-spike', x: 356, y: 266, w: 36, h: 28, dir: 'up', hidden: true },
    ],
    doors: [
      { id: 'fake-exit', x: 358, y: 252, w: 32, h: 42, fake: true },
      { id: 'exit', x: 694, y: 232, w: 32, h: 42 },
    ],
    triggers: [
      // Approaching the fake door explodes it into spikes!
      {
        id: 'tr-fake-door',
        zone: { x: 296, y: 210, w: 66, h: 90 },
        actions: [
          { type: 'fakeDoorBreak', id: 'fake-exit', spawnSpikeId: 'fake-door-spike' },
          { type: 'quip', text: 'Psych!' },
        ],
      },
      // Plank drops right as you touch it
      {
        id: 'tr-plank-drop',
        zone: { x: 458, y: 220, w: 72, h: 80 },
        actions: [
          { type: 'dropTile', id: 'drop-plank', delay: 0.14 },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 8 — Saw Rush (Warm Cream / Crimson)
  // ---------------------------------------------------------------------------
  {
    index: 9,
    name: 'Shrink Ray',
    difficultyLabel: 'BRUTAL',
    subtitle: 'Big problems require small jumps.',
    palette: {
      bg: '#F7EFE0',
      tile: '#9E312D',
      tileDark: '#6E1F1C',
      tileAccent: '#C9544F',
      saw: '#2B2B30',
      sawCore: '#F7EFE0',
      spike: '#6E1F1C',
      player: '#111111',
      doorFrame: '#5C5854',
      doorFill: '#CAC4BC',
      uiAccent: '#9E312D',
      uiBg: 'rgba(250, 245, 235, 0.92)',
      uiText: '#3A1110',
      buttonStroke: '#D9862B',
    },
    spawn: { x: 62, y: 318 },
    spawnArrow: 'right',
    quips: ['Size matters.', 'Just a little hop.', 'Keep going!'],
    tiles: [
      { id: 'w-left', x: 0, y: 0, w: 28, h: 450 },
      { id: 'w-right', x: 772, y: 0, w: 28, h: 450 },
      { id: 'floor-main', x: 28, y: 344, w: 744, h: 106 },
      // Dip wall & raised exit ledge
      { id: 'step-mid', x: 380, y: 292, w: 72, h: 52 },
      { id: 'exit-ledge', x: 632, y: 280, w: 140, h: 64 },
    ],
    saws: [
      { id: 'pulse-1', x: 230, y: 256, r: 22, pulse: { minR: 16, maxR: 46, speed: 3.1 }, spinSpeed: 7 },
      { id: 'pulse-2', x: 528, y: 296, r: 20, pulse: { minR: 16, maxR: 40, speed: 3.7 }, spinSpeed: -8 },
      { id: 'chase-end', x: 740, y: 120, r: 20, hidden: true, spinSpeed: 10 },
    ],
    spikes: [
      { id: 'sp-low', x: 300, y: 322, w: 46, h: 22, dir: 'up', hidden: true },
    ],
    doors: [
      { id: 'exit', x: 696, y: 238, w: 32, h: 42 },
    ],
    triggers: [
      {
        id: 'tr-sp-low',
        zone: { x: 235, y: 260, w: 60, h: 90 },
        actions: [{ type: 'popSpike', id: 'sp-low', delay: 0.12 }],
      },
      // Exit hops upward onto raised ledge when you get near!
      {
        id: 'tr-door-hop',
        zone: { x: 575, y: 200, w: 90, h: 140 },
        actions: [
          { type: 'moveDoor', id: 'exit', toX: 696, toY: 226, speed: 460 },
          { type: 'moveTile', id: 'exit-ledge', toX: 632, toY: 268, speed: 460 },
          { type: 'showSaw', id: 'chase-end' },
          { type: 'moveSaw', id: 'chase-end', toX: 380, toY: 266, speed: 260, delay: 0.15 },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 11 — From Facebook Reel ("noooooo" by Zorvex Gaming)
  // ---------------------------------------------------------------------------
  {
    index: 10,
    name: 'noooooo',
    difficultyLabel: 'BRUTAL',
    subtitle: 'Just one more jump. Probably.',
    palette: {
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
    spawn: { x: 50, y: 318 },
    spawnArrow: 'right',
    quips: ['noooooo!', 'Look up!', 'Don’t trust the floor.', 'Almost had it.'],
    tiles: [
      { id: 'w-left', x: 0, y: 0, w: 28, h: 450 },
      { id: 'w-right', x: 772, y: 0, w: 28, h: 450 },
      { id: 'ceil', x: 28, y: 0, w: 744, h: 52 },
      // Left spawn lip
      { id: 'start-lip', x: 28, y: 344, w: 74, h: 106 },
      // Sneaky floor drop directly beside spawn
      { id: 'gap-plank', x: 102, y: 344, w: 46, h: 106 },
      // Main vermilion corridor floor
      { id: 'floor-mid', x: 148, y: 344, w: 494, h: 106 },
      // Small raised block right before the end pit
      { id: 'bump-no', x: 602, y: 314, w: 32, h: 30 },
      // Collapsing plank right in front of the exit door
      { id: 'end-plank', x: 642, y: 344, w: 86, h: 22 },
      // Far-right exit ledge (lifts slightly on the final troll!)
      { id: 'end-ledge', x: 728, y: 344, w: 44, h: 106 },
      // Iconic hanging ceiling pillar holding a sawblade at its tip
      { id: 'hang-pillar', x: 254, y: 52, w: 28, h: 128 },
    ],
    saws: [
      { id: 'saw-no', x: 268, y: 180, r: 16, spinSpeed: 8 },
    ],
    spikes: [
      // Left spike cluster
      { id: 'sp-left', x: 176, y: 328, w: 36, h: 16, dir: 'up' },
      // Mid spike clusters
      { id: 'sp-mid-1', x: 438, y: 328, w: 38, h: 16, dir: 'up' },
      { id: 'sp-mid-2', x: 514, y: 328, w: 38, h: 16, dir: 'up' },
      // Sneaky mid-air floating spike trio above the final jump
      { id: 'sp-air-no', x: 566, y: 218, w: 46, h: 16, dir: 'up', hidden: true },
    ],
    buttons: [
      // Pressure button directly beneath the hanging saw pillar
      { id: 'btn-no', x: 246, y: 336, w: 44, h: 8, dir: 'up', color: '#E26A58' },
    ],
    doors: [
      { id: 'exit', x: 734, y: 302, w: 32, h: 42 },
    ],
    triggers: [
      // Drop the plank right beside spawn as soon as the player moves right
      {
        id: 'tr-no-spawn-gap',
        zone: { x: 82, y: 270, w: 44, h: 80 },
        actions: [
          { type: 'dropTile', id: 'gap-plank', delay: 0.08 },
        ],
      },
      // Stepping on the pressure button drops the hanging pillar + sawblade lower
      {
        id: 'tr-no-pillar',
        onButton: 'btn-no',
        actions: [
          { type: 'moveTile', id: 'hang-pillar', toX: 254, toY: 120, speed: 420 },
          { type: 'moveSaw', id: 'saw-no', toX: 268, toY: 248, speed: 420 },
          { type: 'quip', text: 'Duck!' },
        ],
      },
      // Approaching the raised red block pops the sneaky floating air spikes!
      {
        id: 'tr-no-air-spikes',
        zone: { x: 528, y: 210, w: 72, h: 140 },
        actions: [
          { type: 'popSpike', id: 'sp-air-no', delay: 0.05 },
        ],
      },
      // Right before the exit door, drop the end plank and hop the exit ledge up!
      {
        id: 'tr-no-end-troll',
        zone: { x: 618, y: 240, w: 76, h: 115 },
        actions: [
          { type: 'dropTile', id: 'end-plank', delay: 0.06 },
          { type: 'moveTile', id: 'end-ledge', toX: 728, toY: 308, speed: 340 },
          { type: 'moveDoor', id: 'exit', toX: 734, toY: 266, speed: 340 },
          { type: 'quip', text: 'noooooo!' },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // LEVELS 12–98 — 87 Deterministic Escalating Brutal Levels
  // ---------------------------------------------------------------------------
  ...Array.from({ length: 87 }, (_, i) => buildGeneratedLevel(11 + i)),

  // ---------------------------------------------------------------------------
  // LEVEL 99 — Milestone Message Room
  // ---------------------------------------------------------------------------
  {
    index: 98,
    name: 'The Message',
    subtitle: 'Catch your breath, legend.',
    difficultyLabel: 'MESSAGE',
    isSpecial: true,
    message: {
      title: 'LEVEL 99 · YOU SURVIVED',
      body: 'Not even the toughest bots survived past Level 3. One golden step left.',
    },
    palette: {
      bg: '#F4EDE0',
      tile: '#5C4426',
      tileDark: '#382714',
      tileAccent: '#D9A41E',
      saw: '#D9A41E',
      sawCore: '#F4EDE0',
      spike: '#382714',
      player: '#111111',
      doorFrame: '#C89214',
      doorFill: '#F4DF9B',
      uiAccent: '#C89214',
      uiBg: 'rgba(255, 249, 236, 0.96)',
      uiText: '#382714',
      buttonStroke: '#C89214',
    },
    spawn: { x: 84, y: 318 },
    spawnArrow: 'right',
    quips: ['Respect.', 'You actually made it.', 'Just one more door.'],
    tiles: [
      { id: 'w-left', x: 0, y: 0, w: 32, h: 450 },
      { id: 'w-right', x: 768, y: 0, w: 32, h: 450 },
      { id: 'hall-floor', x: 32, y: 344, w: 736, h: 106 },
    ],
    saws: [],
    spikes: [],
    doors: [
      { id: 'exit', x: 684, y: 302, w: 32, h: 42 },
    ],
    triggers: [],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 100 — Finale: The Summit (Hill Climb-style celebratory ascent)
  // ---------------------------------------------------------------------------
  {
    index: 99,
    name: 'The Summit',
    subtitle: 'Walk through the door to claim your champion card.',
    difficultyLabel: 'FINALE',
    isSpecial: true,
    message: {
      title: 'LEVEL 100 · THE SUMMIT',
      body: 'Thanks for playing try to win by Awaiz Azam. Claim your Hilltop Champion card!',
    },
    palette: {
      bg: '#FFE1B8',
      tile: '#8C3B2B',
      tileDark: '#4D1E15',
      tileAccent: '#F2C94C',
      saw: '#D13B32',
      sawCore: '#FFE1B8',
      spike: '#4D1E15',
      player: '#111111',
      doorFrame: '#C89214',
      doorFill: '#F4DF9B',
      uiAccent: '#C89214',
      uiBg: 'rgba(255, 246, 232, 0.96)',
      uiText: '#3A1912',
      buttonStroke: '#C89214',
    },
    spawn: { x: 64, y: 318 },
    spawnArrow: 'right',
    quips: ['Champion!', 'All 100 conquered!'],
    tiles: [
      { id: 'w-left', x: 0, y: 0, w: 32, h: 450 },
      { id: 'w-right', x: 768, y: 0, w: 32, h: 450 },
      { id: 's-base', x: 32, y: 344, w: 180, h: 106 },
      { id: 's-step1', x: 212, y: 312, w: 130, h: 138 },
      { id: 's-step2', x: 342, y: 280, w: 130, h: 170 },
      { id: 's-step3', x: 472, y: 248, w: 130, h: 202 },
      { id: 's-peak', x: 602, y: 224, w: 166, h: 226 },
    ],
    saws: [],
    spikes: [],
    doors: [
      { id: 'exit', x: 686, y: 182, w: 32, h: 42 },
    ],
    triggers: [],
  },
];

