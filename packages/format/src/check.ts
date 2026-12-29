import { z } from 'zod';
import { Project, type EconomyFlow, type LootTable } from './schema.ts';
import { FORMAT_VERSION } from './version.ts';

type Path = readonly (string | number)[];

/** A problem in a project that still opens. */
export interface Diagnostic {
  severity: 'error' | 'warning';
  code: 'duplicate-id' | 'missing-reference' | 'endless-loop' | 'unknown-field';
  message: string;
  path: Path;
}

function findDuplicates(ids: readonly string[], what: string, pathTo: (i: number) => Path) {
  const seen = new Set<string>();
  return ids.flatMap((id, i): Diagnostic[] => {
    if (!seen.has(id)) {
      seen.add(id);
      return [];
    }
    const message = `${what} "${id}" is used more than once`;
    return [{ severity: 'error', code: 'duplicate-id', message, path: pathTo(i) }];
  });
}

/** Fields the schema doesn't know, which are usually typos. */
function findUnknownFields(schema: unknown, value: unknown, path: Path): Diagnostic[] {
  if (schema instanceof z.ZodOptional) return findUnknownFields(schema.unwrap(), value, path);
  if (schema instanceof z.ZodArray && Array.isArray(value)) {
    return value.flatMap((entry, i) => findUnknownFields(schema.element, entry, [...path, i]));
  }
  if (schema instanceof z.ZodObject && typeof value === 'object' && value !== null) {
    const shape: Readonly<Record<string, unknown>> = schema.shape;
    return Object.entries(value).flatMap(([key, child]): Diagnostic[] => {
      const childPath = [...path, key];
      if (Object.hasOwn(shape, key)) return findUnknownFields(shape[key], child, childPath);
      const message = `Unknown field "${key}"`;
      return [{ severity: 'warning', code: 'unknown-field', message, path: childPath }];
    });
  }
  return [];
}

/** Whether opening one loot table can lead to opening another, or itself again. */
export function lootTableLeadsTo(tables: readonly LootTable[], from: string, to: string): boolean {
  const seen = new Set<string>();
  const search = (id: string): boolean => {
    if (seen.has(id)) return false;
    seen.add(id);
    const inside = tables.find((table) => table.id === id)?.entries ?? [];
    return inside.some(
      ({ tableId }) => tableId !== undefined && (tableId === to || search(tableId)),
    );
  };
  return search(from);
}

function checkLootTables({ items, lootTables = [] }: Project): Diagnostic[] {
  const itemIds = new Set<string>(items.map(({ id }) => id));
  const tableIds = new Set<string>(lootTables.map(({ id }) => id));
  const missing = (what: string, path: Path): Diagnostic => ({
    severity: 'error',
    code: 'missing-reference',
    message: `${what} does not exist`,
    path,
  });
  return [
    ...findDuplicates(
      lootTables.map(({ id }) => id),
      'Loot table ID',
      (i) => ['lootTables', i, 'id'],
    ),
    ...lootTables.flatMap(({ id, name, entries }, t): Diagnostic[] => [
      ...findDuplicates(
        entries.map((entry) => entry.id),
        'Loot entry ID',
        (i) => ['lootTables', t, 'entries', i, 'id'],
      ),
      ...entries.flatMap(({ itemId, tableId }, i) => {
        const path = ['lootTables', t, 'entries', i];
        if (itemId !== undefined && !itemIds.has(itemId))
          return [missing(`Item "${itemId}"`, [...path, 'itemId'])];
        if (tableId !== undefined && !tableIds.has(tableId))
          return [missing(`Loot table "${tableId}"`, [...path, 'tableId'])];
        return [];
      }),
      ...(lootTableLeadsTo(lootTables, id, id)
        ? [
            {
              severity: 'error' as const,
              code: 'endless-loop' as const,
              message: `Loot table "${name}" ends up opening itself`,
              path: ['lootTables', t],
            },
          ]
        : []),
    ]),
  ];
}

