import type { LevelDef, SawDef, SpikeDef, TriggerAction, TriggerDef } from './types';

export const STAGES_PER_LEVEL = 3;

/**
 * Deterministically builds Stage 1, Stage 2, or Stage 3 inside any level.
 * Every level contains 3 playable sub-levels and awards up to 3 stars (1 per stage).
 */
export function buildLevelStage(base: LevelDef, stageIdx: number): LevelDef {
  const s = Math.max(0, Math.min(STAGES_PER_LEVEL - 1, Math.floor(stageIdx)));
  if (s === 0) return base;

  // Special celebratory message levels (Levels 99 & 100) get calm multi-stage messages
  if (base.isSpecial) {
    const suffix = s === 1 ? 'PART 2/3' : 'PART 3/3';
    const message = base.message
      ? {
          title: `${base.index === 98 ? 'LEVEL 99' : 'LEVEL 100'} · ${suffix}`,
          body:
            base.index === 98
              ? s === 1
                ? 'Halfway through the hall of legends. Grab star 2!'
                : 'Final star of Level 99. Level 100 awaits ahead!'
              : s === 1
                ? 'One more climb toward the summit crown. Star 2 ahead!'
                : 'Final step to Hilltop Champion status. Step through the door!',
        }
      : undefined;

    return {
      ...base,
      message,
      tiles: base.tiles.map((t) => ({ ...t })),
      saws: base.saws.map((sw) => ({ ...sw })),
      spikes: base.spikes.map((sp) => ({ ...sp })),
      doors: base.doors.map((d) => ({ ...d })),
      triggers: base.triggers.map((tr) => ({ ...tr, actions: [...tr.actions] })),
    };
  }

  // Easy warmup levels (Levels 1 & 2): Stage 2 & 3 add gentle visible hops (never unfair)
  if (base.difficultyLabel === 'EASY') {
    const extraSpikes: SpikeDef[] = [];
    if (base.index === 0) {
      // Level 1: Warm Up — S2 adds one small visible spike before door; S3 adds a second tiny hop
      if (s >= 1) {
        extraSpikes.push({ id: 'stg-easy-1', x: 520, y: 326, w: 28, h: 18, dir: 'up' });
      }
      if (s >= 2) {
        extraSpikes.push({ id: 'stg-easy-2', x: 215, y: 326, w: 28, h: 18, dir: 'up' });
      }
    } else if (base.index === 1) {
      // Level 2: Simple Step — S2 adds one small visible spike on right landing; S3 adds one on start
      if (s >= 1) {
        extraSpikes.push({ id: 'stg-easy-2a', x: 580, y: 268, w: 28, h: 18, dir: 'up' });
      }
      if (s >= 2) {
        extraSpikes.push({ id: 'stg-easy-2b', x: 196, y: 326, w: 28, h: 18, dir: 'up' });
      }
    }
    return {
      ...base,
      subtitle: `${base.subtitle} (Stage ${s + 1}/3)`,
      tiles: base.tiles.map((t) => ({ ...t })),
      saws: base.saws.map((sw) => ({ ...sw })),
      spikes: [...base.spikes.map((sp) => ({ ...sp })), ...extraSpikes],
      doors: base.doors.map((d) => ({ ...d })),
      triggers: base.triggers.map((tr) => ({ ...tr, actions: [...tr.actions] })),
    };
  }

  // Brutal levels (L3–L98): escalate trap speed, shorten drop delays, and add stage-exclusive saws/spikes
  const speedMul = s === 1 ? 1.22 : 1.44;
  const delayMul = s === 1 ? 0.78 : 0.6;
  const spinMul = s === 1 ? 1.25 : 1.5;

  const scaleAction = (a: TriggerAction): TriggerAction => {
    if (a.type === 'moveSaw') {
      return {
        ...a,
        speed: a.speed ? Math.round(a.speed * speedMul) : undefined,
        delay: a.delay !== undefined ? Number(Math.max(0.02, a.delay * delayMul).toFixed(2)) : undefined,
      };
    }
    if (a.type === 'chaseSaw') {
      return {
        ...a,
        speed: Math.round(a.speed * (s === 1 ? 1.15 : 1.28)),
        delay: a.delay !== undefined ? Number(Math.max(0.04, a.delay * delayMul).toFixed(2)) : undefined,
      };
    }
    if (a.type === 'moveSpike') {
      return {
        ...a,
        speed: a.speed ? Math.round(a.speed * speedMul) : undefined,
        delay: a.delay !== undefined ? Number(Math.max(0.02, a.delay * delayMul).toFixed(2)) : undefined,
      };
    }
    if (a.type === 'dropTile' || a.type === 'moveTile' || a.type === 'popSpike') {
      return {
        ...a,
        delay: a.delay !== undefined ? Number(Math.max(0.02, a.delay * delayMul).toFixed(2)) : undefined,
      };
    }
    return { ...a };
  };

  const saws: SawDef[] = base.saws.map((sw) => ({
    ...sw,
    spinSpeed: (sw.spinSpeed ?? 7) * spinMul,
    patrol: sw.patrol
      ? { ...sw.patrol, speed: Number((sw.patrol.speed * (s === 1 ? 1.18 : 1.36)).toFixed(2)) }
      : undefined,
    pulse: sw.pulse
      ? { ...sw.pulse, speed: Number((sw.pulse.speed * (s === 1 ? 1.18 : 1.34)).toFixed(2)) }
      : undefined,
  }));

  const spikes: SpikeDef[] = base.spikes.map((sp) => ({ ...sp }));
  const triggers: TriggerDef[] = base.triggers.map((tr) => ({
    ...tr,
    actions: tr.actions.map(scaleAction),
  }));

  // Helper to ensure an added ambient hazard stays well clear of spawn, doors, tiles & saws
  const isSafeAirspace = (cx: number, cy: number, radius: number, pad = 95): boolean => {
    const dSpawn = Math.hypot(cx - (base.spawn.x + 8), cy - (base.spawn.y + 13));
    if (dSpawn < pad) return false;
    for (const d of base.doors) {
      const dd = Math.hypot(cx - (d.x + d.w / 2), cy - (d.y + d.h / 2));
      if (dd < pad) return false;
    }
    const clearance = radius + 24;
    for (const t of base.tiles) {
      if (t.kind === 'hidden') continue;
      if (
        cx + clearance > t.x &&
        cx - clearance < t.x + t.w &&
        cy + clearance > t.y &&
        cy - clearance < t.y + t.h
      ) {
        return false;
      }
    }
    for (const sw of base.saws) {
      if (Math.hypot(cx - sw.x, cy - sw.y) < radius + sw.r + 36) return false;
    }
    return true;
  };

  // Add an extra overhead patrolling micro-saw on Stage 2 and Stage 3 (when airspace is open)
  const extraSawX = 360 + ((base.index * 37) % 140);
  const extraSawY = s === 1 ? 84 : 76;
  const extraSawR = s === 1 ? 14 : 16;
  if (isSafeAirspace(extraSawX, extraSawY, extraSawR, 105) && saws.length < 14) {
    saws.push({
      id: `stg-saw-${s}`,
      x: extraSawX,
      y: extraSawY,
      r: extraSawR,
      patrol: {
        dx: s === 1 ? 75 : 110,
        dy: s === 1 ? 12 : 24,
        speed: s === 1 ? 2.4 : 3.4,
      },
      spinSpeed: s === 1 ? 10 : -13,
    });
  }

  // On Stage 3, add a second low-threat sneaky hovering air spike far from spawn/doors/tiles
  if (s === 2) {
    const airX = 280 + ((base.index * 53) % 210);
    const airY = 148;
    if (isSafeAirspace(airX + 16, airY + 8, 22, 110)) {
      spikes.push({
        id: 'stg-air-sp',
        x: airX,
        y: airY,
        w: 32,
        h: 15,
        dir: 'up',
        hidden: true,
      });
      triggers.push({
        id: 'tr-stg-air',
        zone: { x: airX - 30, y: 120, w: 96, h: 240 },
        actions: [{ type: 'popSpike', id: 'stg-air-sp', delay: 0.08 }],
      });
    }
  }

  return {
    ...base,
    subtitle: `${base.subtitle} (Stage ${s + 1}/3)`,
    tiles: base.tiles.map((t) => ({ ...t })),
    saws,
    spikes,
    doors: base.doors.map((d) => ({ ...d })),
    buttons: base.buttons ? base.buttons.map((b) => ({ ...b })) : undefined,
    triggers,
  };
}
