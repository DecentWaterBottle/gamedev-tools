import type { WeaponStats } from '@gamedev-tools/format';
import { shotTimeMs, type Performance } from './performance.ts';

/** A weapon shooting until its target goes down, ready to be animated. */
export interface FightAttack {
  /** When to show a shot, in ms. */
  shotTimes: number[];
  /** Damage of one shot. */
  damage: number;
  /** Health lost for each time in `shotTimes`. */
  perHit: number;
  /** Whether the last shot takes the target down. */
  kills: boolean;
}

/** More than this only slows the animation down. */
const MOST_SHOTS = 300;

/** The shots a weapon fires in the time given. */
export function attackUntil(weapon: WeaponStats, result: Performance, endMs: number): FightAttack {
  const damage = result.damagePerShot;
  const kills = result.timeToKillMs <= endMs;
  if (!kills) {
    const shotTimes: number[] = [];
    for (let shot = 1; shot <= MOST_SHOTS; shot++) {
      const time = shotTimeMs(weapon, shot);
      if (time > endMs) break;
      shotTimes.push(time);
    }
    return { shotTimes, damage, perHit: damage, kills };
  }
  // With very many shots, each one shown stands for several. The last one is always the kill.
  const shots = result.shotsToKill;
  const each = Math.ceil(shots / MOST_SHOTS);
  const shown = Math.ceil(shots / each);
  const shotTimes = Array.from({ length: shown }, (_, i) =>
    shotTimeMs(weapon, i === shown - 1 ? shots : i * each + 1),
  );
  return { shotTimes, damage, perHit: damage * each, kills };
}

const LONGEST_MS = 10_000;
const NO_KILL_MS = 1500;

/** When the fight is over: the last kill, leaving out weapons that take far too long. */
export function fightEndMs(killTimes: readonly number[]): number {
  const kills = killTimes.filter((time) => time <= LONGEST_MS);
  return kills.length === 0 ? NO_KILL_MS : Math.max(...kills);
}
