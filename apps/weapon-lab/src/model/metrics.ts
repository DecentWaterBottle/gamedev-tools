import type { Performance } from './performance.ts';

export const METRICS = [
  { id: 'ttk', label: 'Time to kill', higherIsBetter: false },
  { id: 'shots', label: 'Shots to kill', higherIsBetter: false },
  { id: 'damage', label: 'Damage per shot', higherIsBetter: true },
  { id: 'dps', label: 'Damage per second', higherIsBetter: true },
] as const;

export type Metric = (typeof METRICS)[number];
export type MetricId = Metric['id'];

export const metricById = (id: MetricId): Metric =>
  METRICS.find((metric) => metric.id === id) ?? METRICS[0];

export function metricValue(result: Performance, id: MetricId): number {
  switch (id) {
    case 'ttk':
      return result.timeToKillMs;
    case 'shots':
      return result.shotsToKill;
    case 'damage':
      return result.damagePerShot;
    case 'dps':
      return result.damagePerSecond;
  }
}

/** Best first. Ties keep their order. */
export function rank<T extends { result: Performance }>(entries: readonly T[], id: MetricId): T[] {
  const { higherIsBetter } = metricById(id);
  return entries.toSorted((a, b) => {
    const [x, y] = [metricValue(a.result, id), metricValue(b.result, id)];
    if (x === y) return 0; // Two weapons that can't kill are both Infinity.
    return higherIsBetter ? y - x : x - y;
  });
}
