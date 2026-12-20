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
  // LEVEL 3 — Mini Heart Attack (Video 1: Alternating Mustard Tower + Saw Drop)
  // ---------------------------------------------------------------------------
  {
    index: 2,
    name: 'Mini Heart Attack',
    subtitle: 'Climb fast. Watch the center and the left wall.',
    difficultyLabel: 'BRUTAL',
    palette: {
      bg: '#8C6308',
      tile: '#F0B67F',
      tileDark: '#593B03',
      tileAccent: '#FAD4AE',
      saw: '#9E6B2B',
      sawCore: '#F0B67F',
      spike: '#593B03',
      player: '#111111',
      doorFrame: '#6C6C72',
      doorFill: '#C2C4C9',
      uiAccent: '#F0B67F',
      uiBg: 'rgba(255, 240, 214, 0.94)',
      uiText: '#3A2502',
      buttonStroke: '#D9862B',
    },
    spawn: { x: 392, y: 376 },
    spawnArrow: 'right',
    quips: ['Mini heart attack!', 'Watch the middle!', 'Climb faster!'],
    tiles: [
      { id: 'w-left', x: 0, y: 0, w: 24, h: 450 },
      { id: 'w-right', x: 776, y: 0, w: 24, h: 450 },
      // Base pedestal (right lip extends cleanly past Tier 1 so jump-up never head-bonks)
      { id: 't-base', x: 336, y: 402, w: 128, h: 48 },
      // 5 alternating stacked sandstone tiers (zig-zag climb up!)
      { id: 't-1l', x: 290, y: 344, w: 110, h: 24 },
      { id: 't-1r', x: 400, y: 344, w: 44, h: 24 },
      { id: 't-2l', x: 356, y: 286, w: 44, h: 24 },
      { id: 't-2r', x: 400, y: 286, w: 110, h: 24 },
      { id: 't-3l', x: 290, y: 228, w: 110, h: 24 },
      { id: 't-3r', x: 400, y: 228, w: 44, h: 24 },
      { id: 't-4l', x: 356, y: 170, w: 44, h: 24 },
      { id: 't-4r', x: 400, y: 170, w: 110, h: 24 },
      { id: 't-5l', x: 336, y: 112, w: 64, h: 24 },
      { id: 't-5r', x: 400, y: 112, w: 56, h: 24 },
    ],
    saws: [
      // Top center sawblade that drops straight down through the tower!
      { id: 's-top-drop', x: 400, y: 153, r: 16, spinSpeed: 9 },
      // Left-side rushing mini-heart-attack sawblade!
      { id: 's-left-rush', x: 110, y: 248, r: 24, spinSpeed: -10 },
    ],
    spikes: [
      // Sneaky outer edge spike on Tier 4 right corner
      { id: 'sp-t4-edge', x: 486, y: 154, w: 24, h: 16, dir: 'up', hidden: true },
    ],
    doors: [
      { id: 'exit', x: 384, y: 70, w: 32, h: 42 },
    ],
    triggers: [
      // Reaching Tier 2 drops the top saw down the center shaft & drops t-1l behind you!
      {
        id: 'tr-mha-1',
        zone: { x: 400, y: 240, w: 110, h: 46 },
        actions: [
          { type: 'moveSaw', id: 's-top-drop', toX: 400, toY: 396, speed: 340, delay: 0.12 },
          { type: 'dropTile', id: 't-1l', delay: 0.2 },
          { type: 'quip', text: 'Watch the middle!' },
        ],
      },
      // Reaching Tier 3 rushes the giant left sawblade in for a scare & pops Tier 4 edge spike!
      {
        id: 'tr-mha-2',
        zone: { x: 290, y: 184, w: 110, h: 44 },
        actions: [
          { type: 'moveSaw', id: 's-left-rush', toX: 248, toY: 248, speed: 460, delay: 0.05 },
          { type: 'popSpike', id: 'sp-t4-edge', delay: 0.08 },
          { type: 'quip', text: 'Mini heart attack!' },
        ],
      },
      // Reaching the top right ledge stays solid so players don't fall right beside the exit
      {
        id: 'tr-mha-top',
        zone: { x: 406, y: 76, w: 50, h: 36 },
        actions: [
          { type: 'quip', text: 'So close!' },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 4 — Hidden Door (Video 2: Sage/Cyan L-Tunnel, Rolling Saws & Hidden Exit)
  // ---------------------------------------------------------------------------
  {
    index: 3,
    name: 'Hidden Door',
    subtitle: 'Drop right to unlock the secret exit behind you.',
    difficultyLabel: 'BRUTAL',
    palette: {
      bg: '#BEE3E5',
      tile: '#55967B',
      tileDark: '#366551',
      tileAccent: '#74B59A',
      saw: '#366551',
      sawCore: '#BEE3E5',
      spike: '#366551',
      player: '#111111',
      doorFrame: '#586066',
      doorFill: '#D4DCE0',
      uiAccent: '#55967B',
      uiBg: 'rgba(225, 244, 242, 0.94)',
      uiText: '#1D3D30',
      buttonStroke: '#D9862B',
    },
    spawn: { x: 108, y: 106 },
    spawnArrow: 'right',
    quips: ['Where is the door?', 'Look behind you!', 'Jump the saw!'],
    tiles: [
      // Outer sage walls enclosing the pale cyan L-corridor
      { id: 'w-left', x: 0, y: 0, w: 72, h: 450 },
      { id: 'w-right', x: 728, y: 0, w: 72, h: 450 },
      { id: 'ceil', x: 72, y: 0, w: 656, h: 78 },
      // Upper-left spawn shelf
      { id: 'shelf-spawn', x: 72, y: 132, w: 120, h: 80 },
      // Upper corridor floor (gap at right drop shaft x=640..728)
      { id: 'upper-floor', x: 192, y: 186, w: 448, h: 44 },
      // Bottom corridor floor
      { id: 'bot-floor', x: 72, y: 342, w: 656, h: 108 },
      // Left lower divider wall (creates a cozy hidden-door pocket!)
      { id: 'bot-pocket-l', x: 72, y: 230, w: 168, h: 112 },
      // Secret gate wall sealing the hidden door alcove until you drop down!
      { id: 'door-hatch', x: 306, y: 230, w: 34, h: 112 },
    ],
    saws: [
      // Upper rolling saw that charges left along the upper tunnel!
      { id: 's-upper-roll', x: 616, y: 174, r: 19, spinSpeed: -9 },
      // Lower rolling saw that guards the return to the hidden door!
      { id: 's-lower-roll', x: 364, y: 330, r: 19, hidden: true, spinSpeed: 9 },
      // Sneaky floor saw that pops up right before the hidden door!
      { id: 's-pop-floor', x: 468, y: 368, r: 18, hidden: true, spinSpeed: -10 },
    ],
    spikes: [],
    doors: [
      // Hidden door revealed in the lower left-center alcove once gate opens!
      { id: 'exit', x: 258, y: 300, w: 32, h: 42 },
    ],
    triggers: [
      // Dropping onto the upper corridor launches the upper rolling saw toward you!
      {
        id: 'tr-hd-upper',
        zone: { x: 230, y: 100, w: 70, h: 90 },
        actions: [
          { type: 'moveSaw', id: 's-upper-roll', toX: 224, toY: 174, speed: 240, delay: 0.08 },
        ],
      },
      // Dropping down the right shaft reveals the hidden door + wakes the lower floor saw!
      {
        id: 'tr-hd-drop',
        zone: { x: 640, y: 210, w: 88, h: 132 },
        actions: [
          { type: 'hideTile', id: 'door-hatch' },
          { type: 'showSaw', id: 's-lower-roll' },
          { type: 'moveSaw', id: 's-lower-roll', toX: 610, toY: 330, speed: 255, delay: 0.14 },
          { type: 'quip', text: 'Found the door!' },
        ],
      },
      // Returning left triggers the hidden floor saw pop!
      {
        id: 'tr-hd-pop',
        zone: { x: 495, y: 250, w: 90, h: 95 },
        requireDir: 'left',
        actions: [
          { type: 'showSaw', id: 's-pop-floor' },
          { type: 'moveSaw', id: 's-pop-floor', toX: 468, toY: 330, speed: 460, delay: 0.04 },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 5 — Door Maze (Video 3 Part 1: Center Pedestal, Fake Doors & Closing Stairs)
  // ---------------------------------------------------------------------------
  {
    index: 4,
    name: 'Door Maze',
    subtitle: 'Both bottom doors lie. Ride the closing stairs.',
    difficultyLabel: 'BRUTAL',
    palette: {
      bg: '#7A758A',
      tile: '#6E2F1A',
      tileDark: '#481B0D',
      tileAccent: '#94482E',
      saw: '#481B0D',
      sawCore: '#7A758A',
      spike: '#18141C',
      player: '#111111',
      doorFrame: '#585A64',
      doorFill: '#D4D6DC',
      uiAccent: '#6E2F1A',
      uiBg: 'rgba(235, 232, 242, 0.94)',
      uiText: '#2E1108',
      buttonStroke: '#D9862B',
    },
    spawn: { x: 392, y: 312 },
    spawnArrow: 'right',
    quips: ['Wrong door!', 'Climb the stairs!', 'Watch the ceiling!'],
    tiles: [
      { id: 'w-left', x: 0, y: 0, w: 48, h: 450 },
      { id: 'w-right', x: 752, y: 0, w: 48, h: 450 },
      { id: 'ceil', x: 48, y: 0, w: 704, h: 28 },
      // Center pedestal where player starts
      { id: 'pedestal', x: 382, y: 338, w: 36, h: 52 },
      // Main floor segments
      { id: 'fl-left', x: 48, y: 390, w: 182, h: 60 },
      { id: 'fl-trap-l', x: 230, y: 390, w: 80, h: 60 },
      { id: 'fl-mid', x: 310, y: 390, w: 180, h: 60 },
      { id: 'fl-trap-r', x: 490, y: 390, w: 80, h: 60 },
      { id: 'fl-right', x: 570, y: 390, w: 182, h: 60 },
      // Hanging vertical pillar columns (part of Video 3 silhouette!)
      { id: 'col-1', x: 140, y: 28, w: 22, h: 170 },
      { id: 'col-2', x: 264, y: 28, w: 22, h: 170 },
      { id: 'col-3', x: 514, y: 28, w: 22, h: 170 },
      { id: 'col-4', x: 638, y: 28, w: 22, h: 110 },
      // Closing staircase steps that morph into an upward path to the real upper exit!
      { id: 'stair-1', x: 752, y: 344, w: 80, h: 46, kind: 'hidden' },
      { id: 'stair-2', x: 752, y: 298, w: 96, h: 46, kind: 'hidden' },
      { id: 'stair-3', x: 752, y: 252, w: 96, h: 46, kind: 'hidden' },
      // Upper-right exit ledge
      { id: 'exit-ledge', x: 616, y: 206, w: 136, h: 24 },
    ],
    saws: [
      { id: 's-center', x: 400, y: 66, r: 18, hidden: true, spinSpeed: 9 },
    ],
    spikes: [
      // 5 center ceiling spikes
      { id: 'sp-ceil-mid', x: 356, y: 28, w: 88, h: 18, dir: 'down' },
      // Fake door trap spikes
      { id: 'sp-fake-l', x: 252, y: 372, w: 36, h: 18, dir: 'up', hidden: true },
      { id: 'sp-fake-r', x: 512, y: 372, w: 36, h: 18, dir: 'up', hidden: true },
    ],
    doors: [
      { id: 'fake-l', x: 254, y: 348, w: 32, h: 42, fake: true },
      { id: 'fake-r', x: 514, y: 348, w: 32, h: 42, fake: true },
      { id: 'exit', x: 696, y: 164, w: 32, h: 42 },
    ],
    triggers: [
      // Approaching the fake left door explodes it and drops the floor beneath!
      {
        id: 'tr-dm-fake-l',
        zone: { x: 226, y: 310, w: 72, h: 80 },
        actions: [
          { type: 'fakeDoorBreak', id: 'fake-l', spawnSpikeId: 'sp-fake-l' },
          { type: 'dropTile', id: 'fl-trap-l', delay: 0.14 },
          { type: 'quip', text: 'Wrong door!' },
        ],
      },
      // Stepping right triggers the staircase morph & drops the fake right door!
      {
        id: 'tr-dm-stairs',
        zone: { x: 486, y: 300, w: 96, h: 90 },
        actions: [
          { type: 'fakeDoorBreak', id: 'fake-r', spawnSpikeId: 'sp-fake-r' },
          { type: 'dropTile', id: 'fl-trap-r', delay: 0.22 },
          { type: 'showTile', id: 'stair-1' },
          { type: 'moveTile', id: 'stair-1', toX: 672, toY: 344, speed: 460 },
          { type: 'showTile', id: 'stair-2' },
          { type: 'moveTile', id: 'stair-2', toX: 580, toY: 298, speed: 460 },
          { type: 'showTile', id: 'stair-3' },
          { type: 'moveTile', id: 'stair-3', toX: 500, toY: 252, speed: 460 },
          { type: 'showSaw', id: 's-center' },
          { type: 'moveSaw', id: 's-center', toX: 420, toY: 320, speed: 340, delay: 0.25 },
          { type: 'quip', text: 'Climb the stairs!' },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 6 — Inspired by Video 1 ("Devil Level": Ceiling Spikes, Saw Pit & L-Corridor)
  // ---------------------------------------------------------------------------
  {
    index: 5,
    name: 'Devil Level',
    subtitle: 'Watch the ceiling, the floor, and the exit.',
    difficultyLabel: 'BRUTAL',
    palette: {
      bg: '#7A7676',
      tile: '#5E110B',
      tileDark: '#3D0805',
      tileAccent: '#8C231B',
      saw: '#3D0805',
      sawCore: '#7A7676',
      spike: '#3D0805',
      player: '#111111',
      doorFrame: '#6C6C72',
      doorFill: '#D4D4DA',
      uiAccent: '#5E110B',
      uiBg: 'rgba(235, 224, 222, 0.94)',
      uiText: '#2A0705',
      buttonStroke: '#D9862B',
    },
    spawn: { x: 96, y: 284 },
    spawnArrow: 'right',
    quips: ['Ceiling says hi.', 'Floor turned to saws.', 'Almost in the door!'],
    tiles: [
      { id: 'w-left', x: 0, y: 0, w: 64, h: 450 },
      { id: 'w-right', x: 736, y: 0, w: 64, h: 450 },
      { id: 'ceil', x: 64, y: 0, w: 672, h: 196 },
      // Seamless floor that splits open into saw pits!
      { id: 'floor-l', x: 64, y: 310, w: 146, h: 140 },
      { id: 'floor-trap-a', x: 210, y: 310, w: 120, h: 140 },
      { id: 'safe-island', x: 330, y: 310, w: 64, h: 140 },
      { id: 'floor-trap-b', x: 394, y: 310, w: 120, h: 140 },
      { id: 'floor-r-front', x: 514, y: 310, w: 120, h: 140 },
      { id: 'floor-r-pocket', x: 634, y: 310, w: 102, h: 140 },
      // L-shaped overhang block that drops near the end to form a tight pocket
      { id: 'end-l-wall', x: 610, y: 120, w: 34, h: 66, kind: 'hidden' },
    ],
    saws: [
      // Sawblades hidden beneath the dropping floor sections!
      { id: 's-pit-1', x: 244, y: 336, r: 22, hidden: true, spinSpeed: 9 },
      { id: 's-pit-2', x: 298, y: 336, r: 22, hidden: true, spinSpeed: -9 },
      { id: 's-pit-3', x: 428, y: 336, r: 22, hidden: true, spinSpeed: 9 },
      { id: 's-pit-4', x: 482, y: 336, r: 22, hidden: true, spinSpeed: -9 },
    ],
    spikes: [
      // Ceiling spikes that pop down across the room when you advance!
      { id: 'sp-ceil-1', x: 164, y: 196, w: 96, h: 22, dir: 'down', hidden: true },
      { id: 'sp-ceil-2', x: 292, y: 196, w: 96, h: 22, dir: 'down', hidden: true },
      { id: 'sp-ceil-3', x: 420, y: 196, w: 96, h: 22, dir: 'down', hidden: true },
      // Sneaky floor spike right before the exit pocket
      { id: 'sp-end-sneak', x: 540, y: 292, w: 30, h: 18, dir: 'up', hidden: true },
    ],
    doors: [
      { id: 'exit', x: 676, y: 268, w: 32, h: 42 },
    ],
    triggers: [
      // Crossing x=150 pops the ceiling spikes & drops the middle floor into spinning saws!
      {
        id: 'tr-devil-start',
        zone: { x: 145, y: 200, w: 50, h: 115 },
        actions: [
          { type: 'popSpike', id: 'sp-ceil-1', delay: 0.04 },
          { type: 'popSpike', id: 'sp-ceil-2', delay: 0.14 },
          { type: 'popSpike', id: 'sp-ceil-3', delay: 0.24 },
          { type: 'dropTile', id: 'floor-trap-a', delay: 0.08 },
          { type: 'dropTile', id: 'floor-trap-b', delay: 0.18 },
          { type: 'showSaw', id: 's-pit-1', delay: 0.12 },
          { type: 'showSaw', id: 's-pit-2', delay: 0.12 },
          { type: 'showSaw', id: 's-pit-3', delay: 0.22 },
          { type: 'showSaw', id: 's-pit-4', delay: 0.22 },
          { type: 'quip', text: 'Low jumps only!' },
        ],
      },
      // Reaching the right side springs the end floor spike and morphs the exit into a pocket!
      {
        id: 'tr-devil-end',
        zone: { x: 500, y: 210, w: 68, h: 105 },
        actions: [
          { type: 'popSpike', id: 'sp-end-sneak', delay: 0.05 },
          { type: 'showTile', id: 'end-l-wall' },
          { type: 'moveTile', id: 'end-l-wall', toX: 610, toY: 196, speed: 460 },
          { type: 'moveTile', id: 'floor-r-pocket', toX: 634, toY: 346, speed: 340 },
          { type: 'moveDoor', id: 'exit', toX: 676, toY: 304, speed: 340 },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 7 — Five Pillars (Video 4: Crimson Pit, 5 Sage Towers & Rising Pop Blocks)
  // ---------------------------------------------------------------------------
  {
    index: 6,
    name: 'Five Pillars',
    subtitle: 'Hop the rising red blocks over every spike.',
    difficultyLabel: 'BRUTAL',
    palette: {
      bg: '#7C1919',
      tile: '#7C927E',
      tileDark: '#4D5D4F',
      tileAccent: '#9DB39F',
      saw: '#9E2222',
      sawCore: '#7C927E',
      spike: '#9E2222',
      player: '#111111',
      doorFrame: '#586066',
      doorFill: '#E2E4E9',
      uiAccent: '#7C927E',
      uiBg: 'rgba(246, 232, 232, 0.94)',
      uiText: '#3A0A0A',
      buttonStroke: '#D9862B',
    },
    spawn: { x: 88, y: 322 },
    spawnArrow: 'right',
    quips: ['Drop through the notch!', 'Mind the pit spikes!', 'Hop the blocks!'],
    tiles: [
      { id: 'w-left', x: 0, y: 0, w: 40, h: 450 },
      { id: 'w-right', x: 760, y: 0, w: 40, h: 450 },
      // 5 Upper hanging sage pillars with notch cutouts
      { id: 'up-1', x: 48, y: 24, w: 100, h: 226 },
      { id: 'up-2', x: 192, y: 24, w: 100, h: 226 },
      { id: 'up-3', x: 336, y: 24, w: 100, h: 226 },
      { id: 'up-4', x: 480, y: 24, w: 100, h: 226 },
      { id: 'up-5', x: 624, y: 24, w: 100, h: 226 },
      // 5 Lower pillar bases forming the crimson-gap bridge
      { id: 'lo-1', x: 48, y: 348, w: 108, h: 102 },
      { id: 'lo-2', x: 186, y: 348, w: 112, h: 102 },
      { id: 'lo-3', x: 330, y: 348, w: 112, h: 102 },
      { id: 'lo-4', x: 474, y: 348, w: 112, h: 102 },
      { id: 'lo-5', x: 618, y: 348, w: 116, h: 102 },
      // 4 Crimson pop-up bridge blocks rising inside the pillar notches (Video 4!)
      { id: 'pop-1', x: 152, y: 452, w: 32, h: 32, kind: 'hidden' },
      { id: 'pop-2', x: 298, y: 452, w: 30, h: 32, kind: 'hidden' },
      { id: 'pop-3', x: 442, y: 452, w: 30, h: 32, kind: 'hidden' },
      { id: 'pop-4', x: 586, y: 452, w: 30, h: 32, kind: 'hidden' },
    ],
    saws: [
      // Sneaky patrolling crimson saw in Pillar 3 notch
      { id: 's-pil-3', x: 386, y: 254, r: 16, hidden: true, spinSpeed: 9 },
    ],
    spikes: [
      // Crimson floor spikes that pop on the lower pillar edges unless you hop the rising blocks!
      { id: 'sp-p2', x: 224, y: 334, w: 32, h: 14, dir: 'up', hidden: true },
      { id: 'sp-p3', x: 368, y: 334, w: 32, h: 14, dir: 'up', hidden: true },
      { id: 'sp-p4', x: 512, y: 334, w: 32, h: 14, dir: 'up', hidden: true },
    ],
    doors: [
      { id: 'exit', x: 678, y: 306, w: 32, h: 42 },
    ],
    triggers: [
      // Stepping toward the first gap drops in the 4 crimson blocks & pops floor spikes!
      {
        id: 'tr-5p-wake',
        zone: { x: 120, y: 260, w: 60, h: 90 },
        actions: [
          { type: 'showTile', id: 'pop-1' },
          { type: 'moveTile', id: 'pop-1', toX: 152, toY: 324, speed: 460 },
          { type: 'showTile', id: 'pop-2' },
          { type: 'moveTile', id: 'pop-2', toX: 298, toY: 324, speed: 460 },
          { type: 'showTile', id: 'pop-3' },
          { type: 'moveTile', id: 'pop-3', toX: 442, toY: 324, speed: 460 },
          { type: 'showTile', id: 'pop-4' },
          { type: 'moveTile', id: 'pop-4', toX: 586, toY: 324, speed: 460 },
          { type: 'popSpike', id: 'sp-p2', delay: 0.12 },
          { type: 'popSpike', id: 'sp-p3', delay: 0.2 },
          { type: 'popSpike', id: 'sp-p4', delay: 0.28 },
          { type: 'quip', text: 'Hop the red blocks!' },
        ],
      },
      // Passing Pillar 3 wakes the ceiling sawblade
      {
        id: 'tr-5p-saw',
        zone: { x: 340, y: 260, w: 90, h: 90 },
        actions: [
          { type: 'showSaw', id: 's-pil-3' },
          { type: 'moveSaw', id: 's-pil-3', toX: 386, toY: 266, speed: 240 },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 8 — Freefall Chute (Video 6: Jagged Zig-Zag Drop onto 6 Doors)
  // ---------------------------------------------------------------------------
  {
    index: 7,
    name: 'Freefall Chute',
    subtitle: 'Thread the spikes and aim straight for Door #2.',
    difficultyLabel: 'BRUTAL',
    palette: {
      bg: '#777188',
      tile: '#621712',
      tileDark: '#3E0C09',
      tileAccent: '#8C2A23',
      saw: '#3E0C09',
      sawCore: '#777188',
      spike: '#621712',
      player: '#111111',
      doorFrame: '#5C5A6E',
      doorFill: '#D4D2DE',
      uiAccent: '#621712',
      uiBg: 'rgba(235, 232, 242, 0.94)',
      uiText: '#2A0705',
      buttonStroke: '#D9862B',
    },
    spawn: { x: 392, y: 34 },
    spawnArrow: 'right',
    quips: ['Steer while falling!', '5 doors lie.', 'Pick door #2!'],
    tiles: [
      { id: 'w-left', x: 0, y: 0, w: 40, h: 450 },
      { id: 'w-right', x: 760, y: 0, w: 40, h: 450 },
      // Tiny collapsing spawn block at top
      { id: 'top-pad', x: 374, y: 60, w: 52, h: 16 },
      // Zig-zag chute walls (left & right stepped baffles guiding fall R -> L -> R)
      { id: 'baffle-l1', x: 40, y: 90, w: 280, h: 44 },
      { id: 'baffle-r1', x: 480, y: 90, w: 280, h: 44 },
      { id: 'baffle-l2', x: 40, y: 170, w: 350, h: 44 },
      { id: 'baffle-r2', x: 540, y: 170, w: 220, h: 44 },
      { id: 'baffle-l3', x: 40, y: 250, w: 230, h: 44 },
      { id: 'baffle-r3', x: 420, y: 250, w: 340, h: 44 },
      // Bottom chamber floor split under the 6 doors (5 fake doors collapse!)
      { id: 'bot-l', x: 40, y: 400, w: 228, h: 50 },
      { id: 'bot-fake-1', x: 268, y: 400, w: 44, h: 50 },
      { id: 'bot-real', x: 312, y: 400, w: 52, h: 50 },
      { id: 'bot-fake-3', x: 364, y: 400, w: 44, h: 50 },
      { id: 'bot-fake-4', x: 408, y: 400, w: 44, h: 50 },
      { id: 'bot-fake-5', x: 452, y: 400, w: 44, h: 50 },
      { id: 'bot-r', x: 496, y: 400, w: 264, h: 50 },
    ],
    saws: [],
    spikes: [
      // Jagged chute edge spikes lining the zig-zag drop walls!
      { id: 'sp-c1', x: 320, y: 96, w: 14, h: 32, dir: 'right' },
      { id: 'sp-c2', x: 526, y: 176, w: 14, h: 32, dir: 'left' },
      { id: 'sp-c3', x: 270, y: 256, w: 14, h: 32, dir: 'right' },
    ],
    doors: [
      // 6 doors lined up at the bottom — only Door #2 (x=322) is real!
      { id: 'fake-d1', x: 274, y: 358, w: 32, h: 42, fake: true },
      { id: 'exit', x: 322, y: 358, w: 32, h: 42 },
      { id: 'fake-d3', x: 370, y: 358, w: 32, h: 42, fake: true },
      { id: 'fake-d4', x: 414, y: 358, w: 32, h: 42, fake: true },
      { id: 'fake-d5', x: 458, y: 358, w: 32, h: 42, fake: true },
      { id: 'fake-d6', x: 504, y: 358, w: 32, h: 42, fake: true },
    ],
    triggers: [
      // Moving left or right off spawn drops the top pad so you immediately free-fall!
      {
        id: 'tr-fc-start-l',
        zone: { x: 310, y: 20, w: 74, h: 54 },
        actions: [
          { type: 'dropTile', id: 'top-pad', delay: 0.18 },
        ],
      },
      {
        id: 'tr-fc-start-r',
        zone: { x: 416, y: 20, w: 74, h: 54 },
        actions: [
          { type: 'dropTile', id: 'top-pad', delay: 0.18 },
        ],
      },
      // Fake doors collapse the floor underneath them!
      {
        id: 'tr-fc-f1',
        zone: { x: 270, y: 350, w: 38, h: 50 },
        actions: [{ type: 'dropTile', id: 'bot-fake-1', delay: 0.04 }],
      },
      {
        id: 'tr-fc-f3',
        zone: { x: 366, y: 350, w: 40, h: 50 },
        actions: [{ type: 'dropTile', id: 'bot-fake-3', delay: 0.04 }],
      },
      {
        id: 'tr-fc-f4',
        zone: { x: 410, y: 350, w: 40, h: 50 },
        actions: [{ type: 'dropTile', id: 'bot-fake-4', delay: 0.04 }],
      },
      {
        id: 'tr-fc-f5',
        zone: { x: 454, y: 350, w: 40, h: 50 },
        actions: [{ type: 'dropTile', id: 'bot-fake-5', delay: 0.04 }],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 9 — Twin Corridor (Video 3 Part 2: Stacked Trap Hallway & Center Saw)
  // ---------------------------------------------------------------------------
  {
    index: 8,
    name: 'Twin Corridor',
    subtitle: 'Go right up top, fake out below, jump the ambush pit.',
    difficultyLabel: 'BRUTAL',
    palette: {
      bg: '#7A758A',
      tile: '#6E2F1A',
      tileDark: '#481B0D',
      tileAccent: '#94482E',
      saw: '#6E2F1A',
      sawCore: '#7A758A',
      spike: '#18141C',
      player: '#111111',
      doorFrame: '#585A64',
      doorFill: '#D4D6DC',
      uiAccent: '#6E2F1A',
      uiBg: 'rgba(235, 232, 242, 0.94)',
      uiText: '#2E1108',
      buttonStroke: '#D9862B',
    },
    spawn: { x: 92, y: 158 },
    spawnArrow: 'right',
    quips: ['Mind the gap below!', 'Look up!', 'Almost to the door!'],
    tiles: [
      { id: 'w-left', x: 0, y: 0, w: 48, h: 450 },
      { id: 'w-right', x: 752, y: 0, w: 48, h: 450 },
      { id: 'ceil', x: 48, y: 0, w: 704, h: 32 },
      // Upper corridor shelf (gap at right drop shaft x=648..752)
      { id: 'up-shelf', x: 48, y: 184, w: 600, h: 28 },
      // Lower corridor floor with trap pit in center!
      { id: 'bot-l', x: 48, y: 382, w: 286, h: 68 },
      { id: 'bot-trap-mid', x: 334, y: 382, w: 120, h: 68 },
      { id: 'bot-r', x: 454, y: 382, w: 298, h: 68 },
      // Secret step block that lowers from upper shelf? No, keep upper path crisp!
    ],
    saws: [
      // Hanging center sawblade that drops straight into the lower center pit!
      { id: 's-center-drop', x: 394, y: 60, r: 18, hidden: true, spinSpeed: 10 },
      // Upper chase saw that nudges you forward
      { id: 's-up-patrol', x: 380, y: 148, r: 16, patrol: { dx: 110, dy: 0, speed: 2.8 }, spinSpeed: -8 },
    ],
    spikes: [
      // 5 center ceiling spikes
      { id: 'sp-ceil-5', x: 350, y: 32, w: 88, h: 20, dir: 'down' },
      // Lower sneaky spike near the right landing
      { id: 'sp-bot-r', x: 540, y: 364, w: 34, h: 18, dir: 'up', hidden: true },
    ],
    doors: [
      { id: 'fake-exit', x: 594, y: 340, w: 32, h: 42, fake: true },
      { id: 'exit', x: 106, y: 340, w: 32, h: 42 },
    ],
    triggers: [
      // Approaching the fake lower door breaks it into nothing and wakes the floor spike
      {
        id: 'tr-tc-fake',
        zone: { x: 584, y: 310, w: 60, h: 80 },
        actions: [
          { type: 'fakeDoorBreak', id: 'fake-exit' },
          { type: 'popSpike', id: 'sp-bot-r', delay: 0.06 },
          { type: 'quip', text: 'Go left!' },
        ],
      },
      // Returning left opens the center pit and drops the center sawblade into the gap!
      {
        id: 'tr-tc-ambush',
        zone: { x: 465, y: 280, w: 72, h: 105 },
        requireDir: 'left',
        actions: [
          { type: 'dropTile', id: 'up-shelf', delay: 0.04 },
          { type: 'dropTile', id: 'bot-trap-mid', delay: 0.06 },
          { type: 'showSaw', id: 's-center-drop' },
          { type: 'moveSaw', id: 's-center-drop', toX: 394, toY: 356, speed: 440, delay: 0.14 },
          { type: 'quip', text: 'Jump the pit!' },
        ],
      },
    ],
  },

  // ---------------------------------------------------------------------------
  // LEVEL 10 — Inspired by Video 2 ("What A Game": Pitfall, Falling Spikes, Pop Block)
  // ---------------------------------------------------------------------------
  {
    index: 9,
    name: 'What A Game',
    subtitle: 'Wait for the end.',
    difficultyLabel: 'BRUTAL',
    palette: {
      bg: '#817F92',
      tile: '#511610',
      tileDark: '#330B07',
      tileAccent: '#7A2A22',
      saw: '#330B07',
      sawCore: '#817F92',
      spike: '#511610',
      player: '#111111',
      doorFrame: '#666470',
      doorFill: '#D4D4DC',
      uiAccent: '#511610',
      uiBg: 'rgba(235, 232, 240, 0.94)',
      uiText: '#260805',
      buttonStroke: '#D9862B',
    },
    spawn: { x: 80, y: 304 },
    spawnArrow: 'right',
    quips: ['Wait... what?!', 'Look up in the pit!', 'Ankara Messi!'],
    tiles: [
      { id: 'w-left', x: 0, y: 0, w: 40, h: 450 },
      { id: 'w-right', x: 760, y: 0, w: 40, h: 450 },
      { id: 'ceil', x: 40, y: 0, w: 720, h: 100 },
      // Seamless floor that hides two devious traps!
      { id: 'fl-1', x: 40, y: 330, w: 280, h: 120 },
      { id: 'fl-pit1', x: 320, y: 330, w: 48, h: 120 },
      { id: 'fl-pit1-bot', x: 320, y: 424, w: 48, h: 26 },
      { id: 'fl-2', x: 368, y: 330, w: 120, h: 120 },
      { id: 'fl-pit2', x: 488, y: 330, w: 96, h: 120 },
      { id: 'fl-3', x: 584, y: 330, w: 176, h: 120 },
      // Pop-up block trap right over Pit 2!
      { id: 'pop-block', x: 488, y: 334, w: 96, h: 42, kind: 'hidden' },
    ],
    saws: [],
    spikes: [
      // 3 spikes above Pit 1 that drop down onto anyone trapped in the shaft!
      { id: 'sp-pit-drop', x: 324, y: 100, w: 40, h: 22, dir: 'down', hidden: true },
      // Final floor spikes before the door!
      { id: 'sp-end', x: 590, y: 312, w: 80, h: 18, dir: 'up', hidden: true },
    ],
    doors: [
      { id: 'exit', x: 702, y: 288, w: 32, h: 42 },
    ],
    triggers: [
      // Approaching Pit 1 opens the floor shaft!
      {
        id: 'tr-wag-pit1',
        zone: { x: 262, y: 240, w: 64, h: 100 },
        actions: [
          { type: 'hideTile', id: 'fl-pit1', delay: 0.03 },
          { type: 'popSpike', id: 'sp-pit-drop', delay: 0.08 },
        ],
      },
      // Falling inside Pit 1 drops the 3 ceiling spikes right down into the pit!
      {
        id: 'tr-wag-pit-crush',
        zone: { x: 318, y: 338, w: 52, h: 90 },
        actions: [
          { type: 'moveSpike', id: 'sp-pit-drop', toX: 324, toY: 402, speed: 520, delay: 0.35 },
          { type: 'quip', text: 'Wait wait wait!' },
        ],
      },
      // Clearing Pit 1 pops up the maroon block AND drops Pit 2 underneath it!
      {
        id: 'tr-wag-pop-block',
        zone: { x: 396, y: 210, w: 72, h: 125 },
        actions: [
          { type: 'showTile', id: 'pop-block' },
          { type: 'moveTile', id: 'pop-block', toX: 488, toY: 274, speed: 540 },
          { type: 'dropTile', id: 'fl-pit2', delay: 0.05 },
        ],
      },
      // Touching the pop-up block drops it AND pops the final floor spikes!
      {
        id: 'tr-wag-end',
        zone: { x: 492, y: 190, w: 86, h: 95 },
        actions: [
          { type: 'dropTile', id: 'pop-block', delay: 0.28 },
          { type: 'popSpike', id: 'sp-end', delay: 0.05 },
          { type: 'quip', text: 'Jump the spikes!' },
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

