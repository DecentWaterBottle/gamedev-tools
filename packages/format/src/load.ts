import { z } from 'zod';
import { FORMAT_NAME, Project } from './schema.ts';
import { FORMAT_VERSION, MIN_READER_VERSION, migrate, migrations } from './version.ts';

export interface LoadIssue {
  path: readonly PropertyKey[];
  message: string;
}

export type LoadResult =
  | {
      ok: true;
      project: Project;
      /** Set when an older file was upgraded. */ migratedFrom?: number;
    }
  | {
      ok: false;
      reason: 'not-json' | 'not-a-project' | 'too-new' | 'invalid';
      message: string;
      issues: LoadIssue[];
    };

const Header = z.looseObject({
  format: z.literal(FORMAT_NAME),
  formatVersion: z.int().min(0),
  minReaderVersion: z.int().min(0),
});

const failure = (
  reason: Extract<LoadResult, { ok: false }>['reason'],
  message: string,
  error?: z.ZodError,
): LoadResult => ({
  ok: false,
  reason,
  message,
  issues: error?.issues.map(({ path, message }) => ({ path, message })) ?? [],
});

/**
 * Checks parsed JSON, upgrades it if it's from an older version, and returns the project.
 *
 * A newer file opens if its `minReaderVersion` allows it. It keeps its own version numbers, so
 * save it with them unchanged.
 */
export function loadProject(raw: unknown): LoadResult {
  const header = Header.safeParse(raw);
  if (!header.success) {
    return failure('not-a-project', 'This is not a project file.', header.error);
  }

  const { formatVersion, minReaderVersion } = header.data;
  if (minReaderVersion > FORMAT_VERSION) {
    return failure(
      'too-new',
      'This file was made with a newer version. Update the tool to open it.',
    );
  }

  const parsed = Project.safeParse(
    migrate(header.data, formatVersion, migrations, MIN_READER_VERSION),
  );
  if (!parsed.success) {
    return failure('invalid', 'This project file has missing or invalid values.', parsed.error);
  }

  return formatVersion < FORMAT_VERSION
    ? { ok: true, project: parsed.data, migratedFrom: formatVersion }
    : { ok: true, project: parsed.data };
}

/** Like `loadProject`, for the text of a file. */
export function parseProject(text: string): LoadResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return failure('not-json', 'This file is not valid JSON.');
  }
  return loadProject(raw);
}

/** The project inside what a tool saved in the browser, so tools can use each other's items. */
export function savedProject(text: string | null): Project | null {
  if (text === null) return null;
  try {
    const result = loadProject(z.object({ project: z.unknown() }).parse(JSON.parse(text)).project);
    return result.ok ? result.project : null;
  } catch {
    return null;
  }
}

const MAX_LISTED = 3;

/** What is wrong with a file, for the person who opened it. */
export function explainFailure(result: Extract<LoadResult, { ok: false }>): string {
  if (result.reason !== 'invalid') return result.message;
  const listed = result.issues
    .slice(0, MAX_LISTED)
    .map(({ path, message }) => `${path.map(String).join('.')}: ${message}`);
  const more = result.issues.length - listed.length;
  return [result.message, ...listed, ...(more > 0 ? [`and ${String(more)} more`] : [])].join('\n');
}

/** An empty project in the current format version. */
export function createProject(name: string): Project {
  return {
    format: FORMAT_NAME,
    formatVersion: FORMAT_VERSION,
    minReaderVersion: MIN_READER_VERSION,
    name,
    items: [],
  };
}
