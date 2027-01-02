import {
  createProject,
  ItemId,
  withoutItem,
  type Economy as SavedEconomy,
  type EconomyFlow,
  type Item,
  type Project,
} from '@gamedev-tools/format';
import { iconOf } from '@gamedev-tools/loot-tables/loot';
import { SERIES_NAMES, SERIES_SLOTS } from '@gamedev-tools/ui';
import {
  newGoal,
  withoutGoal,
  type Economy,
  type Flow,
  type Goal,
  type PlayerType,
  type Run,
} from './economy.ts';
import { BLANK, type Small } from './examples.ts';
import type { Line } from './priceList.ts';

/** An economy, and the project it belongs to with everything the other tools know. */
export interface Work {
  economy: Economy;
  project: Project;
}

export const workOn = (economy: Economy, small: readonly Small[] = []): Work => ({
  economy,
  project: {
    ...createProject(economy.name),
    items: small.map((item) => ({ ...item, id: ItemId.parse(item.id) })),
  },
});

const flowFrom = ({ icon = 'coins', afterItemId, ...flow }: EconomyFlow): Flow => ({
  ...flow,
  icon,
  after: afterItemId ?? null,
});
const flowTo = ({ after, ...flow }: Flow): EconomyFlow => ({
  ...flow,
  ...(after !== null && { afterItemId: ItemId.parse(after) }),
});

const typeFrom = ({ colour, ...type }: SavedEconomy['playerTypes'][number], i: number) => ({
  ...type,
  color:
    SERIES_SLOTS.find((slot) => SERIES_NAMES[slot].toLowerCase() === colour) ??
    SERIES_SLOTS[i % SERIES_SLOTS.length] ??
    1,
});
const typeTo = ({ color, ...type }: PlayerType) => ({
  ...type,
  colour: SERIES_NAMES[color].toLowerCase(),
});

/** Reads a project's economy. One without gets a blank economy, ready for its items. */
export function workFrom(project: Project): Work {
  const { name, items, economy: saved } = project;
  if (!saved) return { project, economy: { ...BLANK, name, goals: [] } };
  const { moneyName, startingMoney, session, income, costs, goals, playerTypes } = saved;
  return {
    project,
    economy: {
      name,
      money: moneyName,
      start: startingMoney,
      game: { on: session.show, name: session.name, minutes: session.minutes },
      income: income.map(flowFrom),
      costs: costs.map(flowFrom),
      goals: goals.flatMap(({ itemId, ...goal }) => {
        const item = items.find(({ id }) => id === itemId);
        return item
          ? [{ ...goal, id: item.id, name: item.name, icon: iconOf(item), price: item.price ?? 0 }]
          : [];
      }),
      types: playerTypes.map(typeFrom),
    },
  };
}

/** The whole project, with the economy and its items as they are now. */
export function projectOf({ economy, project }: Work): Project {
  const goals = new Map(economy.goals.map((goal) => [goal.id, goal]));
  const update = (item: Item): Item => {
    const goal = goals.get(item.id);
    if (!goal) return item;
    const { name, icon, price } = goal;
    return { ...item, name, price, ...(icon !== iconOf(item) && { icon }) };
  };
  const have = new Set<string>(project.items.map(({ id }) => id));
  const added = economy.goals
    .filter(({ id }) => !have.has(id))
    .map(({ id, name, icon, price }) => ({ id: ItemId.parse(id), name, icon, price }));
  const { on, name, minutes } = economy.game;
  return {
    ...project,
    name: economy.name,
    items: [...project.items.map(update), ...added],
    economy: {
      ...project.economy,
      moneyName: economy.money,
      startingMoney: economy.start,
      session: { ...project.economy?.session, name, minutes, show: on },
      income: economy.income.map(flowTo),
      costs: economy.costs.map(flowTo),
      goals: economy.goals.map(({ id, name: _name, icon: _icon, price: _price, ...goal }) => ({
        ...goal,
        itemId: ItemId.parse(id),
      })),
      playerTypes: economy.types.map(typeTo),
    },
  };
}

