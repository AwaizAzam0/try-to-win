import { buildHandcraftedStageVariant } from './handcraftedStages';
import { buildGeneratedLevel } from './levelGenerator';
import type { LevelDef } from './types';

export const STAGES_PER_LEVEL = 3;

/**
 * Picks a deterministic room archetype for Stage 2 or Stage 3 of a generated
 * level (Levels 12–98) that is guaranteed to differ from Stage 1 AND from the
 * other stage in the same level.
 */
function pickDistinctGeneratedArchetype(levelIndex: number, stageIdx: 1 | 2): number {
  const baseArch = levelIndex % 7;
  if (stageIdx === 1) {
    return (baseArch + 2 + (levelIndex % 2)) % 7;
  }
  return (baseArch + 4 + ((levelIndex + 1) % 2)) % 7;
}

/**
 * Deterministically builds Stage 1, Stage 2, or Stage 3 inside any level.
 * Every stage inside every level has a distinct terrain layout, hazard set, and
 * escalating difficulty—no two stages in the same level share the same map.
 */
export function buildLevelStage(base: LevelDef, stageIdx: number): LevelDef {
  const s = Math.max(0, Math.min(STAGES_PER_LEVEL - 1, Math.floor(stageIdx)));
  if (s === 0) return base;

  const stageNum = s as 1 | 2;

  // Hand-crafted levels (L1–L11 and milestone L99–L100) get bespoke distinct stage rooms
  const handcrafted = buildHandcraftedStageVariant(base, stageNum);
  if (handcrafted) {
    return handcrafted;
  }

  // Generated levels (L12–L98): each stage swaps to a completely different room archetype,
  // unique seed geometry, escalated speeds/traps, and fresh direction while keeping level theme/name
  const stageArch = pickDistinctGeneratedArchetype(base.index, stageNum);
  const generated = buildGeneratedLevel(base.index, stageNum, stageArch);
  return {
    ...generated,
    name: base.name,
    palette: base.palette,
    subtitle: `${generated.subtitle} (Stage ${s + 1}/3)`,
  };
}
