import { expect, it } from 'vitest';
import { drawGun, gunFor, gunOf, GUNS, MUZZLE } from './guns.ts';

it.each([
  ['Assault rifle', 'Carbine', 'rifle'],
  ['SMG', 'Compact SMG', 'smg'],
  ['Submachine gun', 'Vector', 'smg'],
  ['Machine gun', 'Light MG', 'mg'],
  [undefined, 'LMG', 'mg'],
  ['DMR', 'Marksman Rifle', 'marksman'],
  ['Sidearm', 'New Pistol', 'pistol'],
  ['Sniper rifle', 'New Sniper', 'sniper'],
  ['Shotgun', 'Pump Shotgun', 'shotgun'],
  ['Bow', 'Longbow', 'bow'],
  ['Shotgun', 'Pistol grip', 'shotgun'],
  ['Crossbow', 'Hunter', 'crossbow'],
  ['Sidearm', 'Revolver', 'pistol'],
  [undefined, 'Rocket Launcher', 'rocket-launcher'],
  ['Launcher', 'Grenade Launcher', 'grenade-launcher'],
  ['Grenade launcher', 'M79', 'grenade-launcher'],
  ['Rifle', 'Elbow', 'rifle'],
  [undefined, '', 'rifle'],
])('draws %s "%s" as a %s', (type, name, gun) => {
  expect(gunFor(type, name)).toBe(gun);
});

it('uses the chosen drawing, unless there is no such drawing', () => {
  const weapon = { archetype: 'SMG' };
  expect(gunOf({ name: 'Vector', weapon })).toBe('smg');
  expect(gunOf({ name: 'Vector', weapon: { ...weapon, icon: 'bow' } })).toBe('bow');
  expect(gunOf({ name: 'Vector', weapon: { ...weapon, icon: 'trebuchet' } })).toBe('smg');
});

it.each(GUNS)('fits $label in the icon, with shots leaving from its end', ({ id }) => {
  const right: number[] = [];
  drawGun(
    (x, y, width, height) => {
      expect(x).toBeGreaterThanOrEqual(-2);
      expect(x + width).toBeLessThanOrEqual(24);
      expect(y).toBeGreaterThanOrEqual(-5);
      expect(y + height).toBeLessThanOrEqual(8);
      right.push(x + width);
    },
    0,
    0,
    id,
  );
  // The shooter holds it one pixel further on.
  expect(MUZZLE[id] - 1 - Math.max(...right)).toBeOneOf([-1, 0]);
});
