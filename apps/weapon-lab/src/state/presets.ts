import { ItemId, WeaponStats } from '@gamedev-tools/format';
import type { Weapon } from './lab.ts';

export interface Preset {
  label: string;
  weapon: Weapon;
}

function preset(
  label: string,
  name: string,
  archetype: string,
  stats: Omit<WeaponStats, 'archetype' | 'falloff'>,
  falloff: [metres: number, multiplier: number][],
): Preset {
  const points = falloff.map(([x, y]) => ({ x, y }));
  const weapon = WeaponStats.parse({
    archetype,
    ...stats,
    falloff: { interpolation: 'linear', points },
  });
  return { label, weapon: { id: ItemId.parse('preset'), name, weapon } };
}

export const PRESETS: readonly Preset[] = [
  preset(
    'Pistol',
    'New Pistol',
    'Sidearm',
    { damage: 28, fireRateRpm: 380, magazineSize: 15, reloadSeconds: 1.6, penetration: 18 },
    [
      [0, 1],
      [15, 1],
      [50, 0.5],
    ],
  ),
  preset(
    'Submachine gun',
    'New SMG',
    'SMG',
    { damage: 25, fireRateRpm: 900, magazineSize: 30, reloadSeconds: 2, penetration: 24 },
    [
      [0, 1],
      [15, 1],
      [55, 0.5],
    ],
  ),
  preset(
    'Assault rifle',
    'New Rifle',
    'Assault rifle',
    { damage: 34, fireRateRpm: 680, magazineSize: 30, reloadSeconds: 2.4, penetration: 35 },
    [
      [0, 1],
      [30, 1],
      [80, 0.7],
    ],
  ),
  preset(
    'Shotgun',
    'New Shotgun',
    'Shotgun',
    {
      damage: 13,
      projectilesPerShot: 8,
      fireRateRpm: 80,
      magazineSize: 7,
      reloadSeconds: 3.5,
      penetration: 10,
    },
    [
      [0, 1],
      [8, 1],
      [25, 0.3],
    ],
  ),
  preset(
    'Marksman rifle',
    'New DMR',
    'DMR',
    { damage: 60, fireRateRpm: 200, magazineSize: 12, reloadSeconds: 2.8, penetration: 50 },
    [
      [0, 1],
      [60, 1],
      [100, 0.9],
    ],
  ),
  preset(
    'Sniper rifle',
    'New Sniper',
    'Sniper',
    { damage: 115, fireRateRpm: 45, magazineSize: 5, reloadSeconds: 3.4, penetration: 65 },
    [
      [0, 1],
      [100, 1],
    ],
  ),
];
