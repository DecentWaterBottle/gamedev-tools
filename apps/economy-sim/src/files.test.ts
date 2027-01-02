// @vitest-environment jsdom
import { loadProject, savedProject, type Project } from '@gamedev-tools/format';
import example from '@gamedev-tools/format/example.json';
import { SAMPLE_ITEMS, SAMPLE_TABLES } from '@gamedev-tools/loot-tables/sample';
import { isItemIcon } from '@gamedev-tools/pixel';
import { beforeEach, describe, expect, it } from 'vitest';
import { newGoal } from './economy.ts';
import { EXAMPLES, FARM, SAMPLE } from './examples.ts';
import { isExample, openText, restore, save, toText } from './files.ts';
import {
  addItem,
  forgetItem,
  itemsToAdd,
  projectOf,
  workFrom,
  workOn,
  type Work,
} from './project.ts';

const mine = workOn({ ...FARM, name: 'My farm', game: { on: true, name: 'day', minutes: 20 } });
const edited = (changes: object) => {
  const project = projectOf(workOn(SAMPLE));
  return JSON.stringify({ ...project, economy: { ...project.economy, ...changes } });
};
function open(text: string): Work {
  const result = openText(text);
  if (!result.ok) throw new Error(result.message);
  return result.work;
}
function project(raw: unknown): Project {
  const result = loadProject(raw);
  if (!result.ok) throw new Error(result.message);
  return result.project;
}
const weapons = project(example);
const loot: Project = {
  ...weapons,
  damageModel: undefined,
  items: SAMPLE_ITEMS,
  lootTables: SAMPLE_TABLES,
};
const [job] = projectOf(workOn(SAMPLE)).economy?.income ?? [];

describe('files', () => {
  it.each([...EXAMPLES.map(({ economy }) => workOn(economy)), mine])(
    'opens $economy.name',
    (work) => {
      const opened = open(toText(work));
      expect(opened.economy).toEqual(work.economy);
      expect(projectOf(opened)).toEqual(projectOf(work));
    },
  );

  it.each([
    ['{ oops', 'not valid JSON'],
    ['{}', 'not a project file'],
    [edited({ startingMoney: -1 }), 'startingMoney'],
    [edited({ playerTypes: [] }), 'playerTypes'],
    [edited({ session: { name: 'raid', minutes: 1, show: true } }), 'game.minutes'],
    [edited({ income: [job, job] }), 'used more than once'],
    [edited({ income: [{ ...job, afterItemId: 'gone' }] }), 'never buy'],
  ])('explains what is wrong with %s', (text, message) => {
    const result = openText(text);
    expect(result.ok ? '' : result.message).toContain(message);
  });
});

describe('sharing with the other tools', () => {
  it('opens their files with nothing to buy yet, and keeps everything in them', () => {
    for (const other of [weapons, loot]) {
      const work = workFrom(other);
      expect(work.economy.goals).toEqual([]);
      expect(itemsToAdd(work, other)).toEqual(other.items);
      const { economy: _, ...rest } = projectOf(work);
      expect(rest).toEqual(other);
    }
  });

  it('adds a weapon with its stats, and only changes what was edited', () => {
    const [weapon] = weapons.items;
    if (!weapon) throw new Error('Expected a weapon');
    const work = addItem(workOn(SAMPLE), weapon, weapons);
    const saved = projectOf(work);
    expect(saved.items.find(({ id }) => id === weapon.id)).toEqual({ ...weapon, price: 20000 });
    expect(saved.damageModel).toEqual(weapons.damageModel);
    expect(itemsToAdd(work, weapons)).not.toContain(weapon);
  });

  it('keeps fields it does not know', () => {
    const text = edited({ taxes: 1, income: [{ ...job, note: 'hi' }] });
    expect(projectOf(open(text)).economy).toMatchObject({ taxes: 1, income: [{ note: 'hi' }] });
  });

  it('only forgets an item that no other tool uses', () => {
    const ours = projectOf(
      workOn({ ...SAMPLE, goals: [newGoal({ id: 'a', name: 'A', price: 1 })] }),
    );
    expect(forgetItem(ours, 'a').items).toEqual([]);
    expect(forgetItem(loot, 'sniper')).toEqual(loot);
    const items = ours.items.map((item) => ({ ...item, rarity: 'rare' }));
    expect(forgetItem({ ...ours, items }, 'a').items).toHaveLength(1);
  });
});

describe('saving in the browser', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts with the sample, then restores what was saved', () => {
    expect(restore().economy).toBe(SAMPLE);
    expect(save(mine)).toBe(true);
    expect(restore().economy).toEqual(mine.economy);
    expect(savedProject(localStorage.getItem('economy-sim'))?.items).toHaveLength(4);
  });

  it('keeps a copy of work it cannot open', () => {
    localStorage.setItem('economy-sim', 'oops');
    expect(restore().economy).toBe(SAMPLE);
    expect(localStorage.getItem('economy-sim.unreadable')).toBe('oops');
  });

  it('knows an example from someone’s own work', () => {
    const { economy, small } = EXAMPLES[3];
    save(workOn(economy, small));
    expect(isExample(restore())).toBe(true);
    expect(isExample(mine)).toBe(false);
  });
});

it('only uses drawings that exist in the examples', () => {
  for (const { economy, icon } of EXAMPLES)
    for (const one of [...economy.income, ...economy.costs, ...economy.goals, { icon }])
      expect(isItemIcon(one.icon), one.icon).toBe(true);
});
