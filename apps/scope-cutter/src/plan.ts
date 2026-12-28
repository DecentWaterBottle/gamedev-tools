export const IMPORTANCE = [
  { id: 'must', label: 'Must', color: 'var(--series-1)' },
  { id: 'should', label: 'Should', color: 'var(--series-3)' },
  { id: 'could', label: 'Could', color: 'var(--series-4)' },
  { id: 'wont', label: "Won't", color: 'var(--control-border)' },
] as const;

export type Importance = (typeof IMPORTANCE)[number]['id'];

export const MOST_HOURS_A_WEEK = 80;
export const MOST_HOURS = 100_000;

export interface Feature {
  id: string;
  name: string;
  hours: number;
  importance: Importance;
  done?: boolean | undefined;
}

export interface Plan {
  name: string;
  hoursPerWeek: number;
  /** Such as "2027-06-01". */
  targetDate?: string | undefined;
  /** In the order to build them. */
  features: readonly Feature[];
  /** How many features, from the top, are above the cut line. */
  kept: number;
}

/** The rows of the list. The cut line is a row too, as null. */
export const rowsOf = ({ features, kept }: Plan): readonly (Feature | null)[] => [
  ...features.slice(0, kept),
  null,
  ...features.slice(kept),
];

/** Moves a feature, or the cut line, to another row. */
export function moveRow(plan: Plan, from: number, to: number): Plan {
  const rows = [...rowsOf(plan)];
  if (from === to || from < 0 || to < 0 || from >= rows.length || to >= rows.length) return plan;
  rows.splice(to, 0, ...rows.splice(from, 1));
  return {
    ...plan,
    features: rows.filter((row) => row !== null),
    kept: rows.indexOf(null),
  };
}

export const changeFeature = (plan: Plan, id: string, changes: Partial<Feature>): Plan => ({
  ...plan,
  features: plan.features.map((feature) =>
    feature.id === id ? { ...feature, ...changes } : feature,
  ),
});

/** Adds a feature just above the cut line. */
export const addFeature = (plan: Plan, feature: Feature): Plan => ({
  ...plan,
  features: plan.features.toSpliced(plan.kept, 0, feature),
  kept: plan.kept + 1,
});

export function deleteFeature(plan: Plan, id: string): Plan {
  const index = plan.features.findIndex((feature) => feature.id === id);
  if (index === -1) return plan;
  return {
    ...plan,
    features: plan.features.toSpliced(index, 1),
    kept: index < plan.kept ? plan.kept - 1 : plan.kept,
  };
}

/** An empty date removes the target. */
export function setTarget(plan: Plan, date: string): Plan {
  const { targetDate: _, ...rest } = plan;
  return date === '' ? rest : { ...rest, targetDate: date };
}

export const hoursOf = (features: readonly Feature[]): number =>
  features.reduce((sum, { hours }) => sum + hours, 0);

/** Finished features take no more time. */
export const hoursLeft = (features: readonly Feature[]): number =>
  hoursOf(features.filter(({ done }) => !done));

export const keptOf = ({ features, kept }: Plan): readonly Feature[] => features.slice(0, kept);

// Dates are days in the user's own time zone, at midnight.

export const startOfDay = (date: Date): Date =>
  new Date(date.getFullYear(), date.getMonth(), date.getDate());

export function parseDay(day: string): Date {
  const [year = 0, month = 1, date = 1] = day.split('-').map(Number);
  const parsed = new Date(2000, 0, 1);
  parsed.setFullYear(year, month - 1, date); // `new Date(27, …)` would mean 1927.
  return parsed;
}

export function dayOf(date: Date): string {
  const pad = (n: number, length: number) => String(n).padStart(length, '0');
  return [pad(date.getFullYear(), 4), pad(date.getMonth() + 1, 2), pad(date.getDate(), 2)].join(
    '-',
  );
}

// Rounded, because a day is an hour longer or shorter when the clocks change.
const daysBetween = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / 864e5);

/** The day some work is finished, starting on `today`. */
export function finishDate(hours: number, hoursPerWeek: number, today: Date): Date {
  const date = new Date(today);
  // The small amount stops a rounding error from adding a day.
  date.setDate(date.getDate() + Math.ceil((hours / hoursPerWeek) * 7 - 1e-9));
  return date;
}

/** For each feature, when it is finished if everything above it is built first. */
export const finishDates = ({ features, hoursPerWeek }: Plan, today: Date): Date[] =>
  features.map((_, i) => finishDate(hoursLeft(features.slice(0, i + 1)), hoursPerWeek, today));

export interface TargetCheck {
  /** Days left over. Below 0 when the plan is late. */
  spareDays: number;
  /** Hours that don't fit, rounded up. */
  hoursOver: number;
  /** Hours a week that would make it without cutting anything, or null if that is too many. */
  paceNeeded: number | null;
  /** Where the line goes to fit as much as possible, stopping at the first "Won't". */
  fits: number;
}

/** How a plan does against its target date. null when it has none, or the date has passed. */
export function checkTarget(plan: Plan, today: Date): TargetCheck | null {
  if (plan.targetDate === undefined) return null;
  const target = parseDay(plan.targetDate);
  const days = daysBetween(today, target);
  if (days <= 0) return null;
  const hours = hoursLeft(keptOf(plan));
  const pace = Math.ceil((hours * 7) / days - 1e-9);
  const dates = finishDates(plan, today);
  const firstOut = plan.features.findIndex(
    ({ importance, done }, i) => !done && (importance === 'wont' || (dates[i] ?? target) > target),
  );
  return {
    spareDays: daysBetween(finishDate(hours, plan.hoursPerWeek, today), target),
    hoursOver: Math.max(0, Math.ceil(hours - (days / 7) * plan.hoursPerWeek - 1e-9)),
    paceNeeded: pace <= MOST_HOURS_A_WEEK ? pace : null,
    fits: firstOut === -1 ? plan.features.length : firstOut,
  };
}

const feature = (name: string, hours: number, importance: Importance): Feature => ({
  id: name.toLowerCase().replaceAll(' ', '-'),
  name,
  hours,
  importance,
});

export const SAMPLE: Plan = {
  name: 'Example game',
  hoursPerWeek: 15,
  features: [
    feature('Main levels', 120, 'must'),
    feature('Combat', 90, 'must'),
    feature('Menus and settings', 30, 'must'),
    feature('Saving', 25, 'must'),
    feature('Sound and music', 60, 'should'),
    feature('Boss fights', 50, 'should'),
    feature('Controller support', 20, 'should'),
    feature('Crafting', 70, 'could'),
    feature('Photo mode', 20, 'could'),
    feature('Online co-op', 160, 'wont'),
  ],
  kept: 7,
};
