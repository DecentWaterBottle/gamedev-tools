import { DamageModel, Item } from '@gamedev-tools/format';
import example from '@gamedev-tools/format/example.json';
import { performance, shotTimeMs } from '@gamedev-tools/weapon-lab/model';

const model = DamageModel.parse(example.damageModel);
const [torso] = model.bodyParts.filter((part) => part.id === 'torso');
const [light] = model.armourClasses.filter((armour) => armour.id === 'light');

function sampleWeapon(id: string) {
  const { name, weapon } = Item.parse(example.items.find((item) => item.id === id));
  if (!weapon) throw new Error(`${id} is not a weapon`);
  return { id, name, stats: weapon };
}

export const FIGHTERS = ['compact-smg', 'carbine', 'marksman'].map(sampleWeapon);
export type Fighter = (typeof FIGHTERS)[number];

export interface Attack {
  /** When each shot is fired, in ms. The last one kills. */
  shotTimes: number[];
  damage: number;
  killMs: number;
}

/** How a weapon does against light armour, using the same calculations as Weapon Lab. */
export function attack(fighter: Fighter, metres: number, damage = fighter.stats.damage): Attack {
  if (!torso || !light) throw new Error('The example project has changed');
  const stats = { ...fighter.stats, damage };
  const result = performance(model, stats, { metres, bodyPart: torso, armour: light });
  return {
    shotTimes: Array.from({ length: result.shotsToKill }, (_, i) => shotTimeMs(stats, i + 1)),
    damage: result.damagePerShot,
    killMs: result.timeToKillMs,
  };
}

export const HEALTH = model.targetHealth;
