import { expect, it } from 'vitest';
import { ticksFor, zoomFor } from './ticks.ts';

const hours = { size: 1 };

it('fits a short timeline on the screen, and scrolls a long one', () => {
  expect([10, 60, 100, 2000].map((axis) => zoomFor(axis, hours))).toEqual([1, 1, 2, 40]);
  expect(zoomFor(50, { size: 0.5 })).toBe(2);
  expect(zoomFor(50, hours, 330)).toBe(2);
});

it('keeps the marks as far apart however long it is', () => {
  expect(ticksFor(40, hours)).toEqual([0, 10, 20, 30, 40]);
  expect(ticksFor(1000, hours).slice(0, 3)).toEqual([0, 10, 20]);
  expect(ticksFor(1000, hours)).toHaveLength(101);
});
