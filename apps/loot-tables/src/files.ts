import {
  checkProject,
  explainFailure,
  loadProject,
  parseProject,
  type LoadResult,
  type Project,
} from '@gamedev-tools/format';
import { loadText, saveText } from '@gamedev-tools/platform';
import { z } from 'zod';
import { newTable, SAMPLE, type LootProject } from './project.ts';

export type OpenResult = { ok: true; project: LootProject } | { ok: false; message: string };

function forLoot(result: LoadResult): OpenResult {
  if (!result.ok) return { ok: false, message: explainFailure(result) };
  const { project } = result;
  const problem = checkProject(project).find(
    ({ severity, path }) =>
      severity === 'error' &&
      (path[0] === 'lootTables' || (path[0] === 'items' && path.length === 3)),
  );
  if (problem) return { ok: false, message: `${problem.message}.` };
  const { lootTables = [] } = project;
  return {
    ok: true,
    project: { ...project, lootTables: lootTables.length > 0 ? lootTables : [newTable()] },
  };
}

export const openText = (text: string): OpenResult => forLoot(parseProject(text));
export const toText = (project: LootProject): string => JSON.stringify(project, null, 2);

const KEY = 'loot-tables';
/** Saved work that couldn't be opened is moved here, so it isn't overwritten. */
const UNREADABLE_KEY = 'loot-tables.unreadable';

export interface Work {
  project: LootProject;
  /** The table and the item on screen. */
  tableId: string;
  itemId: string;
}

export const SAMPLE_WORK: Work = { project: SAMPLE, tableId: 'weapon-crate', itemId: 'sniper' };

const Saved = z.object({ project: z.unknown(), tableId: z.string(), itemId: z.string() });

function parse(text: string): Work | null {
  try {
    const saved = Saved.parse(JSON.parse(text));
    const opened = forLoot(loadProject(saved.project));
    return opened.ok ? { ...saved, project: opened.project } : null;
  } catch {
    return null;
  }
}

/** The work saved in this browser, or the sample. */
export function restore(): Work {
  const text = loadText(KEY);
  if (text === null) return SAMPLE_WORK;
  const saved = parse(text);
  if (saved) return saved;
  saveText(UNREADABLE_KEY, text);
  return SAMPLE_WORK;
}

/** Returns whether it was saved. */
export const save = (work: Work): boolean => saveText(KEY, JSON.stringify(work));

/** Where Weapon Lab saves its work. Both tools are on the same site, so they share storage. */
export const WEAPON_LAB_KEY = 'weapon-lab';

/** The project inside what Weapon Lab saved. */
export function weaponLabProject(text: string | null): Project | null {
  if (text === null) return null;
  try {
    const { project } = z.object({ project: z.unknown() }).parse(JSON.parse(text));
    const result = loadProject(project);
    return result.ok ? result.project : null;
  } catch {
    return null;
  }
}
