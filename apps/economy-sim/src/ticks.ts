import type { Unit } from './unit.ts';

/** How much of the timeline is on screen at once, in whatever it's counted in. */
const inView = (wide: number) => (wide < 600 ? 25 : 50);

/** How many screens wide the timeline is. A short one fits on one. */
export function zoomFor(axis: number, { size }: Pick<Unit, 'size'>, wide = 1000) {
  const most = inView(wide);
  const long = axis / size;
  return long <= most * 1.2 ? 1 : long / most;
}

/** Round numbers along the timeline, in hours. */
export function ticksFor(axis: number, unit: Pick<Unit, 'size'>, wide?: number) {
  const long = axis / unit.size;
  const seen = long / zoomFor(axis, unit, wide);
  const gap = [1, 2, 5, 10, 20].find((n) => seen / n <= 6) ?? 20;
  return Array.from({ length: Math.floor(long / gap + 0.001) + 1 }, (_, i) => i * gap * unit.size);
}
