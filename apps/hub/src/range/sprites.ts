import type { Rect } from './draw.ts';

const STEEL = '#c3c9d1';
const STEEL_DARK = '#7f8894';
const DARK = '#1c1d22';
const SKIN = '#e9b48c';
const CLOTH = '#6f7a5b';
const CLOTH_DARK = '#4e5740';

export type GunId = 'compact-smg' | 'carbine' | 'marksman';

/** Distance from the middle of the shooter to the end of the barrel. */
export const MUZZLE: Readonly<Record<string, number>> = {
  'compact-smg': 14,
  carbine: 19,
  marksman: 24,
};

/** A shooter facing right. x is the middle and y is the ground. */
export function drawShooter(
  rect: Rect,
  x: number,
  y: number,
  gun: string,
  color: string,
  recoil: number,
) {
  rect(x - 7, y - 1, 15, 2, 'rgba(0,0,0,.3)');
  // Legs, braced
  rect(x - 5, y - 7, 3, 6, CLOTH_DARK);
  rect(x + 2, y - 7, 3, 6, CLOTH);
  rect(x - 6, y - 2, 4, 2, DARK);
  rect(x + 2, y - 2, 5, 2, DARK);
  const bx = x - recoil;
  // Body, with a vest in the weapon's colour
  rect(bx - 4, y - 16, 8, 10, CLOTH);
  rect(bx - 4, y - 15, 7, 7, color);
  rect(bx - 4, y - 9, 7, 1, DARK);
  rect(bx - 7, y - 15, 3, 7, CLOTH_DARK);
  // Head and helmet
  rect(bx - 2, y - 21, 6, 5, SKIN);
  rect(bx + 2, y - 20, 2, 1, DARK);
  rect(bx - 3, y - 24, 7, 4, color);
  rect(bx - 3, y - 21, 2, 3, color);
  rect(bx + 3, y - 21, 2, 1, color);
  drawGun(rect, bx + 1, y - 14, gun);
  // Arms
  rect(bx - 1, y - 13, 6, 2, CLOTH_DARK);
  rect(bx + 5, y - 12, 2, 2, SKIN);
  rect(bx + 9, y - 12, 2, 2, SKIN);
}

function drawGun(rect: Rect, x: number, y: number, gun: string) {
  rect(x - 2, y, 4, 2, DARK);
  if (gun === 'compact-smg') {
    rect(x + 2, y - 1, 8, 3, STEEL);
    rect(x + 2, y + 1, 8, 1, STEEL_DARK);
    rect(x + 10, y, 3, 1, STEEL_DARK);
    rect(x + 7, y + 2, 2, 5, DARK);
    rect(x + 4, y - 2, 2, 1, DARK);
    return;
  }
  const long = gun === 'marksman';
  rect(x + 2, y - 1, long ? 12 : 10, 3, STEEL);
  rect(x + 2, y + 1, long ? 12 : 10, 1, STEEL_DARK);
  rect(x + (long ? 14 : 12), y, long ? 9 : 6, 1, STEEL_DARK);
  rect(x + 6, y + 2, 2, long ? 3 : 4, DARK);
  if (long) {
    rect(x + 4, y - 4, 7, 2, DARK);
    rect(x + 6, y - 2, 1, 1, DARK);
    rect(x + 10, y - 4, 1, 2, '#7fd4ff');
  } else {
    rect(x + 5, y - 2, 3, 1, DARK);
  }
}

/** A low wall to shoot over, just in front of a shooter. */
export function drawSandbags(rect: Rect, x: number, y: number) {
  for (const [bx, by] of [
    [0, 0],
    [8, 0],
    [4, 4],
  ] as const) {
    rect(x + bx, y - by - 4, 8, 4, '#8d7a55');
    rect(x + bx + 1, y - by - 4, 6, 1, '#b7a273');
    rect(x + bx + 7, y - by - 3, 1, 3, '#64553a');
  }
}

/** Three frames of light at the end of the barrel. */
export function drawFlash(rect: Rect, x: number, y: number, frame: number) {
  rect(x, y - 1, 5 - frame, 3, '#fff6c9');
  rect(x + 1, y - 3 + frame, 2, 7 - frame * 2, '#ffd23f');
  rect(x + 4 - frame, y, 4 - frame, 1, '#ff9d2e');
}

/**
 * A steel target that drops when it is knocked down. `standing` goes from 1 to 0, and `white` is
 * set just after a hit.
 */
export function drawTarget(
  rect: Rect,
  x: number,
  y: number,
  standing: number,
  white: boolean,
  color: string,
) {
  rect(x - 8, y - 1, 17, 2, 'rgba(0,0,0,.3)');
  rect(x - 6, y - 3, 13, 3, STEEL_DARK);
  rect(x - 6, y - 3, 13, 1, STEEL);
  const face = white ? '#ffffff' : '#f2efe6';
  const part = (px: number, top: number, w: number, h: number, fill: string) => {
    rect(x + px, y - 3 - top * standing, w, Math.max(1, h * standing), white ? '#ffffff' : fill);
  };
  part(-5, 17, 11, 17, face);
  part(-3, 23, 7, 6, face);
  part(-5, 17, 1, 17, STEEL);
  part(-3, 14, 7, 9, color);
  part(-1, 11, 3, 3, face);
}

/** A bar of health above a target. */
export function drawHealth(rect: Rect, x: number, y: number, share: number, color: string) {
  rect(x - 10, y, 21, 4, DARK);
  rect(x - 9, y + 1, 19, 2, '#55565e');
  rect(x - 9, y + 1, 19 * share, 2, color);
}
