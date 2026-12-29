import { describe, expect, it } from 'vitest';
import {
  averageHourly,
  dragGoal,
  evenOut,
  hoursAt,
  MOST_HOURS,
  moveGoal,
  newFlow,
  newGoal,
  playAverage,
  playMany,
  priceAt,
  savedBy,
  stepOf,
  stepsIn,
  withLength,
  withoutGoal,
  type Economy,
  type PlayerType,
} from './economy.ts';
import { DUNGEON, EXAMPLES, FARM, RPG, SAMPLE } from './examples.ts';

const player: PlayerType = { id: 'p', name: 'Player', color: 1, earns: 100, spends: 100 };

/** Earns 100 an hour, with one thing to buy for 500. */
const simple = (part: Partial<Economy> = {}): Economy => ({
  name: 'Test',
  money: 'gold',
  game: { on: false, name: 'game', minutes: 30 },
  start: 0,
  income: [newFlow({ name: 'Job', icon: 'coins', amount: 100 })],
  costs: [],
  goals: [newGoal({ id: 'a', name: 'A', price: 500 })],
  types: [player],
  ...part,
});
/** The hours each thing is bought at. */
const hours = (economy: Economy, type = player) =>
  playAverage(economy, type).bought.map((step) => hoursAt(economy, step));

describe('an average player', () => {
  it('buys things in order once they have the money', () => {
    expect(hours(simple())).toEqual([5]);
    expect(hours(simple({ start: 200 }))).toEqual([3]);
    const two = [newGoal({ name: 'A', price: 500 }), newGoal({ name: 'B', price: 100 })];
    expect(hours(simple({ goals: two }))).toEqual([5, 6]);
  });

  it('pays the costs, and keeps enough to pay them again', () => {
    const costs = [newFlow({ name: 'Food', icon: 'meat', amount: 50 })];
    expect(hours(simple({ costs }))).toEqual([11]);
  });

  it('pays a share of everything earned', () => {
    const costs = [newFlow({ name: 'Tax', icon: 'coins', amount: 50, share: true })];
    expect(hours(simple({ costs }))).toEqual([10]);
  });

  it('earns and spends by the type of player', () => {
    expect(hours(simple(), { ...player, earns: 200 })).toEqual([2.5]);
    const costs = [newFlow({ name: 'Food', icon: 'meat', amount: 50 })];
    expect(hours(simple({ costs }), { ...player, spends: 0 })).toEqual([5]);
  });

  it('earns more after buying something that helps', () => {
    const goals = [
      newGoal({ name: 'A', price: 500, earns: 100 }),
      newGoal({ name: 'B', price: 500 }),
    ];
    expect(hours(simple({ goals }))).toEqual([5, 7.5]);
  });

  it('waits for what is locked', () => {
    expect(hours(simple({ goals: [newGoal({ name: 'A', price: 500, from: 20 })] }))).toEqual([20]);
  });

  it('starts earning from an unlock after some hours, or after buying something', () => {
    const job = newFlow({ name: 'Job', icon: 'coins', amount: 100 });
    const extra = { name: 'Wood', icon: 'wood', amount: 100 };
    expect(hours(simple({ income: [job, newFlow({ ...extra, from: 3 })] }))).toEqual([4]);
    const goals = [newGoal({ id: 'a', name: 'A', price: 500 }), newGoal({ name: 'B', price: 400 })];
    const income = [job, newFlow({ ...extra, after: 'a' })];
    expect(hours(simple({ income, goals }))).toEqual([5, 7]);
  });

  it('earns more as time goes on', () => {
    const income = [newFlow({ name: 'Job', icon: 'coins', amount: 100, growth: 50 })];
    const economy = simple({ income, goals: [] });
    const { earned } = playAverage(economy, player);
    expect(earned[stepsIn(economy, 10) + 1]).toBeCloseTo(37.5);
  });

  it('notices when the money runs out', () => {
    const costs = [newFlow({ name: 'Food', icon: 'meat', amount: 150 })];
    const run = playAverage(simple({ costs }), player);
    expect(run.brokeAt).toBe(1);
    expect(run.bought).toEqual([]);
    expect(Math.min(...run.money)).toBe(0);
  });
});

describe('prices', () => {
  const [type = player] = SAMPLE.types;

  it.each(EXAMPLES.map(({ label, economy }) => [label, economy] as const))(
    'gets everything in %s to the hour asked for',
    (_, economy) => {
      economy.goals.forEach((goal, i) => {
        for (const wait of [2, 7.5, 20]) {
          const before = hours(economy, type)[i - 1] ?? 0;
          const wanted = Math.max(before + wait, goal.from);
          const price = priceAt(economy, type, i, wanted);
          expect(price).not.toBeNull();
          const goals = economy.goals.map((one, j) =>
            i === j ? { ...one, price: price ?? 0 } : one,
          );
          expect(hours({ ...economy, goals }, type)[i]).toBeCloseTo(wanted, 5);
        }
      });
    },
  );

  it('are round when they can be', () => {
    expect(priceAt(simple(), player, 0, 10)).toBe(1000);
  });

  it('are null when players have nothing to spend', () => {
    expect(priceAt(simple({ income: [] }), player, 0, 10)).toBeNull();
  });

  it('can be set to make every wait about the same', () => {
    const goals = evenOut(SAMPLE, type, 40);
    const at = hours({ ...SAMPLE, goals }, type);
    at.forEach((hour, i) => {
      expect(hour - (at[i - 1] ?? 0)).toBeCloseTo(10, 5);
    });
  });
});

