import type { Project } from '@gamedev-tools/format';
import { nextSeriesSlot, SERIES_NAMES, SERIES_SLOTS, type SeriesSlot } from '@gamedev-tools/ui';
import { isWeapon, weaponsOf } from './lab.ts';

/** What a chart colour is called in the project file. */
export const colourName = (slot: SeriesSlot): string => SERIES_NAMES[slot].toLowerCase();

const slotNamed = (name: string | undefined) =>
  SERIES_SLOTS.find((slot) => colourName(slot) === name);

/** The chart colour of a weapon. The first one stands in for a name this tool doesn't know. */
export const slotOf = (weapon: { colour?: string | undefined }): SeriesSlot =>
  slotNamed(weapon.colour) ?? SERIES_SLOTS[0];

/** The colour for one more weapon: one that isn't used yet, while there are any. */
export const nextColour = (project: Project): string =>
  colourName(
    nextSeriesSlot(weaponsOf(project).flatMap(({ weapon }) => slotNamed(weapon.colour) ?? [])),
  );

/**
 * Gives a colour to every weapon that has none. `earlier` has the colours that older versions of
 * this tool kept outside the project.
 */
export function withColours<T extends Project>(
  project: T,
  earlier: Readonly<Record<string, SeriesSlot>> = {},
): T {
  const fill = (from: T, pick: (id: string, soFar: T) => string | undefined): T =>
    from.items.reduce((soFar, item, i) => {
      if (!isWeapon(item) || item.weapon.colour !== undefined) return soFar;
      const colour = pick(item.id, soFar);
      if (colour === undefined) return soFar;
      const weapon = { ...item.weapon, colour };
      return { ...soFar, items: soFar.items.with(i, { ...item, weapon }) };
    }, from);

  const kept = fill(project, (id) => {
    const slot = earlier[id];
    return slot === undefined ? undefined : colourName(slot);
  });
  return fill(kept, (_, soFar) => nextColour(soFar));
}
