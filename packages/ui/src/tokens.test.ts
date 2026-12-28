import { describe, expect, it } from 'vitest';
import css from './tokens.css?raw';
import { nextSeriesSlot, SERIES_SLOTS } from './series.ts';

const themes = Object.fromEntries(
  ['light', 'dark'].map((theme) => {
    const body = css.split(`[data-theme='${theme}'] {`)[1]?.split('}')[0] ?? '';
    const tokens = [...body.matchAll(/--([\w-]+):\s*([^;]+);/g)];
    return [theme, new Map(tokens.map(([, name = '', value = '']) => [name, value]))];
  }),
) as Record<'light' | 'dark', Map<string, string>>;

function colour(theme: 'light' | 'dark', name: string): string {
  const value = themes[theme].get(name) ?? '';
  const alias = /^var\(--([\w-]+)\)$/.exec(value)?.[1];
  return alias === undefined ? value : colour(theme, alias);
}

/** WCAG relative luminance. */
function luminance(hex: string): number {
  const [r = NaN, g = NaN, b = NaN] = [1, 3, 5].map((i) => {
    const channel = parseInt(hex.slice(i, i + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
}

describe.each(['light', 'dark'] as const)('%s theme', (theme) => {
  it.each([
    ['ink', 'ground', 4.5],
    ['ink', 'panel', 4.5],
    ['ink-muted', 'ground', 4.5],
    ['ink-muted', 'panel', 4.5],
    ['on-chrome', 'chrome', 4.5],
    ['on-chrome-muted', 'chrome', 4.5],
    ['on-selected', 'selected', 4.5],
    ['danger', 'ground', 4.5],
    ['control-border', 'ground', 3],
    ['focus', 'ground', 3],
  ])('%s on %s is readable', (front, back, minimum) => {
    expect(contrast(colour(theme, front), colour(theme, back))).toBeGreaterThanOrEqual(minimum);
  });

  it('has every series colour', () => {
    for (const slot of SERIES_SLOTS) {
      expect(colour(theme, `series-${String(slot)}`)).toMatch(/^#[0-9a-f]{6}$/);
    }
  });
});

it('defines the same colours in both themes', () => {
  expect([...themes.dark.keys()]).toEqual([...themes.light.keys()]);
});

it('gives out series colours in order, reusing gaps', () => {
  expect(nextSeriesSlot([])).toBe(1);
  expect(nextSeriesSlot([1, 3])).toBe(2);
  expect(nextSeriesSlot(SERIES_SLOTS)).toBe(1);
  expect(nextSeriesSlot([...SERIES_SLOTS, 1, 2])).toBe(3);
});
