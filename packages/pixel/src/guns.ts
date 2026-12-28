import type { Rect } from './draw.ts';

export type GunId = 'pistol' | 'smg' | 'rifle' | 'shotgun' | 'marksman' | 'sniper' | 'mg';

/** Distance from the middle of the shooter to the end of the barrel. */
export const MUZZLE: Readonly<Record<GunId, number>> = {
  pistol: 14,
  smg: 14,
  rifle: 19,
  shotgun: 19,
  marksman: 24,
  sniper: 25,
  mg: 22,
};

// The first match wins, so "submachine gun" has to come before "machine gun".
const NAMES: readonly (readonly [RegExp, GunId])[] = [
  [/shotgun|scatter/, 'shotgun'],
  [/\bsmgs?\b|sub-?\s?machine/, 'smg'],
  [/pistol|revolver|sidearm|handgun/, 'pistol'],
  [/sniper|bolt/, 'sniper'],
  [/\bdmrs?\b|marksman/, 'marksman'],
  [/\b[lhg]?mgs?\b|machine\s?gun|minigun/, 'mg'],
];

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
  }
}
