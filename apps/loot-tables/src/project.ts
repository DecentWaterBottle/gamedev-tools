import {
  createProject,
  ItemId,
  LootTableId,
  lootTableLeadsTo,
  withoutItem,
  type Item,
  type LootEntry,
  type LootTable,
  type Project,
} from '@gamedev-tools/format';
import { ITEM_ICONS } from '@gamedev-tools/pixel';
import { SAMPLE_ITEMS, SAMPLE_TABLES } from './sample.ts';

/** A project with at least one loot table. */
export type LootProject = Project & { lootTables: LootTable[] };
export type Change = (project: LootProject) => LootProject;

export const SAMPLE: LootProject = {
  ...createProject('Example game'),
  items: SAMPLE_ITEMS,
  lootTables: SAMPLE_TABLES,
};

export const NEW_ITEM_NAME = 'New item';

export const newTable = (): LootTable => ({
  id: LootTableId.parse(crypto.randomUUID()),
  name: 'New table',
  picksMin: 1,
  picksMax: 1,
  nothingWeight: 0,
  entries: [],
});

export const newItem = (): Item => ({
  id: ItemId.parse(crypto.randomUUID()),
  name: NEW_ITEM_NAME,
  rarity: 'common',
});

const newEntry = (drops: Pick<LootEntry, 'itemId'> | Pick<LootEntry, 'tableId'>): LootEntry => ({
  id: crypto.randomUUID(),
  ...drops,
  always: false,
  weight: 10,
  min: 1,
  max: 1,
});

export const changeTable =
  (id: string, change: (table: LootTable) => LootTable): Change =>
  (project) => ({
    ...project,
    lootTables: project.lootTables.map((table) => (table.id === id ? change(table) : table)),
  });

export const setEntry = (tableId: string, id: string, changes: Partial<LootEntry>): Change =>
  changeTable(tableId, (table) => ({
    ...table,
    entries: table.entries.map((entry) => (entry.id === id ? { ...entry, ...changes } : entry)),
  }));

export const deleteEntry = (tableId: string, id: string): Change =>
  changeTable(tableId, (table) => ({
    ...table,
    entries: table.entries.filter((entry) => entry.id !== id),
  }));

export const dropItem = (tableId: string, itemId: ItemId): Change =>
  changeTable(tableId, (table) => ({
    ...table,
    entries: [...table.entries, newEntry({ itemId })],
  }));

export const dropTable = (tableId: string, inside: LootTableId): Change =>
  changeTable(tableId, (table) => ({
    ...table,
    entries: [...table.entries, newEntry({ tableId: inside })],
  }));

export const addItem =
  (item: Item): Change =>
  (project) => ({ ...project, items: [...project.items, item] });

export const addTable =
  (table: LootTable): Change =>
  (project) => ({ ...project, lootTables: [...project.lootTables, table] });

export const copyOf = (table: LootTable): LootTable => ({
  ...table,
  id: newTable().id,
  name: `${table.name} copy`,
});

export const setItem =
  (id: string, changes: Partial<Item>): Change =>
  (project) => ({
    ...project,
    items: project.items.map((item) => (item.id === id ? { ...item, ...changes } : item)),
  });

/** Changes an item's drawing. An item nobody has named yet gets the name of the drawing. */
export const setItemIcon =
  (id: string, icon: string): Change =>
  (project) => {
    const unnamed = project.items.find((item) => item.id === id)?.name === NEW_ITEM_NAME;
    const label = ITEM_ICONS.flatMap(({ icons }) => icons).find((one) => one.id === icon)?.label;
    return setItem(id, { icon, ...(unnamed && label !== undefined && { name: label }) })(project);
  };

/** Also removes it from everything that uses it. */
export const deleteItem =
  (id: string): Change =>
  (project) =>
    withoutItem(project, id);

/** Also removes it from the tables that open it. The last table stays. */
export const deleteTable =
  (id: string): Change =>
  (project) =>
    project.lootTables.length === 1
      ? project
      : {
          ...project,
          lootTables: project.lootTables
            .filter((table) => table.id !== id)
            .map((table) => ({
              ...table,
              entries: table.entries.filter(({ tableId }) => tableId !== id),
            })),
        };

/** The items a table doesn't list yet, and the tables it can open without going round in circles. */
export function canAdd({ items, lootTables }: LootProject, table: LootTable) {
  const listed = new Set<string>(
    table.entries.map(({ itemId, tableId }) => itemId ?? tableId ?? ''),
  );
  return {
    items: items.filter(({ id }) => !listed.has(id)),
    tables: lootTables.filter(
      ({ id }) => id !== table.id && !listed.has(id) && !lootTableLeadsTo(lootTables, id, table.id),
    ),
  };
}

/** The items of another project that this one doesn't have. */
export function missingItems(project: LootProject, other: Project): Item[] {
  const have = new Set<string>(project.items.map(({ id }) => id));
  return other.items.filter(({ id }) => !have.has(id));
}

/** Adds them with everything the other tools know about them, such as a weapon's stats. */
export const addItems =
  (other: Project): Change =>
  (project) => {
    const damageModel = project.damageModel ?? other.damageModel;
    return {
      ...project,
      items: [...project.items, ...missingItems(project, other)],
      ...(damageModel && { damageModel }),
    };
  };
