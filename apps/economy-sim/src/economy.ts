/** The longest anything is worked out for. */
export const MOST_HOURS = 2000;
export const MOST_MONEY = 1_000_000_000;
export const MOST_TYPES = 6;
export const GAME_MINUTES = { min: 5, max: 600 };

export interface Flow {
  id: string;
  name: string;
  icon: string;
  /** Money, or a percentage of everything earned. */
  amount: number;
  share: boolean;
  /** How many times an hour it happens. A share is taken from everything, so it ignores this. */
  times: number;
  /** Hours played before it begins. */
  from: number;
  /** The thing that has to be bought before it begins, instead of a number of hours. */
  after: string | null;
  /** How far the amount can be from its usual size, in percent. */
  varies: number;
  /** Percent it changes by every 10 hours. */
  growth: number;
}
export interface Goal {
  id: string;
  name: string;
  icon: string;
  price: number;
  /** Hours played before it can be bought at all. */
  from: number;
  /** Percent added to all money in and out once it's bought. */
  earns: number;
  costs: number;
}
export interface PlayerType {
  id: string;
  name: string;
  /** Which of the site's colours for data. */
  color: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  /** Percent of the normal amounts. */
  earns: number;
  spends: number;
}
export interface Economy {
  name: string;
  /** What the game calls its money. */
  money: string;
  /** One go at it, such as a raid. When it's on, everything is shown in these instead of hours. */
  game: { on: boolean; name: string; minutes: number };
  /** What players begin with. */
  start: number;
  income: readonly Flow[];
  costs: readonly Flow[];
  /** In the order players buy them. */
  goals: readonly Goal[];
  types: readonly PlayerType[];
}

export const newFlow = (part: Partial<Flow> & Pick<Flow, 'name' | 'icon' | 'amount'>): Flow => ({
  id: crypto.randomUUID(),
  share: false,
  times: 1,
  from: 0,
  after: null,
  varies: 0,
  growth: 0,
  ...part,
});
export const newGoal = (part: Partial<Goal> & Pick<Goal, 'name' | 'price'>): Goal => ({
  id: crypto.randomUUID(),
  icon: 'box',
  from: 0,
  earns: 0,
  costs: 0,
  ...part,
});

/** Lets two hours that only differ by rounding count as the same. */
const TINY = 1e-6;

/** The hour a flow begins, or null while it hasn't. */
function startOf(economy: Economy, { from, after }: Flow, bought: readonly number[]) {
  if (after === null) return from;
  const step = bought[economy.goals.findIndex(({ id }) => id === after)];
  return step === undefined ? null : hoursAt(economy, step);
}

/** What a flow is worth when it happens. `earned` is only needed for a share. */
function sizeOf(
  { amount, share, growth }: Flow,
  start: number | null,
  hour: number,
  earned: number,
) {
  if (start === null || hour < start - TINY) return 0;
  const grown = growth === 0 ? amount : amount * (1 + growth / 100) ** ((hour - start) / 10);
  return share ? (Math.min(100, grown) / 100) * earned : grown;
}

/** The hour each unlock begins in a run. */
export const unlockedAt = (economy: Economy, run: Run, one: Flow) =>
  startOf(economy, one, run.bought);

/** The simulation moves on in short steps. */
export interface Run {
  /** After each step. The first is the starting money. */
  money: number[];
  /** What each step brought in. */
  earned: number[];
  /** What it takes to pay every cost once. */
  reserve: number[];
  /** The step each goal was bought in. */
  bought: number[];
  /** The first step they couldn't pay for something. */
  brokeAt: number | null;
}

/**
 * How many hours the simulation moves on at a time. A quarter of an hour, or a bit less so a game
 * always ends on a step.
 */
export const stepOf = ({ game }: Economy) =>
  game.on ? game.minutes / 60 / Math.ceil(game.minutes / 15) : 0.25;
export const stepsIn = (economy: Economy, hours: number) => Math.round(hours / stepOf(economy));
export const hoursAt = (economy: Economy, step: number) => step * stepOf(economy);

/** A type of player by its ID, or the first if it's gone. */
export function typeIn({ types }: Economy, id: string): PlayerType {
  const type = types.find((one) => one.id === id) ?? types[0];
  if (!type) throw new Error('There has to be a type of player');
  return type;
}

