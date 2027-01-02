import type { Item } from '@gamedev-tools/format';
import { describe, expect, it } from 'vitest';
import { newFlow, newGoal, playAverage, type Economy } from './economy.ts';
import { SAMPLE } from './examples.ts';
import { EVERYTHING, find, keptAt, linesIn, oddPrices, tidyPrice } from './priceList.ts';
import {
  bringIn,
  changeItems,
  dropItems,
  listed,
  newItem,
  stopSaving,
  withLines,
  workOn,
} from './project.ts';
import { unitOf } from './unit.ts';

const type = { id: 'p', name: 'Player', color: 1, earns: 100, spends: 100 } as const;
const economy: Economy = {
  ...SAMPLE,
  start: 0,
  income: [
    newFlow({ name: 'Job', icon: 'coins', amount: 50, times: 2 }),
    newFlow({ name: 'Boss', icon: 'skull', amount: 200, from: 20 }),
  ],
  costs: [
    newFlow({ name: 'Food', icon: 'meat', amount: 30 }),
    newFlow({ name: 'Tax', icon: 'coins', amount: 10, share: true }),
  ],
  goals: [],
  types: [type],
};
const item = (name: string, price?: number, more: Partial<Item> = {}): Item => ({
  ...newItem(name, price),
  ...more,
});
const ids = (...items: Item[]) => new Set<string>(items.map(({ id }) => id));

describe('what players keep', () => {
  it('takes the costs off, and counts what has been unlocked by then', () => {
    const run = playAverage(economy, type);
    expect(keptAt(economy, type, run, 10)).toBeCloseTo(100 - 30 - 10);
    expect(keptAt(economy, type, run, 30)).toBeCloseTo(300 - 30 - 30);
    expect(keptAt(economy, type, run, 0)).toBeCloseTo(60);
  });

  it('counts what they have bought by then', () => {
    const goals = [newGoal({ name: 'Cart', price: 300, earns: 100 })];
    const richer = { ...economy, goals };
    const run = playAverage(richer, type);
    expect(keptAt(richer, type, run, 10)).toBeCloseTo(200 - 30 - 20);
  });
});

it.each([
  [0.2, 1],
  [7.4, 7],
  [63.4, 63],
  [687, 690],
  [12345, 12000],
  [5e12, 1e9],
])('makes a tidy price of %d', (price, tidy) => {
  expect(tidyPrice(price)).toBe(tidy);
});

describe('odd prices', () => {
  const usual = [80, 90, 100, 110, 120].map((price) => item('Thing', price));

  it('finds prices ten times the usual one, or a tenth', () => {
    const [dear, cheap, fine] = [item('Dear', 1200), item('Cheap', 9), item('Fine', 500)];
    const odd = oddPrices([...usual, dear, cheap, fine, item('Free')]);
    expect([...odd]).toEqual([
      [dear.id, 'Looks much dearer than your other items'],
      [cheap.id, 'Looks much cheaper than your other items'],
    ]);
  });

  it('compares an item with its own rarity', () => {
    const rares = [2000, 2100, 2200, 2300, 2400].map((price) =>
      item('Rare', price, { rarity: 'rare' }),
    );
    const low = item('Low', 100, { rarity: 'rare' });
    expect([...oddPrices([...usual, ...rares, low])]).toEqual([
      [low.id, 'Looks much cheaper than your other rare items'],
    ]);
  });

  it('allows for prices that are spread out', () => {
    const spread = Array.from({ length: 100 }, (_, i) => item('Thing', 40 + i * 10));
    expect(oddPrices(spread).size).toBe(0);
    const dear = item('Dear', 90000);
    expect([...oddPrices([...spread, dear]).keys()]).toEqual([dear.id]);
  });

  it('says nothing about a few items', () => {
    expect(oddPrices([item('A', 1), item('B', 1000)]).size).toBe(0);
  });
});

