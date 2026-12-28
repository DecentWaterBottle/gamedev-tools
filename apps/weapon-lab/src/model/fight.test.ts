import { DamageModel, WeaponStats } from '@gamedev-tools/format';
import example from '@gamedev-tools/format/example.json';
import { describe, expect, it } from 'vitest';
import { attackUntil, fightEndMs } from './fight.ts';
import { performance } from './performance.ts';

const model = DamageModel.parse(example.damageModel);
const [bodyPart] = model.bodyParts;
if (!bodyPart) throw new Error('No body parts');
const target = { metres: 0, bodyPart: { ...bodyPart, multiplier: 1 }, armour: null };

function attack(changes: Partial<WeaponStats>, endMs = 10_000) {
  const weapon = WeaponStats.parse({
    damage: 30,
    fireRateRpm: 600,
    magazineSize: 30,
    reloadSeconds: 2,
    penetration: 0,
    falloff: { interpolation: 'linear', points: [{ x: 0, y: 1 }] },
    ...changes,
  });
  return attackUntil(weapon, performance(model, weapon, target), endMs);
}

describe('attackUntil', () => {
  it('has one time for each shot', () => {
    expect(attack({})).toEqual({
      shotTimes: [0, 100, 200, 300],
      damage: 30,
      perHit: 30,
      kills: true,
    });
  });

  it('includes reloads', () => {
    expect(attack({ magazineSize: 2 }).shotTimes).toEqual([0, 100, 2100, 2200]);
  });

  it('groups very many shots, and still ends on the kill', () => {
    const { shotTimes, perHit, kills } = attack({
      damage: 0.1,
      fireRateRpm: 60_000,
      magazineSize: 5000,
    });
    expect(shotTimes.length).toBeLessThanOrEqual(300);
    expect(shotTimes.at(-1)).toBe(999);
    expect(shotTimes.length * perHit).toBeGreaterThanOrEqual(100);
    expect((shotTimes.length - 1) * perHit).toBeLessThan(100);
    expect(kills).toBe(true);
  });

  it('stops at the end when the target survives', () => {
    expect(attack({ damage: 0 }, 250)).toMatchObject({ shotTimes: [0, 100, 200], kills: false });
    expect(attack({ damage: 1 }, 250)).toMatchObject({ shotTimes: [0, 100, 200], kills: false });
  });
});

it.each([
  [[257, 379], 379],
  [[257, Infinity], 257],
  [[5000, 20_000], 5000],
  [[Infinity], 1500],
  [[], 1500],
])('ends a fight with kills at %j ms at %d ms', (times, endMs) => {
  expect(fightEndMs(times)).toBe(endMs);
});
