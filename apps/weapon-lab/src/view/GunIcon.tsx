import { drawGun, type GunId } from '@gamedev-tools/pixel';
import type { ReactElement } from 'react';

/** A small pixel drawing of a weapon, in its chart colour. */
export function GunIcon({ gun, color }: { gun: GunId; color: string }) {
  const parts: ReactElement[] = [];
  drawGun(
    (x, y, width, height, fill) => {
      parts.push(<rect key={parts.length} {...{ x, y, width, height }} style={{ fill }} />);
    },
    2,
    5,
    gun,
    { light: color, shade: `color-mix(in srgb, ${color} 65%, #000)`, grip: 'var(--ink)' },
  );
  return (
    <svg className="gun" viewBox="0 0 26 13" aria-hidden="true">
      {parts}
    </svg>
  );
}
