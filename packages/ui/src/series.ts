export const SERIES_SLOTS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export type SeriesSlot = (typeof SERIES_SLOTS)[number];

/** What to call each colour. */
export const SERIES_NAMES: Readonly<Record<SeriesSlot, string>> = {
  1: 'Blue',
  2: 'Orange',
  3: 'Teal',
  4: 'Yellow',
  5: 'Pink',
  6: 'Green',
  7: 'Purple',
  8: 'Red',
};

/** Colour for the user's data. Something keeps its slot when others are hidden or deleted. */
export const seriesColor = (slot: SeriesSlot) => `var(--series-${String(slot)})`;

/** The least used slot, and the first of those if there are several. */
export function nextSeriesSlot(used: readonly SeriesSlot[]): SeriesSlot {
  const uses = (slot: SeriesSlot) => used.filter((other) => other === slot).length;
  return SERIES_SLOTS.reduce((best, slot) => (uses(slot) < uses(best) ? slot : best));
}