/** What only this tool writes. An item with anything else belongs to another tool too. */
const OWN_FIELDS = new Set(['id', 'name', 'icon', 'price']);

/** Forgets an item nobody saves for any more, unless another tool uses it. */
export function forgetItem(project: Project, id: string): Project {
  const dropped = project.lootTables?.some(({ entries }) =>
    entries.some(({ itemId }) => itemId === id),
  );
  const ours = (item: Item) =>
    item.id === id && Object.keys(item).every((key) => OWN_FIELDS.has(key));
  return dropped ? project : { ...project, items: project.items.filter((item) => !ours(item)) };
}

/** The items of a project that players don't save up for yet. */
export const itemsToAdd = ({ economy }: Work, { items }: Project): Item[] =>
  items.filter(({ id }) => economy.goals.every((goal) => goal.id !== id));

/** Makes an item something to save up for, with everything other tools know about it. */
export function addItem({ economy, project }: Work, item: Item, from: Project): Work {
  const known = project.items.some(({ id }) => id === item.id);
  const damageModel = project.damageModel ?? from.damageModel;
  const goal: Goal = newGoal({
    id: item.id,
    name: item.name,
    icon: iconOf(item),
    price: item.price ?? economy.goals.at(-1)?.price ?? 1000,
  });
  return {
    economy: { ...economy, goals: [...economy.goals, goal] },
    project: known
      ? project
      : { ...project, items: [...project.items, item], ...(damageModel && { damageModel }) },
  };
}

/** What's in the price list: every item players don't save up for. */
export const listed = (work: Work): Item[] => itemsToAdd(work, work.project);

/** Adds many items at once, with everything other tools know about them. */
export function bringIn({ economy, project }: Work, items: readonly Item[], from: Project): Work {
  const damageModel = project.damageModel ?? from.damageModel;
  return {
    economy,
    project: {
      ...project,
      items: [...project.items, ...items],
      ...(damageModel && { damageModel }),
    },
  };
}

export const newItem = (name = 'New item', price?: number): Item => ({
  id: ItemId.parse(crypto.randomUUID()),
  name,
  ...(price !== undefined && { price }),
});

export function changeItems(
  { economy, project }: Work,
  ids: ReadonlySet<string>,
  change: (item: Item) => Partial<Item>,
): Work {
  const items = project.items.map((item) =>
    ids.has(item.id) ? { ...item, ...change(item) } : item,
  );
  return { economy, project: { ...project, items } };
}

/** Deletes items from the price list, and from any loot tables they're in. */
export const dropItems = ({ economy, project }: Work, ids: ReadonlySet<string>): Work => ({
  economy,
  project: [...ids].reduce(withoutItem, project),
});

/** Moves things players save up for into the price list. */
export function stopSaving(work: Work, run: Run, ids: ReadonlySet<string>): Work {
  return {
    economy: [...ids].reduce((economy, id) => withoutGoal(economy, run, id), work.economy),
    // With the names and prices they have now
    project: { ...work.project, items: projectOf(work).items },
  };
}

/** Sets the prices of items with these names, and adds the ones that are new. */
export function withLines(work: Work, lines: readonly Line[]): Work {
  const prices = new Map(lines.map(({ name, price }) => [name.toLowerCase(), price]));
  const priced = <T extends { name: string }>(one: T) => {
    const price = prices.get(one.name.toLowerCase());
    return price === undefined || price === null ? one : { ...one, price };
  };
  const { economy, project } = work;
  const have = new Set([...economy.goals, ...listed(work)].map(({ name }) => name.toLowerCase()));
  return {
    economy: { ...economy, goals: economy.goals.map(priced) },
    project: {
      ...project,
      items: [
        ...project.items.map(priced),
        ...lines
          .filter(({ name }) => !have.has(name.toLowerCase()))
          .map(({ name, price }) => newItem(name, price ?? undefined)),
      ],
    },
  };
}
