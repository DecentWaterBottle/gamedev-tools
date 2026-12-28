import type { Rect } from './draw.ts';

/** Every drawing, in the order to offer them. */
export const GUNS = [
  { id: 'pistol', label: 'Pistol' },
  { id: 'revolver', label: 'Revolver' },
  { id: 'smg', label: 'SMG' },
  { id: 'shotgun', label: 'Shotgun' },
  { id: 'rifle', label: 'Rifle' },
  { id: 'battle-rifle', label: 'Battle rifle' },
  { id: 'bullpup', label: 'Bullpup' },
  { id: 'marksman', label: 'Marksman rifle' },
  { id: 'sniper', label: 'Sniper rifle' },
  { id: 'mg', label: 'Machine gun' },
  { id: 'grenade-launcher', label: 'Grenade launcher' },
  { id: 'rocket-launcher', label: 'Rocket launcher' },
  { id: 'bow', label: 'Bow' },
  { id: 'crossbow', label: 'Crossbow' },
  { id: 'energy', label: 'Energy rifle' },
] as const;

export type GunId = (typeof GUNS)[number]['id'];

/** Weapons that fire without a flash. */
export const FLASHLESS: ReadonlySet<GunId> = new Set(['bow', 'crossbow']);
/** Weapons that don't throw out a spent case. */
export const CASELESS: ReadonlySet<GunId> = new Set([
  'bow',
  'crossbow',
  'energy',
  'revolver',
  'grenade-launcher',
  'rocket-launcher',
]);

/** Distance from the middle of the shooter to the end of the barrel. */
export const MUZZLE: Readonly<Record<GunId, number>> = {
  pistol: 14,
  smg: 14,
  rifle: 19,
  shotgun: 19,
  marksman: 24,
  sniper: 25,
  mg: 22,
  revolver: 16,
  'battle-rifle': 20,
  bullpup: 18,
  'grenade-launcher': 20,
  'rocket-launcher': 25,
  bow: 20,
  crossbow: 20,
  energy: 19,
};

// The first match wins, so "submachine gun" has to come before "machine gun".
const NAMES: readonly (readonly [RegExp, GunId])[] = [
  [/shotgun|scatter/, 'shotgun'],
  [/\bsmgs?\b|sub-?\s?machine/, 'smg'],
  [/crossbow/, 'crossbow'],
  [/\b(long|short)?bows?\b/, 'bow'],
  [/grenade/, 'grenade-launcher'],
  [/rocket|missile|bazooka|\brpgs?\b/, 'rocket-launcher'],
  [/laser|plasma|energy|blaster|railgun/, 'energy'],
  [/revolver|magnum/, 'revolver'],
  [/pistol|sidearm|handgun/, 'pistol'],
  [/sniper|bolt/, 'sniper'],
  [/\bdmrs?\b|marksman/, 'marksman'],
  [/bullpup/, 'bullpup'],
  [/battle\s?rifle/, 'battle-rifle'],
  [/\b[lhg]?mgs?\b|machine\s?gun|minigun/, 'mg'],
];

interface Described {
  name: string;
  weapon: { archetype?: string | undefined; icon?: string | undefined };
}

/** The drawing chosen for a weapon, or one that suits it. */
export const gunOf = ({ name, weapon }: Described): GunId =>
  GUNS.find(({ id }) => id === weapon.icon)?.id ?? gunFor(weapon.archetype, name);

/** Picks a drawing from what people call the weapon. The type counts before the name. */
export function gunFor(type: string | undefined, name: string): GunId {
  for (const text of [type ?? '', name]) {
    const found = NAMES.find(([pattern]) => pattern.test(text.toLowerCase()));
    if (found) return found[1];
  }
  return 'rifle';
}

export interface GunColors {
  light: string;
  shade: string;
  grip: string;
}

const STEEL: GunColors = { light: '#c3c9d1', shade: '#7f8894', grip: '#1c1d22' };

