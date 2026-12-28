import { DamageModel, Item } from '@gamedev-tools/format';
import example from '@gamedev-tools/format/example.json';
import { gunFor, type Attack, type Fight } from '@gamedev-tools/pixel';
import { attackUntil, performance } from '@gamedev-tools/weapon-lab/model';

const model = DamageModel.parse(example.damageModel);
const [torso] = model.bodyParts.filter((part) => part.id === 'torso');
const [light] = model.armourClasses.filter((armour) => armour.id === 'light');

function sampleWeapon(id: string) {
  const { name, weapon } = Item.parse(example.items.find((item) => item.id === id));
  if (!weapon) throw new Error(`${id} is not a weapon`);
  return { id, name, gun: gunFor(weapon.archetype, name), stats: weapon };
}

export const FIGHTERS = ['compact-smg', 'carbine', 'marksman'].map(sampleWeapon);
export type Fighter = (typeof FIGHTERS)[number];

const LONGEST_MS = 10_000;

/** How a weapon does against light armour, using the same calculations as Weapon Lab. */
export function attack(
  fighter: Fighter,
  metres: number,
  damage = fighter.stats.damage,
): Attack & { killMs: number } {
  if (!torso || !light) throw new Error('The example project has changed');
  const stats = { ...fighter.stats, damage };
  const result = performance(model, stats, { metres, bodyPart: torso, armour: light });
  return { ...attackUntil(stats, result, LONGEST_MS), killMs: result.timeToKillMs };
}

export const fightAt = (metres: number, fighters: readonly Fighter[] = FIGHTERS): Fight => ({
  metres,
  maxMetres: 100,
  posts: [25, 50, 75, 100],
  health: model.targetHealth,
  endMs: LONGEST_MS,
  lanes: fighters.map((fighter) => ({
    gun: fighter.gun,
    pellets: 1,
    attack: attack(fighter, metres),
  })),
});
