import { expect, it } from 'vitest';
import { gunFor } from './guns.ts';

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
  ['Bow', 'Longbow', 'rifle'],
  ['Shotgun', 'Pistol grip', 'shotgun'],
  [undefined, '', 'rifle'],
])('draws %s "%s" as a %s', (type, name, gun) => {
  expect(gunFor(type, name)).toBe(gun);
});