describe('finding items', () => {
  const sword = item('Sword 10', 50, { rarity: 'common', tags: ['Blade'] });
  const axe = item('Sword 2', 20, { rarity: 'uncommon' });
  const gem = item('Gem');
  const all = [sword, axe, gem];
  const search = (wanted: Partial<typeof EVERYTHING>) => find(all, { ...EVERYTHING, ...wanted });

  it('searches names, tags and rarity', () => {
    expect(search({})).toEqual([sword.id, axe.id, gem.id]);
    expect(search({ search: ' sword' })).toEqual([sword.id, axe.id]);
    expect(search({ search: 'blade' })).toEqual([sword.id]);
    expect(search({ search: 'common' })).toEqual([sword.id]);
  });

  it('sorts and filters', () => {
    expect(search({ sort: 'name' })).toEqual([gem.id, axe.id, sword.id]);
    expect(search({ sort: 'cheap' })).toEqual([gem.id, axe.id, sword.id]);
    expect(search({ sort: 'dear' })).toEqual([sword.id, axe.id, gem.id]);
    expect(search({ show: 'unpriced' })).toEqual([gem.id]);
    expect(search({ show: 'odd' })).toEqual([]);
  });
});

describe('pasted lists', () => {
  it.each([
    ['Medkit\t150', [['Medkit', 150]]],
    ['Name\tPrice\nMedkit\t1,250.5', [['Medkit', 1250.5]]],
    ['Medkit\tHeals\t£40', [['Medkit', 40]]],
    [
      'Medkit, 1,200\r\nPotion 2,50\n\n',
      [
        ['Medkit', 1200],
        ['Potion 2', 50],
      ],
    ],
    ['"Sword, big",300', [['Sword, big', 300]]],
    ['Potion 2', [['Potion 2', null]]],
    ['Gem,5\ngem,6', [['gem', 6]]],
    // Headings choose the columns
    ['Name\tLevel\tPrice\nBow\t5\t900', [['Bow', 900]]],
    [
      'ID\tItem name\tWeight\tCost\n7\tBow\t2\t$1,200\n8\tAxe\t3\t',
      [
        ['Bow', 1200],
        ['Axe', null],
      ],
    ],
    ['name,rarity,price\n"Sword, long",rare,500', [['Sword, long', 500]]],
    ['Name, Price\nBow, 1,200', [['Bow', 1200]]],
  ])('reads %j', (text, lines) => {
    expect(linesIn(text).map(({ name, price }) => [name, price])).toEqual(lines);
  });
});

describe('the price list', () => {
  const work = workOn(SAMPLE);
  const [a, b] = [item('A', 10, { rarity: 'rare' }), item('B')];

  it('has every item players don’t save up for', () => {
    const more = bringIn(work, [a, b], work.project);
    expect(listed(more)).toEqual([a, b]);
    const priced = changeItems(more, ids(b), () => ({ price: 5 }));
    expect(listed(priced)).toEqual([a, { ...b, price: 5 }]);
    expect(listed(dropItems(priced, ids(a)))).toEqual([{ ...b, price: 5 }]);
  });

  it('takes things players stop saving up for, as they are now', () => {
    const goals = SAMPLE.goals.map((goal) => ({ ...goal, price: 7 }));
    const next = stopSaving(
      { ...work, economy: { ...SAMPLE, goals } },
      playAverage(SAMPLE, type),
      new Set(['sniper']),
    );
    expect(next.economy.goals).toHaveLength(3);
    expect(listed(next)).toMatchObject([{ id: 'sniper', name: 'Sniper rifle', price: 7 }]);
  });

  it('sets prices from a list, and adds what is new', () => {
    const next = withLines(bringIn(work, [a, b], work.project), [
      { name: 'a', price: 99 },
      { name: 'Sniper Rifle', price: 5000 },
      { name: 'B', price: null },
      { name: 'C', price: null },
    ]);
    expect(listed(next)).toMatchObject([{ ...a, price: 99 }, b, { name: 'C' }]);
    expect(next.economy.goals.find(({ id }) => id === 'sniper')?.price).toBe(5000);
  });
});

it('shows short waits in minutes, or parts of a game', () => {
  const hours = unitOf(SAMPLE);
  expect([0.001, 0.4, 0.999, 1.54, 1].map(hours.wait)).toEqual([
    '1 minute',
    '24 minutes',
    '1 hour',
    '1.5 hours',
    '1 hour',
  ]);
  const raids = unitOf({ ...SAMPLE, game: { on: true, name: 'raid', minutes: 30 } });
  expect([0.001, 0.25, 0.5, 5].map(raids.wait)).toEqual([
    'Under 0.1 raids',
    '0.5 raids',
    '1 raid',
    '10 raids',
  ]);
});
