import { describe, expect, it } from 'vitest';
import { stack } from './ship.ts';

const crates = (...widths: number[]) => widths.map((width, i) => ({ id: String(i), width }));

describe('stack', () => {
  it('rests every crate on the row below', () => {
    for (const list of [
      crates(18, 21, 13, 14, 11, 11),
      crates(9, 21, 21, 21, 9, 9, 9, 9),
      crates(21, 21, 10, 10, 10, 10, 10, 21, 21),
    ]) {
      const { spots, rows } = stack(list);
      expect(spots.size).toBe(list.length);
      const ends = Array.from({ length: rows }, (_, row) =>
        Math.max(
          ...list.map(({ id, width }) => {
            const spot = spots.get(id);
            return spot?.row === row ? spot.x + width : 0;
          }),
        ),
      );
      expect(ends).toEqual([...ends].sort((a, b) => b - a));
      expect(ends[0]).toBeLessThanOrEqual(52);
    }
  });

  it('packs nothing into no rows', () => {
    expect(stack([])).toEqual({ spots: new Map(), rows: 0 });
  });
});
