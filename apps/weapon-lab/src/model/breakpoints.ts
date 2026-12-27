import type { DamageModel, WeaponStats } from '@gamedev-tools/format';
import { damageSteps, type Target } from './damage.ts';
import { performance } from './performance.ts';

/** A stretch of range where the number of shots to kill stays the same. */
export interface RangeBand {
  fromMetres: number;
  toMetres: number;
  shotsToKill: number;
  timeToKillMs: number;
}

/** Splits 0 to `maxMetres` wherever the shots to kill change, checking every whole metre. */
export function rangeBands(
  model: DamageModel,
  weapon: WeaponStats,
  target: Omit<Target, 'metres'>,
  maxMetres: number,
): RangeBand[] {
  const bands: RangeBand[] = [];
  for (let metres = 0; metres <= maxMetres; metres++) {
    const { shotsToKill, timeToKillMs } = performance(model, weapon, { ...target, metres });
    const last = bands.at(-1);
    if (last?.shotsToKill === shotsToKill) last.toMetres = metres;
    else bands.push({ fromMetres: metres, toMetres: metres, shotsToKill, timeToKillMs });
  }
  return bands;
}

/**
 * The lowest damage stat that kills in this many shots. Infinity when no amount is enough,
 * because nothing gets through. Round up, not to the nearest, when showing it.
 */
export function damageNeeded(
  model: DamageModel,
  weapon: WeaponStats,
  target: Target,
  shots: number,
): number {
  const { falloff, bodyPart, armour, projectiles } = damageSteps(model, weapon, target);
  return model.targetHealth / (shots * falloff * bodyPart * armour * projectiles);
}
