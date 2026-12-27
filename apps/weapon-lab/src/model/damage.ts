import type { ArmourClass, BodyPart, DamageModel, WeaponStats } from '@gamedev-tools/format';
import { curveAt } from './curve.ts';

/** What is being shot, and from how far. */
export interface Target {
  metres: number;
  bodyPart: BodyPart;
  /** null for no armour. */
  armour: ArmourClass | null;
}

/** Each step between a weapon's damage stat and the damage of one shot. */
export interface DamageSteps {
  falloff: number;
  bodyPart: number;
  /** 1 when armour doesn't cover the body part. */
  armour: number;
  projectiles: number;
  /** Damage of one shot, with every projectile hitting. */
  perShot: number;
}

/** Share of a shot that gets through armour, from 0 to 1. */
export const shareThrough = (model: DamageModel, weapon: WeaponStats, armour: ArmourClass) =>
  curveAt(model.penetrationCurve, weapon.penetration - armour.rating);

function armourMultiplier(model: DamageModel, weapon: WeaponStats, target: Target): number {
  const { armour, bodyPart } = target;
  if (!armour?.protects.includes(bodyPart.id)) return 1;
  return 1 - armour.damageReduction * (1 - shareThrough(model, weapon, armour));
}

export function damageSteps(model: DamageModel, weapon: WeaponStats, target: Target): DamageSteps {
  const override = weapon.bodyPartOverrides?.find((o) => o.bodyPartId === target.bodyPart.id);
  const falloff = curveAt(weapon.falloff, target.metres);
  const bodyPart = (override ?? target.bodyPart).multiplier;
  const armour = armourMultiplier(model, weapon, target);
  const projectiles = weapon.projectilesPerShot ?? 1;
  return {
    falloff,
    bodyPart,
    armour,
    projectiles,
    perShot: weapon.damage * falloff * bodyPart * armour * projectiles,
  };
}
