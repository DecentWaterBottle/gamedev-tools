import { newFlow, newGoal, type Economy, type PlayerType } from './economy.ts';

/** The same IDs every time, so it's clear whether an example has been changed. */
const example = <P extends { name: string }, T>(make: (part: P) => T, part: P): T =>
  make({ id: part.name.toLowerCase().replace(/[^a-z]+/g, '-'), ...part });

const TYPES: readonly PlayerType[] = [
  { id: 'casual', name: 'Casual', color: 1, earns: 90, spends: 105 },
  { id: 'average', name: 'Average', color: 4, earns: 100, spends: 100 },
  { id: 'skilled', name: 'Skilled', color: 7, earns: 125, spends: 90 },
];

export const SAMPLE: Economy = {
  name: 'Example shooter',
  money: 'cash',
  game: { on: false, name: 'raid', minutes: 30 },
  start: 2000,
  income: [
    example(newFlow, {
      name: 'Selling loot',
      icon: 'backpack',
      amount: 1400,
      times: 1.1,
      growth: 5,
    }),
    example(newFlow, { name: 'Quest rewards', icon: 'scroll', amount: 1000, times: 0.5 }),
    example(newFlow, { name: 'Boss bounties', icon: 'skull', amount: 2000, times: 0.2, from: 15 }),
  ],
  costs: [
    example(newFlow, { name: 'Ammo', icon: 'ammo', amount: 180, times: 2 }),
    example(newFlow, {
      name: 'Replacing lost gear',
      icon: 'vest',
      amount: 900,
      times: 0.9,
      growth: 6,
    }),
    example(newFlow, { name: 'Repairs and healing', icon: 'medkit', amount: 240, times: 1.1 }),
    example(newFlow, { name: 'Trader’s cut', icon: 'coins', amount: 5, share: true }),
  ],
  goals: [
    example(newGoal, { name: 'Better helmet', icon: 'helmet', price: 2500 }),
    example(newGoal, {
      id: 'sniper',
      name: 'Sniper rifle',
      icon: 'sniper',
      price: 4000,
      earns: 12,
      costs: 5,
    }),
    example(newGoal, { name: 'Bunker keycard', icon: 'keycard', price: 11000, earns: 20 }),
    example(newGoal, { name: 'Bigger stash', icon: 'box', price: 20000 }),
  ],
  types: TYPES,
};

export const RPG: Economy = {
  name: 'Example RPG',
  money: 'gold',
  game: { on: false, name: 'session', minutes: 60 },
  start: 50,
  income: [
    example(newFlow, { name: 'Quests', icon: 'scroll', amount: 120, times: 0.8, growth: 20 }),
    example(newFlow, { name: 'Monster drops', icon: 'bone', amount: 60, times: 1, growth: 15 }),
    example(newFlow, { name: 'Treasure chests', icon: 'gem', amount: 250, times: 0.2 }),
    example(newFlow, {
      name: 'Selling oak wood',
      icon: 'wood',
      amount: 90,
      times: 0.7,
      from: 11,
      varies: 30,
    }),
    example(newFlow, { name: 'Dragon hunts', icon: 'bone', amount: 600, times: 0.2, from: 40 }),
  ],
  costs: [
    example(newFlow, { name: 'Potions', icon: 'potion-red', amount: 40, times: 1, growth: 15 }),
    example(newFlow, { name: 'Inns and travel', icon: 'map', amount: 25, times: 0.5 }),
    example(newFlow, { name: 'Repairs', icon: 'hammer', amount: 45, times: 0.4, growth: 15 }),
  ],
  goals: [
    example(newGoal, { name: 'Steel sword', icon: 'sword', price: 400, earns: 10 }),
    example(newGoal, { name: 'Good boots', icon: 'boots', price: 900 }),
    example(newGoal, { name: 'Magic staff', icon: 'staff', price: 2400, earns: 15, costs: 10 }),
    example(newGoal, { name: 'Royal ring', icon: 'ring', price: 6000 }),
    example(newGoal, { name: 'Crown', icon: 'crown', price: 14000 }),
  ],
  types: TYPES,
};

