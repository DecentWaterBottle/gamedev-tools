import type { Curve } from '@gamedev-tools/format';

/** The curve's value at x. Before the first and after the last point, the end values hold. */
export function curveAt(curve: Curve, x: number): number {
  const next = curve.points.findIndex((point) => point.x > x);
  const after = curve.points[next];
  const before = next === -1 ? curve.points.at(-1) : curve.points[next - 1];

  if (!before) return after?.y ?? NaN; // Loaded curves always have a point.
  if (!after || curve.interpolation === 'step') return before.y;
  return before.y + ((after.y - before.y) * (x - before.x)) / (after.x - before.x);
}
