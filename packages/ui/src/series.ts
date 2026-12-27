export const SERIES_SLOTS = [1, 2, 3, 4, 5, 6, 7, 8] as const;
export type SeriesSlot = (typeof SERIES_SLOTS)[number];

/** Colour for the user's data. Something keeps its slot when others are hidden or deleted. */
export const seriesColor = (slot: SeriesSlot) => `var(--series-${String(slot)})`;

/** The first slot not in use, or undefined when all eight are taken. */
export const nextSeriesSlot = (used: readonly SeriesSlot[]) =>
  SERIES_SLOTS.find((slot) => !used.includes(slot));
