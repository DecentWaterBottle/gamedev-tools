import type { Metric, MetricId, Performance } from './model/index.ts';
import { metricValue, rank } from './model/index.ts';

const round = (value: number, places: number) => {
  const factor = 10 ** places;
  return String(Math.round(value * factor) / factor);
};

/** One decimal at most. */
export const one = (value: number) => round(value, 1);
/** Two decimals at most. */
export const two = (value: number) => round(value, 2);
export const percent = (share: number) => `${round(share * 100, 0)}%`;
export const metres = (value: number) => `${two(value)}\u00a0m`;

export const milliseconds = (value: number) =>
  value === Infinity ? 'No kill' : `${round(value, 0)}\u00a0ms`;

export const shots = (count: number) =>
  count === Infinity ? 'No kill' : `${String(count)}\u00a0${count === 1 ? 'shot' : 'shots'}`;

/** The lowest value with one decimal that is at least this, so that it is always enough. */
export const atLeast = (value: number) =>
  value === Infinity ? '–' : one(Math.ceil(value * 10 - 1e-6) / 10);

/** A result with its unit. */
export function metricText(result: Performance, id: MetricId): string {
  switch (id) {
    case 'ttk':
      return milliseconds(result.timeToKillMs);
    case 'shots':
      return shots(result.shotsToKill);
    case 'damage':
      return `${one(result.damagePerShot)} damage`;
    case 'dps':
      return `${one(result.damagePerSecond)} damage per second`;
  }
}

const WINS: Record<MetricId, string> = {
  ttk: 'kills fastest',
  shots: 'needs the fewest shots',
  damage: 'hits hardest',
  dps: 'deals the most',
};

/** The main result in one sentence. */
export function headline(
  entries: readonly { name: string; result: Performance }[],
  metric: Metric,
  range: number,
): string {
  const [best, second] = rank(entries, metric.id);
  if (!best) return 'No weapons ticked';
  const value = metricText(best.result, metric.id);
  const at = `at ${metres(range)}`;

  if (!second) return `${best.name} ${at}: ${value}`;
  if (metric.higherIsBetter ? metricValue(best.result, metric.id) === 0 : value === 'No kill') {
    return `No weapon can kill this target ${at}`;
  }
  const tied = entries.filter(({ result }) => metricText(result, metric.id) === value);
  if (tied.length > 2) return `${String(tied.length)} weapons tie ${at}: ${value}`;
  if (tied.length === 2) return `${best.name} and ${second.name} tie ${at}: ${value}`;
  return `${best.name} ${WINS[metric.id]} ${at}: ${value}`;
}
