import { describe, expect, it } from 'vitest';
import { metricById, type Performance } from './model/index.ts';
import { atLeast, headline, metres, milliseconds, shots } from './text.ts';

const entry = (name: string, ttk: number, damage = 10) => {
  const result: Performance = {
    timeToKillMs: ttk,
    shotsToKill: ttk === Infinity ? Infinity : 4,
    damagePerShot: damage,
    damagePerSecond: damage,
  };
  return { name, result };
};
/** Plain spaces are easier to compare. */
const plain = (text: string) => text.replaceAll('\u00a0', ' ');

it('formats values', () => {
  expect(plain(milliseconds(257.14))).toBe('257 ms');
  expect(milliseconds(Infinity)).toBe('No kill');
  expect(plain(shots(1))).toBe('1 shot');
  expect(plain(metres(12.5))).toBe('12.5 m');
  expect(atLeast(29.51)).toBe('29.6');
  expect(atLeast(25)).toBe('25');
  expect(atLeast(Infinity)).toBe('–');
});

describe('headline', () => {
  it.each([
    [[], 'No weapons ticked'],
    [[entry('A', 100)], 'A at 50 m: 100 ms'],
    [[entry('A', 300), entry('B', 100)], 'B kills fastest at 50 m: 100 ms'],
    [[entry('A', 300), entry('B', 100), entry('C', 100.2)], 'B and C tie at 50 m: 100 ms'],
    [[entry('A', 100), entry('B', 100), entry('C', 100)], '3 weapons tie at 50 m: 100 ms'],
    [[entry('A', Infinity), entry('B', Infinity)], 'No weapon can kill this target at 50 m'],
  ])('%#: %s', (entries, text) => {
    expect(plain(headline(entries, metricById('ttk'), 50))).toBe(text);
  });

  it('knows when higher is better', () => {
    const entries = [entry('A', 100, 5), entry('B', 300, 50)];
    expect(plain(headline(entries, metricById('damage'), 0))).toBe(
      'B hits hardest at 0 m: 50 damage',
    );
    const none = [entry('A', Infinity, 0), entry('B', Infinity, 0)];
    expect(plain(headline(none, metricById('dps'), 0))).toBe(
      'No weapon can kill this target at 0 m',
    );
  });
});
