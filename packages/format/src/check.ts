import { z } from 'zod';
import { Project } from './schema.ts';
import { FORMAT_VERSION } from './version.ts';

type Path = readonly (string | number)[];

/** A problem in a project that still opens. */
export interface Diagnostic {
  severity: 'error' | 'warning';
  code: 'duplicate-id' | 'missing-reference' | 'unknown-field';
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
    // A newer file is expected to have fields this build doesn't know.
    ...(project.formatVersion <= FORMAT_VERSION ? findUnknownFields(Project, project, []) : []),
  ];
}
