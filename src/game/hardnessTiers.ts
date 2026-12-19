export interface HardnessTier {
  /** Minimum 1-based level number (1..100) where this tier begins */
  minLevel: number;
  /** Progress percentage marker from the escalation chart (1..100) */
  pct: number;
  /** Brutality rating percentage (150..500) */
  hardnessPct: number;
  /** Short evocative tier title */
  title: string;
  /** Concise trap summary shown in HUD/level picker */
  trapSummary: string;
}

/**
 * 23-tier hardness progression mapping Levels 1–100 (1% → 100%) from 150% to 500% brutality.
 */
export const HARDNESS_TIERS: readonly HardnessTier[] = [
  { minLevel: 1, pct: 1, hardnessPct: 150, title: 'Brutal & Unforgiving', trapSummary: 'Collapsing floors & widening pits' },
  { minLevel: 5, pct: 5, hardnessPct: 165, title: 'Deadly Precision', trapSummary: 'Hidden pop-up & sliding spikes' },
  { minLevel: 10, pct: 10, hardnessPct: 175, title: 'Crushing Agony', trapSummary: 'Hydraulic ceilings & closing walls' },
  { minLevel: 14, pct: 14, hardnessPct: 185, title: 'Pure Psychological Torture', trapSummary: 'Rigged golden bait coins' },
  { minLevel: 18, pct: 18, hardnessPct: 200, title: 'Mind-Shattering Chaos', trapSummary: 'Inverted control tripwires' },
  { minLevel: 23, pct: 23, hardnessPct: 210, title: 'Nerve-Shredding Panic', trapSummary: 'Phantom vanishing & shifting ledges' },
  { minLevel: 27, pct: 27, hardnessPct: 220, title: 'Sky-High Slaughter', trapSummary: 'Booby-trapped launchpad springs' },
  { minLevel: 32, pct: 32, hardnessPct: 230, title: 'Blind Dimensional Ambush', trapSummary: 'Trap teleporter portals' },
  { minLevel: 36, pct: 36, hardnessPct: 240, title: 'Body-Horror Deathtrap', trapSummary: 'Shrink & giant size mutations' },
  { minLevel: 41, pct: 41, hardnessPct: 250, title: 'Ultimate Betrayal', trapSummary: 'Mimic & sprinting exit doors' },
  { minLevel: 45, pct: 45, hardnessPct: 265, title: 'Relentless Carnage', trapSummary: 'Hunting high-RPM buzzsaws' },
  { minLevel: 50, pct: 50, hardnessPct: 275, title: 'Finger-Breaking Hell', trapSummary: 'Flappy mid-air razor tunnels' },
  { minLevel: 55, pct: 55, hardnessPct: 290, title: 'Vertigo Nightmare', trapSummary: 'Merciless gravity-flip zones' },
  { minLevel: 59, pct: 59, hardnessPct: 300, title: 'Zero-Control Skid', trapSummary: 'Frictionless ice & forced auto-run' },
  { minLevel: 64, pct: 64, hardnessPct: 315, title: 'Infinite Loop Madness', trapSummary: 'Screen-edge wraparound traps' },
  { minLevel: 68, pct: 68, hardnessPct: 330, title: 'Heavy Artillery Crush', trapSummary: 'Bouncing wrecking spheres & crates' },
  { minLevel: 73, pct: 73, hardnessPct: 345, title: 'Trap-Rigged Puzzle Torture', trapSummary: 'Booby-trapped switches & pistons' },
  { minLevel: 77, pct: 77, hardnessPct: 360, title: 'Explosive Warzone', trapSummary: 'Directional cannons & live shells' },
  { minLevel: 82, pct: 82, hardnessPct: 380, title: 'Sensory Overload', trapSummary: 'Beat spikes & scrambled controls' },
  { minLevel: 86, pct: 86, hardnessPct: 400, title: 'Pixel-Perfect Execution', trapSummary: 'Razor corridors & closing walls' },
  { minLevel: 91, pct: 91, hardnessPct: 425, title: 'Motion-Sickness Slaughter', trapSummary: '180° room spins & freefall shafts' },
  { minLevel: 95, pct: 95, hardnessPct: 450, title: 'Mirror-Image Murder', trapSummary: 'Lethal shadow doppelgänger clones' },
  { minLevel: 100, pct: 100, hardnessPct: 500, title: 'Apocalyptic Rage-Quit', trapSummary: 'Glitch tears & multi-phase summit' },
];

/** Returns the exact hardness tier metadata for any 0-based level index (0..99). */
export function getHardnessTier(levelIndex: number): HardnessTier {
  const lvl = Math.max(1, Math.min(100, Math.floor(levelIndex) + 1));
  let active = HARDNESS_TIERS[0];
  for (let i = 0; i < HARDNESS_TIERS.length; i++) {
    if (lvl >= HARDNESS_TIERS[i].minLevel) {
      active = HARDNESS_TIERS[i];
    } else {
      break;
    }
  }
  return active;
}
