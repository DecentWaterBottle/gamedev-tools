import {
  DamageModel,
  WeaponStats,
  type ArmourClass,
  type BodyPart,
  type Curve,
} from '@gamedev-tools/format';
import { describe, expect, it } from 'vitest';
import {
  curveAt,
  damageNeeded,
  damageSteps,
  performance,
  rangeBands,
  shareThrough,
  shotTimeMs,
  type Target,
} from './index.ts';

const curve = (interpolation: Curve['interpolation'], ...points: [number, number][]): Curve => ({
  interpolation,
  points: points.map(([x, y]) => ({ x, y })),
});

const model = DamageModel.parse({
  targetHealth: 100,
  bodyParts: [
    { id: 'head', name: 'Head', multiplier: 2 },
    { id: 'torso', name: 'Torso', multiplier: 1 },
  ],
  armourClasses: [
    { id: 'heavy', name: 'Heavy', rating: 40, damageReduction: 0.6, protects: ['torso'] },
    { id: 'plate', name: 'Plate', rating: 90, damageReduction: 1, protects: ['torso'] },
  ],
  penetrationCurve: curve('linear', [-20, 0], [0, 0.5], [20, 1]),
});
const [head, torso] = model.bodyParts as [BodyPart, BodyPart];
const [heavy, plate] = model.armourClasses as [ArmourClass, ArmourClass];

const carbine = WeaponStats.parse({
  damage: 34,
  fireRateRpm: 700,
  magazineSize: 30,
  reloadSeconds: 2.4,
  penetration: 35,
  falloff: curve('linear', [0, 1], [30, 1], [80, 0.7]),
});
const weapon = (changes: Partial<WeaponStats>): WeaponStats => ({ ...carbine, ...changes });

/** 10 shots a second and no falloff, so the times are easy to check by hand. */
const simple = weapon({ damage: 10, fireRateRpm: 600, falloff: curve('linear', [0, 1]) });

const at = (metres: number, changes: Partial<Target> = {}): Target => ({
  metres,
  bodyPart: torso,
  armour: null,
  ...changes,
});

describe('curveAt', () => {
  const points: [number, number][] = [
    [10, 1],
    [20, 0.5],
    [40, 0],
  ];

  it.each([
    [0, 1],
    [10, 1],
    [15, 0.75],
    [20, 0.5],
    [30, 0.25],
    [40, 0],
    [99, 0],
  ])('linear at %d is %d', (x, y) => {
    expect(curveAt(curve('linear', ...points), x)).toBeCloseTo(y);
  });

  it.each([
    [0, 1],
    [19.9, 1],
    [20, 0.5],
    [39.9, 0.5],
    [40, 0],
  ])('step at %d is %d', (x, y) => {
    expect(curveAt(curve('step', ...points), x)).toBe(y);
  });

  it('is flat with one point', () => {
    expect(curveAt(curve('linear', [10, 0.4]), 0)).toBe(0.4);
    expect(curveAt(curve('linear', [10, 0.4]), 50)).toBe(0.4);
  });
});

describe('damage', () => {
  it('works through the carbine against heavy armour at 50 m', () => {
    const steps = damageSteps(model, carbine, at(50, { armour: heavy }));
    expect(steps.falloff).toBeCloseTo(0.88);
    expect(steps.bodyPart).toBe(1);
    expect(shareThrough(model, carbine, heavy)).toBeCloseTo(0.375);
    expect(steps.armour).toBeCloseTo(0.625);
    expect(steps.perShot).toBeCloseTo(18.7);
  });

  it('ignores armour that does not cover the body part', () => {
    const steps = damageSteps(model, carbine, at(0, { bodyPart: head, armour: heavy }));
    expect(steps).toMatchObject({ bodyPart: 2, armour: 1, perShot: 68 });
  });

  it("uses the weapon's own multiplier when it has one", () => {
    const sniper = weapon({ bodyPartOverrides: [{ bodyPartId: head.id, multiplier: 3 }] });
    expect(damageSteps(model, sniper, at(0, { bodyPart: head })).bodyPart).toBe(3);
    expect(damageSteps(model, sniper, at(0)).bodyPart).toBe(1);
  });

  it('counts every pellet', () => {
    const shotgun = weapon({ damage: 14, projectilesPerShot: 8 });
    expect(damageSteps(model, shotgun, at(0)).perShot).toBe(112);
  });
});

