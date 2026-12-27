import { expect, it } from 'vitest';
import { attack, FIGHTERS } from './duel.ts';

const fastest = (metres: number) =>
  FIGHTERS.toSorted((a, b) => attack(a, metres).killMs - attack(b, metres).killMs)[0]?.name;

// The landing page moves between these ranges because the winner changes each time.
it.each([
  [25, 'Compact SMG'],
  [50, 'Carbine'],
  [75, 'Marksman Rifle'],
])('at %d m the %s kills fastest', (metres, name) => {
  expect(fastest(metres)).toBe(name);
});

it('ends each attack with the shot that kills', () => {
  for (const fighter of FIGHTERS) {
    const { shotTimes, killMs, damage } = attack(fighter, 50);
    expect(shotTimes.at(-1)).toBe(killMs);
    expect(shotTimes.length * damage).toBeGreaterThanOrEqual(100);
    expect((shotTimes.length - 1) * damage).toBeLessThan(100);
  }
});