/** Draws a gun pointing right. x is just in front of the shoulder and y is the barrel. */
export function drawGun(rect: Rect, x: number, y: number, gun: GunId, colors = STEEL) {
  const { light, shade, grip } = colors;
  const body = (length: number, barrel: number) => {
    rect(x - 2, y, 4, 2, grip);
    rect(x + 2, y - 1, length, 3, light);
    rect(x + 2, y + 1, length, 1, shade);
    rect(x + 2 + length, y, barrel, 1, shade);
  };
  switch (gun) {
    case 'pistol':
      rect(x + 5, y - 1, 8, 2, light);
      rect(x + 5, y + 1, 7, 1, shade);
      rect(x + 5, y + 2, 3, 4, grip);
      break;
    case 'smg':
      body(8, 3);
      rect(x + 7, y + 2, 2, 5, grip);
      rect(x + 4, y - 2, 2, 1, grip);
      break;
    case 'rifle':
      body(10, 6);
      rect(x + 6, y + 2, 2, 4, grip);
      rect(x + 5, y - 2, 3, 1, grip);
      break;
    case 'shotgun':
      rect(x - 2, y, 5, 3, grip);
      rect(x + 2, y - 1, 16, 2, light);
      rect(x + 2, y + 1, 13, 1, shade);
      rect(x + 9, y + 1, 5, 2, grip);
      break;
    case 'marksman':
      body(12, 9);
      rect(x + 6, y + 2, 2, 3, grip);
      rect(x + 4, y - 4, 7, 2, grip);
      rect(x + 6, y - 2, 1, 1, grip);
      rect(x + 10, y - 4, 1, 2, '#7fd4ff');
      break;
    case 'sniper':
      rect(x - 2, y, 5, 3, grip);
      rect(x + 2, y - 1, 10, 3, light);
      rect(x + 2, y + 1, 10, 1, shade);
      rect(x + 12, y, 10, 1, shade);
      rect(x + 21, y - 1, 3, 3, grip);
      rect(x + 3, y - 5, 10, 3, grip);
      rect(x + 5, y - 2, 1, 1, grip);
      rect(x + 10, y - 2, 1, 1, grip);
      rect(x + 12, y - 5, 1, 3, '#7fd4ff');
      break;
    case 'mg':
      rect(x - 2, y, 4, 3, grip);
      rect(x + 2, y - 2, 11, 4, light);
      rect(x + 2, y + 1, 11, 1, shade);
      rect(x + 13, y - 1, 8, 2, shade);
      rect(x + 5, y + 2, 6, 5, grip);
      rect(x + 17, y + 1, 1, 5, grip);
      rect(x + 19, y + 1, 1, 5, grip);
      break;
    case 'revolver':
      rect(x + 4, y - 1, 11, 2, light);
      rect(x + 10, y + 1, 4, 1, shade);
      rect(x + 6, y - 1, 4, 4, shade);
      rect(x + 3, y - 2, 1, 2, grip);
      rect(x + 3, y + 1, 3, 2, grip);
      rect(x + 2, y + 3, 3, 3, grip);
      break;
    case 'battle-rifle':
      body(9, 8);
      rect(x + 4, y + 2, 2, 3, grip);
      rect(x + 8, y + 2, 3, 2, grip);
      rect(x + 9, y + 4, 3, 2, grip);
      rect(x + 11, y + 6, 2, 1, grip);
      rect(x + 17, y - 2, 1, 2, grip);
      break;
    case 'bullpup':
      rect(x - 2, y - 1, 14, 4, light);
      rect(x - 2, y + 2, 14, 1, shade);
      rect(x + 12, y, 5, 1, shade);
      rect(x, y + 3, 3, 4, grip);
      rect(x + 7, y + 3, 2, 3, grip);
      rect(x + 3, y - 4, 7, 2, grip);
      rect(x + 4, y - 2, 1, 1, grip);
      rect(x + 8, y - 2, 1, 1, grip);
      break;
    case 'grenade-launcher':
      rect(x - 2, y, 6, 2, grip);
      rect(x + 10, y - 2, 9, 4, light);
      rect(x + 10, y + 1, 9, 1, shade);
      rect(x + 4, y - 3, 6, 7, light);
      rect(x + 4, y + 2, 6, 2, shade);
      rect(x + 6, y - 2, 1, 5, grip);
      rect(x + 8, y - 2, 1, 5, grip);
      rect(x + 3, y + 4, 2, 3, grip);
      rect(x + 13, y + 2, 2, 3, grip);
      break;
    case 'rocket-launcher':
      rect(x - 2, y - 3, 2, 6, grip);
      rect(x, y - 2, 18, 4, light);
      rect(x, y + 1, 18, 1, shade);
      rect(x + 18, y - 3, 3, 6, grip);
      rect(x + 21, y - 2, 2, 4, shade);
      rect(x + 23, y - 1, 1, 2, shade);
      rect(x + 5, y + 2, 2, 4, grip);
      rect(x + 11, y + 2, 2, 3, grip);
      rect(x + 7, y - 4, 4, 2, grip);
      break;
    case 'bow':
      rect(x + 7, y - 4, 1, 9, shade);
      rect(x + 7, y - 5, 3, 1, light);
      rect(x + 10, y - 4, 2, 2, light);
      rect(x + 12, y - 2, 2, 5, light);
      rect(x + 10, y + 3, 2, 2, light);
      rect(x + 7, y + 5, 3, 1, light);
      rect(x + 3, y, 15, 1, grip);
      rect(x + 2, y - 1, 2, 3, grip);
      rect(x + 17, y - 1, 1, 3, shade);
      rect(x + 18, y, 1, 1, shade);
      break;
    case 'crossbow':
      rect(x - 2, y, 6, 3, grip);
      rect(x + 3, y, 13, 2, light);
      rect(x + 3, y + 1, 13, 1, shade);
      rect(x + 6, y + 2, 2, 3, grip);
      rect(x + 7, y - 1, 11, 1, grip);
      rect(x + 18, y - 1, 1, 1, shade);
      rect(x + 12, y - 5, 2, 1, light);
      rect(x + 14, y - 4, 2, 9, light);
      rect(x + 12, y + 5, 2, 1, light);
      rect(x + 10, y - 4, 2, 1, shade);
      rect(x + 8, y - 3, 2, 1, shade);
      rect(x + 8, y + 3, 2, 1, shade);
      rect(x + 10, y + 4, 2, 1, shade);
      break;
    case 'energy':
      rect(x - 2, y, 4, 2, grip);
      rect(x + 2, y - 2, 10, 4, light);
      rect(x + 2, y + 1, 10, 1, shade);
      rect(x + 4, y - 1, 6, 1, '#7fd4ff');
      rect(x + 12, y - 1, 5, 2, shade);
      rect(x + 13, y - 2, 1, 4, grip);
      rect(x + 15, y - 2, 1, 4, grip);
      rect(x + 17, y - 1, 1, 2, '#7fd4ff');
      rect(x + 5, y + 2, 2, 4, grip);
      break;
  }
}
