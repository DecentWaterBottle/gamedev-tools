/** The format version this build writes. Raise it with every change to saved files. */
export const FORMAT_VERSION = 4;

/**
 * The oldest format version that can safely read what this build writes. Raise it only when an
 * older tool would fail or give wrong results, not for new optional fields.
 */
export const MIN_READER_VERSION = 0;

export type RawFile = Readonly<Record<string, unknown>>;

/** Turns a file of one version into the next. Must not modify its input. */
export type Migration = (file: RawFile) => RawFile;

/** `migrations[n]` turns version n into version n + 1. */
export const migrations: readonly Migration[] = [
  // Version 1 added the optional `icon` of a weapon.
  (file) => file,
  // Version 2 added the optional `colour` of a weapon.
  (file) => file,
  // Version 3 added optional loot tables, and the `icon` and `rarity` of an item.
  (file) => file,
  // Version 4 added the optional economy, and the `price` of an item.
  (file) => file,
];

/** Runs every migration from the file's version up to the newest. */
export function migrate(
  file: RawFile,
  fromVersion: number,
  steps: readonly Migration[],
  minReaderVersion: number,
): RawFile {
  if (fromVersion >= steps.length) return file;
  const migrated = steps.slice(fromVersion).reduce((current, step) => step(current), file);
  return { ...migrated, formatVersion: steps.length, minReaderVersion };
}
