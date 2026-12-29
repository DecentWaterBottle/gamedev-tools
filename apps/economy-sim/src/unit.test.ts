import { describe, expect, it } from 'vitest';
import { SAMPLE } from './examples.ts';
import { unitOf } from './unit.ts';

const inGames = (name: string, minutes = 30) =>
  unitOf({ ...SAMPLE, game: { on: true, name, minutes } });

describe('hours', () => {
  const unit = unitOf(SAMPLE);
  it('are shown as they are', () => {
    expect([unit.text(1), unit.text(12.4), unit.short(4)]).toEqual(['1 hour', '12 hours', '4h']);
    expect(unit.between(11.6, 23.4)).toBe('11 hours');
  });
  it('say how often something happens', () => {
    expect([0, 1, 0.2, 0.7, 2].map((times) => unit.often(times))).toEqual([
      'Never happens',
      'Once an hour',
      'Once every 5 hours',
      '0.7 times an hour',
      '2 times an hour',
    ]);
  });
});

describe('games', () => {
  it('are counted by their length', () => {
    const unit = inGames('raid');
    expect([unit.text(0.5), unit.text(5), unit.per]).toEqual(['1 raid', '10 raids', 'per raid']);
    expect([unit.show(5), unit.hours(10), unit.showTimes(2), unit.times(1)]).toEqual([10, 5, 1, 2]);
  });
  it('say how often something happens', () => {
    const unit = inGames('raid');
    expect([0.2, 2, 3].map((times) => unit.often(times))).toEqual([
      '10% chance per raid',
      'Once per raid',
      '1.5 times per raid',
    ]);
  });
  it.each([
    ['match', 'matches'],
    ['day', 'days'],
    ['story', 'stories'],
    ['boss', 'bosses'],
  ])('are many when there is more than one %s', (one, many) => {
    expect(inGames(one).many).toBe(many);
  });
});