/** Purchases change what later steps bring in and cost. */
function changes(economy: Economy, type: PlayerType, owned: number) {
  let [earns, spends] = [type.earns / 100, type.spends / 100];
  for (const goal of economy.goals.slice(0, owned)) {
    earns *= 1 + goal.earns / 100;
    spends *= 1 + goal.costs / 100;
  }
  return { earns, spends };
}

function play(
  economy: Economy,
  type: PlayerType,
  random: (() => number) | null,
  hours = MOST_HOURS,
): Run {
  const { income, costs, goals, start } = economy;
  const length = stepOf(economy);
  const run: Run = {
    money: [start],
    earned: [0],
    reserve: [0],
    bought: [],
    brokeAt: null,
  };
  /** How much of it happens in one step. */
  const chance = ({ times, share, varies }: Flow) => {
    const usual = share ? 1 : times * length;
    if (!random) return usual;
    const whole = Math.floor(usual);
    const count = whole + (random() < usual - whole ? 1 : 0);
    return varies === 0 ? count : count * (1 + ((random() * 2 - 1) * varies) / 100);
  };
  const steps = Math.ceil(hours / length - TINY);
  let money = start;
  let { earns, spends } = changes(economy, type, 0);
  for (let step = 1; step <= steps; step++) {
    const hour = hoursAt(economy, step - 1);
    let [earned, spent, reserve] = [0, 0, 0];
    for (const one of income)
      earned += sizeOf(one, startOf(economy, one, run.bought), hour, 0) * chance(one) * earns;
    for (const one of costs) {
      const size =
        sizeOf(one, startOf(economy, one, run.bought), hour, earned) * (one.share ? 1 : spends);
      spent += size * chance(one);
      if (!one.share) reserve += size;
    }
    money += earned - spent;
    if (money < 0) {
      money = 0;
      run.brokeAt ??= step;
    }
    // One purchase a step at most
    const next = goals[run.bought.length];
    if (next && hoursAt(economy, step) >= next.from - TINY && money >= next.price + reserve) {
      money -= next.price;
      run.bought.push(step);
      ({ earns, spends } = changes(economy, type, run.bought.length));
    }
    run.money.push(money);
    run.earned.push(earned);
    run.reserve.push(reserve);
    // With random luck, only when things were bought matters
    if (random && run.bought.length === goals.length) break;
  }
  return run;
}

/** Someone with exactly average luck. */
export const playAverage = (economy: Economy, type: PlayerType) => play(economy, type, null);

/** What one flow comes to in an hour of play, at a point in an average run. */
export function hourlyAt(economy: Economy, type: PlayerType, run: Run, one: Flow, step: number) {
  const owned = run.bought.filter((when) => when < step).length;
  const { earns, spends } = changes(economy, type, owned);
  const size = sizeOf(
    one,
    startOf(economy, one, run.bought),
    hoursAt(economy, Math.max(0, step - 1)),
    run.earned[Math.max(1, step)] ?? 0,
  );
  const scale = economy.costs.includes(one) ? spends : earns;
  return one.share ? size / stepOf(economy) : size * scale * one.times;
}

const MOST_PLAYERS = 300;

/** For each goal, the hours by which a lucky and an unlucky player have it. */
export type Luck = readonly { lucky: number | null; unlucky: number | null }[];

/** Plays it many times with real luck. The same economy always gives the same answer. */
export function playMany(economy: Economy, type: PlayerType, hours: number): Luck {
  let seed = 7;
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // Fewer when it's long, so it never holds up the page
  const players = Math.min(MOST_PLAYERS, Math.max(5, Math.floor(6000 / Math.max(1, hours))) * 10);
  const runs = Array.from({ length: players }, () => play(economy, type, random, hours));
  const hour = (step: number | undefined) =>
    step === undefined || step === Infinity ? null : hoursAt(economy, step);
  return economy.goals.map((_, i) => {
    const when = runs.map(({ bought }) => bought[i] ?? Infinity).sort((a, b) => a - b);
    return { lucky: hour(when[players * 0.1]), unlucky: hour(when[players * 0.9]) };
  });
}

/** The roundest price above `low` and up to `high`. */
function roundest(low: number, high: number) {
  for (let power = 1_000_000; power >= 1; power /= 10)
    for (const size of [power, power / 2]) {
      const price = Math.floor(high / size) * size;
      if (price > low && Number.isInteger(price)) return price;
    }
  return Math.floor(high);
}

/**
 * The price that gets one thing bought at an hour, by a player with average luck, when everything
 * before it keeps its price. Null when they'd have no money for it.
 */