function checkEconomy({ items, economy }: Project): Diagnostic[] {
  if (!economy) return [];
  const { income, costs, goals, playerTypes } = economy;
  const itemIds = new Set<string>(items.map(({ id }) => id));
  const goalIds = goals.map(({ itemId }) => itemId);
  const flows = [
    ...income.map((flow, i) => ({ ...flow, path: ['economy', 'income', i] })),
    ...costs.map((flow, i) => ({ ...flow, path: ['economy', 'costs', i] })),
  ];
  return [
    ...findDuplicates(
      flows.map(({ id }) => id),
      'Economy ID',
      (i) => [...(flows[i]?.path ?? []), 'id'],
    ),
    ...findDuplicates(goalIds, 'Economy item', (i) => ['economy', 'goals', i, 'itemId']),
    ...findDuplicates(
      playerTypes.map(({ id }) => id),
      'Player type ID',
      (i) => ['economy', 'playerTypes', i, 'id'],
    ),
    ...goalIds.flatMap((id, i): Diagnostic[] =>
      itemIds.has(id)
        ? []
        : [
            {
              severity: 'error',
              code: 'missing-reference',
              message: `Item "${id}" does not exist`,
              path: ['economy', 'goals', i, 'itemId'],
            },
          ],
    ),
    ...flows.flatMap(({ name, afterItemId, path }): Diagnostic[] =>
      afterItemId === undefined || goalIds.includes(afterItemId)
        ? []
        : [
            {
              severity: 'error',
              code: 'missing-reference',
              message: `"${name}" waits for an item that players never buy`,
              path: [...path, 'afterItemId'],
            },
          ],
    ),
  ];
}

/**
 * The project without an item, or anything that needs it. What it unlocked in the economy is
 * there from the start instead.
 */
export function withoutItem<P extends Project>(project: P, id: string): P {
  const { items, lootTables, economy } = project;
  const freed = (flow: EconomyFlow): EconomyFlow => {
    if (flow.afterItemId !== id) return flow;
    const { afterItemId: _, ...rest } = flow;
    return rest;
  };
  return {
    ...project,
    items: items.filter((item) => item.id !== id),
    ...(lootTables && {
      lootTables: lootTables.map((table) => ({
        ...table,
        entries: table.entries.filter(({ itemId }) => itemId !== id),
      })),
    }),
    ...(economy && {
      economy: {
        ...economy,
        income: economy.income.map(freed),
        costs: economy.costs.map(freed),
        goals: economy.goals.filter(({ itemId }) => itemId !== id),
      },
    }),
  };
}

/** Finds problems the schema can't: repeated IDs, broken references and likely typos. */
export function checkProject(project: Project): Diagnostic[] {
  const { items, damageModel } = project;
  const bodyParts = damageModel?.bodyParts ?? [];
  const armourClasses = damageModel?.armourClasses ?? [];
  const bodyPartIds = new Set<string>(bodyParts.map((part) => part.id));

  const bodyPartReferences = (ids: readonly string[], pathTo: (i: number) => Path) => [
    ...findDuplicates(ids, 'Body part', pathTo),
    ...ids.flatMap((id, i): Diagnostic[] => {
      if (bodyPartIds.has(id)) return [];
      const message = `Body part "${id}" does not exist`;
      return [{ severity: 'error', code: 'missing-reference', message, path: pathTo(i) }];
    }),
  ];

  return [
    ...findDuplicates(
      items.map((item) => item.id),
      'Item ID',
      (i) => ['items', i, 'id'],
    ),
    ...findDuplicates(
      bodyParts.map((part) => part.id),
      'Body part ID',
      (i) => ['damageModel', 'bodyParts', i, 'id'],
    ),
    ...findDuplicates(
      armourClasses.map((armour) => armour.id),
      'Armour class ID',
      (i) => ['damageModel', 'armourClasses', i, 'id'],
    ),
    ...armourClasses.flatMap((armour, a) =>
      bodyPartReferences(armour.protects, (i) => [
        'damageModel',
        'armourClasses',
        a,
        'protects',
        i,
      ]),
    ),
    ...items.flatMap((item, n) =>
      bodyPartReferences(
        (item.weapon?.bodyPartOverrides ?? []).map((override) => override.bodyPartId),
        (i) => ['items', n, 'weapon', 'bodyPartOverrides', i, 'bodyPartId'],
      ),
    ),
    ...checkLootTables(project),
    ...checkEconomy(project),
    // A newer file is expected to have fields this build doesn't know.
    ...(project.formatVersion <= FORMAT_VERSION ? findUnknownFields(Project, project, []) : []),
  ];
}
