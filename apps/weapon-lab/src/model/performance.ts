import type { DamageModel, WeaponStats } from '@gamedev-tools/format';
import { damageSteps, type Target } from './damage.ts';

/** How a weapon does against a target. Every shot is assumed to hit. */
export interface Performance {
  damagePerShot: number;
  /** Infinity when the weapon can't kill the target. */
  shotsToKill: number;
  /** From the first shot, reloads included. Infinity when the weapon can't kill the target. */
  timeToKillMs: number;
  /** Average over a full magazine and its reload. */
  damagePerSecond: number;
}

const shotGapMs = (weapon: WeaponStats) => 60_000 / weapon.fireRateRpm;

/** Time from the last shot of a magazine to the first of the next. */
const reloadGapMs = (weapon: WeaponStats) =>
  Math.max(shotGapMs(weapon), weapon.reloadSeconds * 1000);

/** When a shot is fired, counting from 1. The first is at 0 ms. */
export function shotTimeMs(weapon: WeaponStats, shot: number): number {
  if (shot === Infinity) return Infinity;
  const gaps = shot - 1;
  const reloads = Math.floor(gaps / weapon.magazineSize);
  return (gaps - reloads) * shotGapMs(weapon) + reloads * reloadGapMs(weapon);
}

function shotsToKill(health: number, damagePerShot: number): number {
  if (damagePerShot <= 0) return Infinity;
  // Rounding errors must not add a shot when the damage divides the health exactly.
  return Math.max(1, Math.ceil((health / damagePerShot) * (1 - 1e-12)));
}

export function performance(model: DamageModel, weapon: WeaponStats, target: Target): Performance {
  const damagePerShot = damageSteps(model, weapon, target).perShot;
  const shots = shotsToKill(model.targetHealth, damagePerShot);
  const magazineMs = (weapon.magazineSize - 1) * shotGapMs(weapon) + reloadGapMs(weapon);
  return {
    damagePerShot,
    shotsToKill: shots,
    timeToKillMs: shotTimeMs(weapon, shots),
    damagePerSecond: (damagePerShot * weapon.magazineSize * 1000) / magazineMs,
  };
}