describe('performance', () => {
  it('kills in 6 shots and 429 ms with the carbine against heavy armour at 50 m', () => {
    const result = performance(model, carbine, at(50, { armour: heavy }));
    expect(result.shotsToKill).toBe(6);
    expect(result.timeToKillMs).toBeCloseTo(428.57, 2);
  });

  it('takes no time when one shot kills', () => {
    const result = performance(model, weapon({ damage: 500 }), at(0));
    expect(result).toMatchObject({ shotsToKill: 1, timeToKillMs: 0 });
  });

  it.each([
    [100, 10, 10],
    [100, 9.99, 11],
    [0.3, 0.1, 3],
    [1.1, 0.1, 11],
    [100, 100 / 3, 3],
  ])('%d health at %d damage takes %d shots', (targetHealth, damage, shots) => {
    const result = performance({ ...model, targetHealth }, { ...simple, damage }, at(0));
    expect(result.shotsToKill).toBe(shots);
  });

  it.each([
    ['armour stops everything', carbine, at(0, { armour: plate })],
    ['the weapon does no damage', weapon({ damage: 0 }), at(0)],
    ['falloff reaches zero', weapon({ falloff: curve('linear', [0, 1], [10, 0]) }), at(20)],
  ])('never kills when %s', (_, gun, target) => {
    expect(performance(model, gun, target)).toEqual({
      damagePerShot: 0,
      shotsToKill: Infinity,
      timeToKillMs: Infinity,
      damagePerSecond: 0,
    });
  });

  it('averages damage per second over the magazine and its reload', () => {
    // 4 shots: 3 gaps of 100 ms, then a 700 ms reload.
    const gun = { ...simple, magazineSize: 4, reloadSeconds: 0.7 };
    expect(performance(model, gun, at(0)).damagePerSecond).toBeCloseTo(40);
  });
});

describe('shotTimeMs', () => {
  const gun = { ...simple, magazineSize: 3, reloadSeconds: 2 };

  it('adds a reload after each magazine', () => {
    const times = [1, 2, 3, 4, 5, 6, 7].map((shot) => shotTimeMs(gun, shot));
    expect(times).toEqual([0, 100, 200, 2200, 2300, 2400, 4400]);
  });

  it('never fires faster than the fire rate, however short the reload', () => {
    expect(shotTimeMs({ ...gun, reloadSeconds: 0 }, 4)).toBe(300);
  });

  it('reloads after every shot with a magazine of one', () => {
    expect(shotTimeMs({ ...gun, magazineSize: 1 }, 3)).toBe(4000);
  });
});

describe('rangeBands', () => {
  it('splits the range where the shots to kill change', () => {
    const bands = rangeBands(model, carbine, at(0), 100);
    expect(bands.map((b) => [b.fromMetres, b.toMetres, b.shotsToKill])).toEqual([
      [0, 33, 3],
      [34, 74, 4],
      [75, 100, 5],
    ]);
    expect(bands[0]?.timeToKillMs).toBeCloseTo(171.43, 2);
  });

  it('includes ranges where the weapon cannot kill', () => {
    const gun = weapon({ damage: 100, falloff: curve('step', [0, 1], [10, 0]) });
    expect(rangeBands(model, gun, at(0), 20)).toEqual([
      { fromMetres: 0, toMetres: 9, shotsToKill: 1, timeToKillMs: 0 },
      { fromMetres: 10, toMetres: 20, shotsToKill: Infinity, timeToKillMs: Infinity },
    ]);
  });
});

describe('damageNeeded', () => {
  it.each([1, 2, 3, 7, 11, 40])('is just enough to kill in %d shots', (shots) => {
    const target = at(50, { armour: heavy });
    const damage = damageNeeded(model, carbine, target, shots);
    const shotsWith = (d: number) => performance(model, weapon({ damage: d }), target).shotsToKill;
    expect(shotsWith(damage)).toBe(shots);
    expect(shotsWith(damage * 0.999)).toBe(shots + 1);
  });

  it('does not depend on the current damage', () => {
    expect(damageNeeded(model, weapon({ damage: 0 }), at(0), 4)).toBe(25);
  });

  it('is infinite when nothing gets through', () => {
    expect(damageNeeded(model, carbine, at(0, { armour: plate }), 3)).toBe(Infinity);
  });
});