describe('dragging', () => {
  it('changes the price, and swaps with what it passes', () => {
    const goals = [
      newGoal({ id: 'a', name: 'A', price: 500 }),
      newGoal({ id: 'b', name: 'B', price: 500 }),
    ];
    const economy = simple({ goals });
    expect(dragGoal(economy, player, 'b', 8).map(({ id, price }) => [id, price])).toEqual([
      ['a', 500],
      ['b', 300],
    ]);
    expect(dragGoal(economy, player, 'b', 2).map(({ id, price }) => [id, price])).toEqual([
      ['b', 200],
      ['a', 500],
    ]);
  });

  it('moves rows, and stops at the ends', () => {
    const goals = ['a', 'b', 'c'].map((id) => newGoal({ id, name: id, price: 1 }));
    const order = (from: number, to: number) =>
      moveGoal(goals, from, to)
        .map(({ id }) => id)
        .join('');
    expect(order(0, 2)).toBe('bca');
    expect(order(0, -1)).toBe('abc');
    expect(order(2, 3)).toBe('abc');
  });
});

describe('luck', () => {
  it('is the same every time, and spreads around the average', () => {
    const [, average = player] = SAMPLE.types;
    const luck = playMany(SAMPLE, average, MOST_HOURS);
    expect(playMany(SAMPLE, average, MOST_HOURS)).toEqual(luck);
    hours(SAMPLE, average).forEach((hour, i) => {
      expect(luck[i]?.lucky).toBeLessThan(hour);
      expect(luck[i]?.unlucky).toBeGreaterThan(hour);
    });
  });

  it('has no answer for what nobody can buy in time', () => {
    expect(playMany(simple(), player, 2)).toEqual([{ lucky: null, unlucky: null }]);
  });
});

describe('unlocks', () => {
  it('say how much sooner they get everything', () => {
    const wood = newFlow({ name: 'Wood', icon: 'wood', amount: 100, from: 1 });
    const economy = simple({ income: [...simple().income, wood] });
    expect(savedBy(economy, player, playAverage(economy, player), wood)).toBe(2);
    const only = simple({ income: [wood] });
    expect(savedBy(only, player, playAverage(only, player), wood)).toBeNull();
  });

  it('keep their time when the item that unlocked them is deleted', () => {
    const [axe] = FARM.goals;
    const [type = player] = FARM.types;
    const next = withoutGoal(FARM, playAverage(FARM, type), axe?.id ?? '');
    expect(next.goals).toHaveLength(FARM.goals.length - 1);
    const wood = next.income.find(({ name }) => name === 'Selling oak wood');
    expect(wood?.after).toBeNull();
    expect(wood?.from).toBeGreaterThan(0);
  });
});

describe('counting in games', () => {
  it.each([5, 20, 25, 30, 50, 600])('ends a game of %i minutes on a step', (minutes) => {
    const economy = simple({ game: { on: true, name: 'raid', minutes } });
    const steps = minutes / 60 / stepOf(economy);
    expect(steps).toBeCloseTo(Math.round(steps), 9);
    expect(stepOf(economy)).toBeLessThanOrEqual(0.25);
  });

  it.each([SAMPLE, RPG, DUNGEON, FARM])('gives about the same answer in $name', (economy) => {
    const [, type = player] = economy.types;
    const inGames = { ...economy, game: { ...economy.game, on: true } };
    const [one, other] = [hours(economy, type), hours(inGames, type)];
    expect(other).toHaveLength(one.length);
    one.forEach((hour, i) => {
      expect(Math.abs(hour - (other[i] ?? 0))).toBeLessThan(0.75);
    });
  });

  it('keeps what happens in each game when they get longer', () => {
    const economy = simple({ game: { on: true, name: 'raid', minutes: 30 } });
    expect(hours(economy)).toEqual([5]);
    expect(hours(withLength(economy, 60))).toEqual([10]);
  });

  it('starts things on time when the steps are thirds', () => {
    const goals = [newGoal({ name: 'A', price: 1, from: 40 / 3 })];
    const economy = simple({ goals, game: { on: true, name: 'run', minutes: 20 } });
    expect(hours(economy)[0]).toBeCloseTo(40 / 3, 9);
  });
});

it('averages what each thing comes to in an hour', () => {
  const costs = [newFlow({ id: 'tax', name: 'Tax', icon: 'coins', amount: 10, share: true })];
  const income = [newFlow({ id: 'job', name: 'Job', icon: 'coins', amount: 50, times: 4 })];
  const economy = simple({ costs, income, goals: [] });
  const average = averageHourly(economy, player, playAverage(economy, player), 40);
  expect(average.get('job')).toBeCloseTo(200);
  expect(average.get('tax')).toBeCloseTo(20);
});
