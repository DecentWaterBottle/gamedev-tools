import type { Item } from '@gamedev-tools/format';
import {
  hourlyAt,
  MOST_MONEY,
  stepsIn,
  type Economy,
  type PlayerType,
  type Run,
} from './economy.ts';

/** What's left of an hour's earnings, after costs, at an hour of an average run. */
export function keptAt(economy: Economy, type: PlayerType, run: Run, hour: number): number {
  const step = Math.max(1, Math.min(run.money.length - 1, stepsIn(economy, hour)));
  const sum = (flows: Economy['income']) =>
    flows.reduce((total, one) => total + hourlyAt(economy, type, run, one, step), 0);
  return sum(economy.income) - sum(economy.costs);
}

/** A price with two digits that aren't zero, so it looks like someone chose it. */
export function tidyPrice(price: number): number {
  if (price < 1) return 1;
  const size = 10 ** Math.max(0, Math.floor(Math.log10(price)) - 1);
  return Math.min(MOST_MONEY, Math.round(price / size) * size);
}

/** An item needs this many others with a price before it can stand out. */
const ENOUGH = 5;
/** How many times the usual price stands out. */
export const FAR = 10;

/** The usual price, and how many times that is far away. Further when prices are spread out. */
function usualOf(prices: readonly number[]) {
  if (prices.length <= ENOUGH) return null;
  const middle = (of: readonly number[]) =>
    [...of].sort((a, b) => a - b)[Math.floor(of.length / 2)] ?? 0;
  const price = middle(prices);
  const spread = middle(prices.map((one) => Math.abs(Math.log(one / price))));
  return { price, far: Math.max(FAR, Math.exp(spread * 6)) };
}

/**
 * Finds prices far from the usual one. An item is compared with others of its rarity, or with all
 * of them when there aren't enough.
 */
export function oddPrices(items: readonly Item[]): Map<string, string> {
  const priced = items.flatMap(({ id, price, rarity }) => (price ? [{ id, price, rarity }] : []));
  const prices = (of: typeof priced) => of.map(({ price }) => price);
  const overall = usualOf(prices(priced));
  const rarities = new Map(
    [...new Set(priced.map(({ rarity }) => rarity))].map((rarity) => [
      rarity,
      rarity === undefined ? null : usualOf(prices(priced.filter((one) => one.rarity === rarity))),
    ]),
  );
  return new Map(
    priced.flatMap(({ id, price, rarity }) => {
      const near = rarities.get(rarity) ?? null;
      const usual = near ?? overall;
      if (!usual) return [];
      const times = price / usual.price;
      const word = times >= usual.far ? 'dearer' : times <= 1 / usual.far ? 'cheaper' : null;
      const others = near === null ? 'other items' : `other ${rarity ?? ''} items`;
      return word === null ? [] : [[id, `Looks much ${word} than your ${others}`] as const];
    }),
  );
}

export const SORTS = {
  listed: 'Order added',
  name: 'By name',
  cheap: 'Cheapest first',
  dear: 'Dearest first',
} as const;
export const SHOWS = {
  all: 'All items',
  odd: 'Ones that look wrong',
  unpriced: 'Ones without a price',
} as const;
export interface Wanted {
  search: string;
  sort: keyof typeof SORTS;
  show: keyof typeof SHOWS;
}
export const EVERYTHING: Wanted = { search: '', sort: 'listed', show: 'all' };

/** The IDs to list, in order. Searches names, tags and rarity. */
export function find(items: readonly Item[], { search, sort, show }: Wanted): string[] {
  const text = search.trim().toLowerCase();
  const odd = show === 'odd' ? oddPrices(items) : null;
  const found = items.filter(
    ({ id, name, tags = [], rarity = '', price }) =>
      (name.toLowerCase().includes(text) ||
        // From the start, so "common" doesn't find "uncommon"
        [...tags, rarity].some((word) => word.toLowerCase().startsWith(text))) &&
      (odd?.has(id) ?? true) &&
      (show !== 'unpriced' || !price),
  );
  const cost = ({ price = 0 }: Item) => price;
  if (sort === 'name') found.sort((a, b) => a.name.localeCompare(b.name, 'en', { numeric: true }));
  if (sort === 'cheap') found.sort((a, b) => cost(a) - cost(b));
  if (sort === 'dear') found.sort((a, b) => cost(b) - cost(a));
  return found.map(({ id }) => id);
}

export interface Line {
  name: string;
  price: number | null;
}

const PRICE = /^\D{0,3}?((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?)$/;
function priceIn(text: string): number | null {
  const digits = PRICE.exec(text.trim())?.[1];
  const price = digits === undefined ? NaN : Number(digits.replaceAll(',', ''));
  return price <= MOST_MONEY ? price : null;
}

/** Splits a line into cells. A mark inside quotes doesn't count. */
function cellsIn(line: string, mark: string): string[] {
  const cells: string[] = [];
  let cell = '';
  let quoted = false;
  for (const letter of line) {
    if (letter === '"') quoted = !quoted;
    else if (letter === mark && !quoted) {
      cells.push(cell.trim());
      cell = '';
    } else cell += letter;
  }
  return [...cells, cell.trim()];
}

/** Which columns hold the name and the price, when the first line has headings. */
function columnsIn(line: string) {
  const mark = ['\t', ';'].find((one) => line.includes(one)) ?? ',';
  const cells = cellsIn(line, mark);
  const price = cells.findIndex((cell) => /price|cost|value/i.test(cell));
  if (cells.length < 2 || price < 0 || cells.some((cell) => priceIn(cell) !== null)) return null;
  const named = [/^name$/i, /\bname\b/i, /^(item|title)s?$/i]
    .map((words) => cells.findIndex((cell, i) => i !== price && words.test(cell)))
    .find((i) => i >= 0);
  return { mark, price, name: named ?? (price === 0 ? 1 : 0), count: cells.length };
}

/**
 * Reads names and prices copied from a spreadsheet, or typed with a comma between them. Headings
 * say which columns to use. Without them it's the first column, and the first number after it.
 */
export function linesIn(text: string): Line[] {
  const rows = text.split(/\r?\n/).filter((row) => row.trim() !== '');
  const columns = columnsIn(rows[0] ?? '');
  const lines = (columns ? rows.slice(1) : rows).flatMap((row): Line[] => {
    let name: string;
    let price: number | null;
    if (columns) {
      const cells = cellsIn(row, columns.mark);
      // A price like 1,200 is cut in two when commas separate the columns
      const whole = columns.price === columns.count - 1 && cells.length > columns.count;
      name = cells[columns.name] ?? '';
      price = priceIn(
        whole ? cells.slice(columns.price).join(columns.mark) : (cells[columns.price] ?? ''),
      );
    } else {
      const cells = row.includes('\t')
        ? row.split('\t')
        : // The first comma that has only a price after it
          (/^(.+?)[,;]\s*(\D{0,3}?[\d,]*\d(?:\.\d+)?)\s*$/.exec(row)?.slice(1) ?? [row]);
      name = (cells[0] ?? '').trim().replace(/^"(.*)"$/, '$1');
      price =
        cells
          .slice(1)
          .map(priceIn)
          .find((one) => one !== null) ?? null;
    }
    return name === '' ? [] : [{ name: name.slice(0, 100), price }];
  });
  // The last one counts when a name is there twice
  return [...new Map(lines.map((line) => [line.name.toLowerCase(), line])).values()];
}