export function priceAt(economy: Economy, type: PlayerType, index: number, hour: number) {
  const goals = economy.goals.slice(0, index);
  const run = play({ ...economy, goals }, type, null);
  if (run.bought.length < index) return null;
  const least = Math.ceil((economy.goals[index]?.from ?? 0) / stepOf(economy) - TINY);
  const step = Math.max((run.bought.at(-1) ?? 0) + 1, least, stepsIn(economy, hour));
  const spare = (at: number) => (run.money[at] ?? 0) - (run.reserve[at] ?? 0);
  // What they could already have paid a step earlier would be bought too soon
  const early = step - 1 > (run.bought.at(-1) ?? 0) ? Math.max(0, spare(step - 1)) : 0;
  const price = roundest(early, Math.min(MOST_MONEY, spare(step)));
  return price > 0 ? price : null;
}

/** What each flow comes to in an hour, averaged over the first steps. */
export function averageHourly(economy: Economy, type: PlayerType, run: Run, steps: number) {
  return new Map(
    [...economy.income, ...economy.costs].map((one) => {
      let total = 0;
      for (let step = 1; step <= steps; step++) total += hourlyAt(economy, type, run, one, step);
      return [one.id, total / Math.max(1, steps)];
    }),
  );
}

/** Prices that make every wait about the same, and still finish at the same hour. */
export function evenOut(economy: Economy, type: PlayerType, end: number): readonly Goal[] {
  let goals = economy.goals;
  goals.forEach((_, i) => {
    const price = priceAt({ ...economy, goals }, type, i, (end * (i + 1)) / goals.length);
    if (price !== null) goals = goals.map((one, j) => (i === j ? { ...one, price } : one));
  });
  return goals;
}

/** Hours each unlock takes off buying everything. Null when they'd never manage it otherwise. */
export function savedBy(economy: Economy, type: PlayerType, run: Run, one: Flow): number | null {
  const without = playAverage(
    { ...economy, income: economy.income.filter((other) => other !== one) },
    type,
  );
  const [now, then] = [run.bought.at(-1), without.bought.at(-1)];
  if (without.bought.length < run.bought.length) return null;
  return now === undefined || then === undefined ? 0 : hoursAt(economy, then - now);
}

/** Everything without an item. What it unlocked keeps the hour it was unlocked at. */
export function withoutGoal(economy: Economy, run: Run, id: string): Economy {
  const freed = (one: Flow): Flow =>
    one.after === id
      ? { ...one, after: null, from: Math.max(1, Math.round(unlockedAt(economy, run, one) ?? 10)) }
      : one;
  return {
    ...economy,
    income: economy.income.map(freed),
    costs: economy.costs.map(freed),
    goals: economy.goals.filter((one) => one.id !== id),
  };
}

export function moveGoal(goals: readonly Goal[], from: number, to: number): readonly Goal[] {
  const next = [...goals];
  const [moved] = next.splice(from, 1);
  if (moved) next.splice(Math.max(0, to), 0, moved);
  return next;
}

/**
 * The items after one is dragged to an hour. Dragged past the one before it, the two swap, because
 * players now get it first.
 */
export function dragGoal(
  economy: Economy,
  type: PlayerType,
  id: string,
  hour: number,
): readonly Goal[] {
  let goals = economy.goals;
  let index = goals.findIndex((one) => one.id === id);
  const { bought } = playAverage(economy, type);
  while (index > 0 && hour < hoursAt(economy, bought[index - 1] ?? Infinity)) {
    goals = moveGoal(goals, index, index - 1);
    index--;
  }
  const price = priceAt({ ...economy, goals }, type, index, hour);
  return price === null
    ? economy.goals
    : goals.map((one) => (one.id === id ? { ...one, price } : one));
}

/** Games of another length. What happens in one stays the same, so it all moves in time. */
export function withLength(economy: Economy, minutes: number): Economy {
  const longer = minutes / economy.game.minutes;
  const stretch = (one: Flow): Flow => ({
    ...one,
    times: one.times / longer,
    from: Math.min(MOST_HOURS, one.from * longer),
  });
  return {
    ...economy,
    game: { ...economy.game, minutes },
    income: economy.income.map(stretch),
    costs: economy.costs.map(stretch),
    goals: economy.goals.map((one) => ({
      ...one,
      from: Math.min(MOST_HOURS, one.from * longer),
    })),
  };
}
