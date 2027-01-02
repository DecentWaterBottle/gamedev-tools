import { describe, expect, it } from 'vitest';
import { fitting, passing, placeOf, shopsAt, type Trip } from './road.ts';

const stop = (id: string, price: number, hour: number) => ({ id, price, icon: 'coins', hour });
const trip: Trip = {
  stops: [stop('a', 5, 10), stop('b', 90, 12), stop('c', 10, 50), stop('d', 60, 100)],
  axis: 100,
  hour: 50,
  money: 0,
  owned: 3,
  unlocks: [],
  view: { zoom: 1, shift: 0 },
};

describe('a road that scrolls with the timeline', () => {
  it('puts each shop exactly at its hour, where the player is then', () => {
    expect(shopsAt(trip, 440)).toEqual([60, 68, 220, 420]);
    expect(placeOf(trip, 440, 50)).toBe(220);
    const scrolled = { ...trip, view: { zoom: 2, shift: 0.5 } };
    expect(shopsAt(scrolled, 440)[3]).toBe(420);
    expect(placeOf(scrolled, 440, 50)).toBe(0);
  });

  it('keeps the dearest of two that would overlap, in the order they’re bought', () => {
    const short = passing(trip, fitting(trip, 440));
    expect(short.stops.map(({ id }) => id)).toEqual(['b', 'c', 'd']);
    expect(short.owned).toBe(2);
  });

  it('keeps them all when there’s room', () => {
    const roomy = { ...trip, view: { zoom: 6, shift: 0 } };
    expect(passing(roomy, fitting(roomy, 440))).toEqual(roomy);
  });
});