export const DUNGEON: Economy = {
  name: 'Example dungeon crawler',
  money: 'gold',
  game: { on: false, name: 'run', minutes: 20 },
  start: 0,
  income: [
    example(newFlow, { name: 'Gold from a run', icon: 'gold', amount: 90, times: 3, growth: 10 }),
    example(newFlow, { name: 'Boss beaten', icon: 'skull', amount: 200, times: 0.75 }),
  ],
  costs: [example(newFlow, { name: 'Snacks for the run', icon: 'meat', amount: 20, times: 3 })],
  goals: [
    example(newGoal, { name: 'Extra heart', icon: 'heart', price: 500, earns: 10 }),
    example(newGoal, { name: 'Lucky ring', icon: 'ring', price: 1200, earns: 20 }),
    example(newGoal, { name: 'Fire staff', icon: 'staff', price: 2500, earns: 10 }),
    example(newGoal, { name: 'Dragon shield', icon: 'shield', price: 5000 }),
  ],
  types: TYPES,
};

const AXE = example(newGoal, { name: 'Steel axe', icon: 'axe', price: 600 });
const ROD = example(newGoal, { name: 'Fishing rod', icon: 'fish', price: 1800 });
export const FARM: Economy = {
  name: 'Example farm',
  money: 'coins',
  game: { on: false, name: 'day', minutes: 15 },
  start: 100,
  income: [
    example(newFlow, {
      name: 'Selling crops',
      icon: 'apple',
      amount: 60,
      times: 4,
      growth: 20,
      varies: 25,
    }),
    example(newFlow, { name: 'Orders from town', icon: 'papers', amount: 150, times: 0.8 }),
    example(newFlow, {
      name: 'Selling oak wood',
      icon: 'wood',
      amount: 50,
      times: 3.2,
      after: AXE.id,
    }),
    example(newFlow, {
      name: 'Selling fish',
      icon: 'fish',
      amount: 110,
      times: 2.4,
      after: ROD.id,
      varies: 50,
    }),
  ],
  costs: [
    example(newFlow, { name: 'Seeds', icon: 'gunpowder', amount: 20, times: 4, growth: 10 }),
    example(newFlow, { name: 'Animal food', icon: 'bread', amount: 15, times: 4, from: 8 }),
  ],
  goals: [
    AXE,
    ROD,
    example(newGoal, { name: 'Barn', icon: 'hammer', price: 7000, earns: 20 }),
    example(newGoal, { name: 'Island ticket', icon: 'map', price: 15000, from: 30 }),
  ],
  types: TYPES,
};

export const BLANK: Economy = {
  name: 'My game',
  money: 'money',
  game: { on: false, name: 'game', minutes: 30 },
  start: 0,
  income: [example(newFlow, { name: 'Earnings', icon: 'coins', amount: 100, times: 2 })],
  costs: [],
  goals: [example(newGoal, { name: 'First item', price: 500 })],
  types: TYPES,
};

/** An item too cheap to save up for. */
export interface Small {
  id: string;
  name: string;
  icon: string;
  price: number;
}
const small = (icon: string, name: string, price: number, id = icon): Small => ({
  id,
  name,
  icon,
  price,
});

export const EXAMPLES = [
  {
    label: 'A shooter',
    about: 'Raids, loot, and losing your gear when you die',
    icon: 'rifle',
    economy: SAMPLE,
    small: [
      // The same items as in Loot Tables
      small('ammo', 'Rifle ammo', 90),

      small('medkit', 'Medkit', 350),
    ],
  },
  {
    label: 'An RPG',
    about: 'Quests, monsters, and new places to earn later on',
    icon: 'sword',
    economy: RPG,
    small: [small('potion-red', 'Health potion', 25), small('map', 'Region map', 60)],
  },
  {
    label: 'A dungeon crawler',
    about: 'Short runs with upgrades to buy in between',
    icon: 'skull',
    economy: DUNGEON,
    small: [small('potion-red', 'Health potion', 45), small('key', 'Spare key', 80)],
  },
  {
    label: 'A farming game',
    about: 'Better tools that give you new things to sell',
    icon: 'apple',
    economy: FARM,
    small: [small('bread', 'Lunch', 25), small('boots', 'Rain boots', 300)],
  },
  {
    label: 'A blank game',
    about: 'Just one way to earn and one thing to buy',
    icon: 'box',
    economy: BLANK,
    small: [],
  },
] as const;
