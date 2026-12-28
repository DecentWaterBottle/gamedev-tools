import type { Item, LootTable } from '@gamedev-tools/format';
import { describe, expect, it } from 'vitest';
import {
  averageOf,
  bestOf,
  chanceOf,
  iconOf,
  itemsIn,
  open,
  opensFor,
  rarityOf,
  shareAfter,
  workOf,
} from './loot.ts';
import { SAMPLE_ITEMS, SAMPLE_TABLES } from './sample.ts';

type Row = [drops: string, weight: number | 'always', min?: number, max?: number];

/** A drop starting with "@" is another table. */
function table(id: string, picks: [number, number], nothing: number, rows: Row[]) {
  return {
    id,
    name: id,
    picksMin: picks[0],
    picksMax: picks[1],
    nothingWeight: nothing,
    entries: rows.map(([drops, weight, min = 1, max = min], i) => ({
      id: String(i),
      ...(drops.startsWith('@') ? { tableId: drops.slice(1) } : { itemId: drops }),
      always: weight === 'always',
      weight: weight === 'always' ? 0 : weight,
      min,
      max,
    })),
  } as LootTable;
}

/** Repeatable random numbers. */
function seeded(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

describe('chance', () => {
  it('is the share of the weight for one pick, with nothing counted', () => {
    const tables = [table('a', [1, 1], 50, [['x', 30], ['y', 20]])]; // prettier-ignore
    expect(chanceOf(tables, 'a', 'x')).toBeCloseTo(0.3);
  });

  it('counts every pick', () => {
    const rows: Row[] = [['x', 1], ['y', 1]]; // prettier-ignore
    expect(chanceOf([table('a', [2, 2], 0, rows)], 'a', 'x')).toBeCloseTo(0.75);
    expect(chanceOf([table('a', [1, 2], 0, rows)], 'a', 'x')).toBeCloseTo((0.5 + 0.75) / 2);
    expect(chanceOf([table('a', [0, 0], 0, rows)], 'a', 'x')).toBe(0);
  });

  it('is certain for something that always drops', () => {
    expect(chanceOf([table('a', [0, 0], 0, [['x', 'always']])], 'a', 'x')).toBe(1);
  });

  it('goes into other tables, as often as they are opened', () => {
    const inside = table('b', [1, 1], 0, [['x', 1], ['y', 1]]); // prettier-ignore
    const twice = table('a', [0, 0], 0, [['@b', 'always', 2]]);
    const oneOrTwo = table('a', [0, 0], 0, [['@b', 'always', 1, 2]]);
    expect(chanceOf([twice, inside], 'a', 'x')).toBeCloseTo(0.75);
    expect(chanceOf([oneOrTwo, inside], 'a', 'x')).toBeCloseTo(0.625);
    expect(chanceOf([twice, inside], 'a', 'b')).toBe(1);
  });

  it('is 0 with no weight at all', () => {
    expect(chanceOf([table('a', [1, 1], 0, [['x', 0]])], 'a', 'x')).toBe(0);
  });

  it('is quick for many tables that share the ones inside them', () => {
    const tables = Array.from(
      { length: 40 },
      (_, i) =>
      table(`t${String(i)}`, [1, 1], 0, [[`@t${String(i + 1)}`, 1], [`@t${String(i + 1)}`, 1]]), // prettier-ignore
    );
    tables.push(table('t40', [1, 1], 1, [['x', 1]]));
    expect(chanceOf(tables, 't0', 'x')).toBeCloseTo(0.5);
    expect(averageOf(tables, 't0', 'x')).toBeCloseTo(0.5);
  });
});

describe('opening', () => {
  it.each(SAMPLE_TABLES.map(({ id }) => id))('matches the odds of the %s', (id) => {
    const random = seeded(7);
    const opens = 40_000;
    const [times, amounts] = [new Map<string, number>(), new Map<string, number>()];
    for (let n = 0; n < opens; n++) {
      for (const [item, amount] of open(SAMPLE_TABLES, id, random)) {
        times.set(item, (times.get(item) ?? 0) + 1);
        amounts.set(item, (amounts.get(item) ?? 0) + amount);
      }
    }
    for (const { item, chance } of itemsIn(SAMPLE_ITEMS, SAMPLE_TABLES, id)) {
      const error = Math.sqrt((chance * (1 - chance)) / opens);
      expect(Math.abs((times.get(item.id) ?? 0) / opens - chance)).toBeLessThanOrEqual(4.5 * error);
      const average = averageOf(SAMPLE_TABLES, id, item.id);
      expect((amounts.get(item.id) ?? 0) / opens / average).toBeCloseTo(1, 0);
    }
  });

  it('gives amounts from the lowest to the highest', () => {
    const tables = [table('a', [0, 0], 0, [['x', 'always', 2, 4]])];
    const random = seeded(1);
    const seen = new Set(Array.from({ length: 200 }, () => open(tables, 'a', random).get('x')));
    expect([...seen].sort()).toEqual([2, 3, 4]);
  });

  it('gives nothing without weight', () => {
    expect(open([table('a', [3, 3], 0, [['x', 0]])], 'a').size).toBe(0);
  });

  it('knows when it is too much work', () => {
    const tables = [
      table('a', [0, 0], 0, [['@b', 'always', 1000]]),
      table('b', [0, 0], 0, [['@c', 'always', 1000]]),
      table('c', [1, 1], 0, [['x', 1]]),
    ];
    expect(workOf(tables, 'a')).toBeGreaterThan(1_000_000);
    expect(workOf(tables, 'c')).toBeLessThan(10);
  });
});

describe('finding it', () => {
  it('works out how many opens a share of players needs', () => {
    expect(opensFor(0.5, 0.5)).toBe(1);
    expect(opensFor(0.5, 0.75)).toBe(2);
    expect(opensFor(0.01, 0.5)).toBe(69);
    expect(opensFor(1, 0.9)).toBe(1);
  });

  it('agrees with the share after that many', () => {
    for (const chance of [0.3, 0.031, 1e-6]) {
      const opens = opensFor(chance, 0.9);
      expect(shareAfter(chance, opens)).toBeGreaterThanOrEqual(0.9);
      expect(shareAfter(chance, opens - 1)).toBeLessThan(0.9);
    }
  });
});

describe('items', () => {
  const item = (fields: object) => ({ id: 'x', name: 'Thing', ...fields }) as Item;

  it('treats an unknown rarity as common', () => {
    expect(rarityOf(item({ rarity: 'mythic' })).id).toBe('common');
    expect(rarityOf(item({})).id).toBe('common');
    expect(rarityOf(item({ rarity: 'epic' })).id).toBe('epic');
  });

  it('picks a drawing', () => {
    expect(iconOf(item({ icon: 'apple' }))).toBe('apple');
    expect(iconOf(item({ icon: 'made-up' }))).toBe('box');
    expect(iconOf(item({ weapon: { archetype: 'SMG' } }))).toBe('smg');
    expect(iconOf(item({ weapon: { icon: 'bow' } }))).toBe('bow');
  });

  it('puts the best find in the middle', () => {
    const got = new Map(SAMPLE_ITEMS.map(({ id }) => [id as string, 1]));
    const best = bestOf(SAMPLE_ITEMS, got, 5);
    expect(best).toHaveLength(5);
    expect(best[2]?.id).toBe('keycard');
  });
});
