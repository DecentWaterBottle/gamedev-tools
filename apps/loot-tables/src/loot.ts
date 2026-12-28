import type { Item, LootEntry, LootTable } from '@gamedev-tools/format';
import { gunOf, isItemIcon } from '@gamedev-tools/pixel';

/** From common to legendary. `color` is the name of a CSS variable. */
export const RARITIES = [
  { id: 'common', label: 'Common', color: '--control-border' },
  { id: 'uncommon', label: 'Uncommon', color: '--series-6' },
  { id: 'rare', label: 'Rare', color: '--series-1' },
  { id: 'epic', label: 'Epic', color: '--series-7' },
  { id: 'legendary', label: 'Legendary', color: '--series-2' },
] as const;

/** From 0, common, to 4. */
export const rankOf = ({ rarity }: Item): number =>
  Math.max(
    0,
    RARITIES.findIndex(({ id }) => id === rarity),
  );
export const rarityOf = (item: Item) => RARITIES[rankOf(item)] ?? RARITIES[0];

/** The drawing of an item. Weapons without one use their drawing from Weapon Lab. */
export function iconOf({ name, icon, weapon }: Item): string {
  if (icon !== undefined && isItemIcon(icon)) return icon;
  return weapon ? gunOf({ name, weapon }) : 'box';
}

type Tables = readonly LootTable[];
type Odds = Pick<LootTable, 'picksMin' | 'picksMax' | 'nothingWeight' | 'entries'>;

const tableOf = (tables: Tables, id: string) => tables.find((table) => table.id === id);

export const totalWeight = ({ nothingWeight, entries }: Odds): number =>
  entries.reduce((sum, { always, weight }) => sum + (always ? 0 : weight), nothingWeight);

/** The average of `base` to the power of every whole number from `min` to `max`. */
function meanPower(base: number, min: number, max: number): number {
  if (base >= 1) return 1;
  const count = max - min + 1;
  return (base ** min * (1 - base ** count)) / ((1 - base) * count);
}

/**
 * The chance of getting an item, or of opening another table, at least once in one open. This is
 * exact, not simulated. The tables must not lead back to themselves.
 */
export function chanceOf(tables: Tables, tableId: string, wanted: string): number {
  const known = new Map<string, number>();

  /** The chance that opening a table doesn't give it. */
  const missing = (id: string): number => {
    const before = known.get(id);
    if (before !== undefined) return before;
    const table = tableOf(tables, id);
    if (!table) return 1;
    const missedBy = ({ itemId, tableId: inside, min, max }: LootEntry) => {
      if ((itemId ?? inside) === wanted) return 0;
      return inside === undefined ? 1 : meanPower(missing(inside), min, max);
    };
    const total = totalWeight(table);
    let always = 1;
    let perPick = 0;
    for (const entry of table.entries) {
      if (entry.always) always *= missedBy(entry);
      else if (total > 0) perPick += (entry.weight / total) * (1 - missedBy(entry));
    }
    const result = always * meanPower(Math.max(0, 1 - perPick), table.picksMin, table.picksMax);
    known.set(id, result);
    return result;
  };
  return 1 - missing(tableId);
}

/** Adds something up over everything a table opens, on average. */
function averageOver(
  tables: Tables,
  tableId: string,
  own: (table: LootTable) => number,
  ofItem: (id: string) => number,
): number {
  const known = new Map<string, number>();
  const sum = (id: string): number => {
    const before = known.get(id);
    if (before !== undefined) return before;
    const table = tableOf(tables, id);
    if (!table) return 0;
    const total = totalWeight(table);
    const picks = (table.picksMin + table.picksMax) / 2;
    const result = table.entries.reduce((so, { itemId, tableId: inside, always, ...entry }) => {
      const times = always ? 1 : total > 0 ? (picks * entry.weight) / total : 0;
      const each = inside === undefined ? ofItem(itemId ?? '') : sum(inside);
      return so + times * ((entry.min + entry.max) / 2) * each;
    }, own(table));
    known.set(id, result);
    return result;
  };
  return sum(tableId);
}

/** How many of an item one open gives on average. */
export const averageOf = (tables: Tables, tableId: string, item: string): number =>
  averageOver(
    tables,
    tableId,
    () => 0,
    (id) => Number(id === item),
  );

/** Roughly how much work it is to open a table once, to avoid freezing the page. */
export const workOf = (tables: Tables, tableId: string): number =>
  averageOver(
    tables,
    tableId,
    ({ picksMax, entries }) => 1 + picksMax + entries.length,
    () => 0,
  );

/** How many opens until this share of players has it. */
export const opensFor = (chance: number, share: number): number =>
  chance >= 1 ? 1 : Math.max(1, Math.ceil(Math.log1p(-share) / Math.log1p(-chance) - 1e-9));

/** The share of players who have it after some opens. */
export const shareAfter = (chance: number, opens: number): number => 1 - (1 - chance) ** opens;

/** Opens a table once. Adds how many of each item came out to `got`, and returns it. */
export function open(
  tables: Tables,
  tableId: string,
  random: () => number = Math.random,
  got = new Map<string, number>(),
): Map<string, number> {
  const table = tableOf(tables, tableId);
  if (!table) return got;
  const between = (min: number, max: number) => min + Math.floor(random() * (max - min + 1));
  const give = ({ itemId, tableId: inside, min, max }: LootEntry) => {
    const amount = between(min, max);
    if (itemId !== undefined) got.set(itemId, (got.get(itemId) ?? 0) + amount);
    if (inside !== undefined) for (let n = 0; n < amount; n++) open(tables, inside, random, got);
  };
  const total = totalWeight(table);
  for (const entry of table.entries) if (entry.always) give(entry);
  const picks = between(table.picksMin, table.picksMax);
  for (let n = 0; n < picks; n++) {
    let roll = random() * total;
    const picked = table.entries.find(({ always, weight }) => {
      if (always) return false;
      roll -= weight;
      return roll < 0;
    });
    if (picked) give(picked);
  }
  return got;
}

/** Every item a table can give, with its chance, rarest first. */
export const itemsIn = (items: readonly Item[], tables: Tables, tableId: string) =>
  items
    .map((item) => ({ item, chance: chanceOf(tables, tableId, item.id) }))
    .filter(({ chance }) => chance > 0)
    .sort((a, b) => a.chance - b.chance);

/** The best of what came out, with the very best in the middle. */
export function bestOf(items: readonly Item[], got: ReadonlyMap<string, number>, most: number) {
  const best = items
    .filter(({ id }) => got.has(id))
    .sort((a, b) => rankOf(b) - rankOf(a))
    .slice(0, most);
  return best.reduce<Item[]>((row, item, i) => (i % 2 ? [...row, item] : [item, ...row]), []);
}
