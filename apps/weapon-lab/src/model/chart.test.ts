import { describe, expect, it } from 'vitest';
import {
  canZoomIn,
  canZoomOut,
  chartScale,
  niceStep,
  panTo,
  rank,
  ticksBetween,
  zoomBy,
  type Performance,
} from './index.ts';

const result = (timeToKillMs: number, damagePerShot: number): { result: Performance } => ({
  result: { timeToKillMs, damagePerShot, shotsToKill: 1, damagePerSecond: 1 },
});

describe('rank', () => {
  it('puts the best first, and weapons that cannot kill last', () => {
    const [slow, fast, never] = [result(300, 50), result(100, 20), result(Infinity, 0)];
    expect(rank([never, slow, never, fast], 'ttk')).toEqual([fast, slow, never, never]);
    expect(rank([never, fast, slow], 'damage')).toEqual([slow, fast, never]);
  });
});

describe('chartScale', () => {
  it.each([
    [0.03, 0.05],
    [1, 1],
    [21, 25],
    [60, 100],
    [430, 500],
  ])('rounds a step of %d up to %d', (value, step) => {
    expect(niceStep(value)).toBeCloseTo(step);
  });

  it('starts at zero and has room above the highest value', () => {
    const scale = chartScale([257, 445, Infinity], 'whole', false);
    expect(scale).toMatchObject({ low: 0, top: 600, high: 600 });
    expect(scale.ticks).toEqual([0, 200, 400, 600]);
  });

  it('uses whole numbers for shots', () => {
    expect(chartScale([1, 2], 'whole', true).ticks).toEqual([0, 1, 2, 3]);
  });

  it('works with no values, zeros and a flat line', () => {
    for (const values of [[], [Infinity], [0, 0], [50, 50]]) {
      for (const zoom of ['whole', 'fit'] as const) {
        const { low, high, ticks } = chartScale(values, zoom, false);
        expect(high).toBeGreaterThan(low);
        expect(ticks.length).toBeGreaterThan(1);
      }
    }
  });

  it('fits the view around the lines', () => {
    const { low, high } = chartScale([257, 445], 'fit', false);
    expect(low).toBeGreaterThan(200);
    expect(low).toBeLessThan(257);
    expect(high).toBeGreaterThan(445);
    expect(high).toBeLessThan(500);
  });

  it('drops a zoom that no longer fits the lines', () => {
    expect(chartScale([10], [400, 500], false).low).toBe(0);
  });

  it('counts ticks without rounding errors', () => {
    expect(ticksBetween(0, 0.3, 0.1)).toHaveLength(4);
    expect(ticksBetween(5, 5.5, 10)).toEqual([]);
  });
});

describe('zoom', () => {
  const whole = chartScale([500], 'whole', false);

  it('keeps the value under the pointer in place', () => {
    const zoom = zoomBy(whole, 0.5, 0.25);
    expect(zoom).toEqual([whole.top * 0.125, whole.top * 0.625]);
  });

  it('returns to the whole view when zoomed out', () => {
    const near = chartScale([500], zoomBy(whole, 0.5), false);
    expect(canZoomOut(near)).toBe(true);
    expect(canZoomOut(whole)).toBe(false);
    expect(zoomBy(near, 10)).toBe('whole');
  });

  it('stops zooming in', () => {
    let scale = whole;
    for (let i = 0; i < 30; i++) scale = chartScale([500], zoomBy(scale, 0.5), false);
    expect(canZoomIn(scale)).toBe(false);
  });

  it('stops panning at the ends', () => {
    const near = chartScale([500], zoomBy(whole, 0.5), false);
    expect(panTo(near, -100)).toEqual([0, whole.top / 2]);
    expect(panTo(near, 1e9)).toEqual([whole.top / 2, whole.top]);
  });
});
