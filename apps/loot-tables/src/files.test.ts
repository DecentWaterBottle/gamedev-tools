import { checkProject, type Project } from '@gamedev-tools/format';
import example from '@gamedev-tools/format/example.json';
import { describe, expect, it } from 'vitest';
import { openText, toText, weaponLabProject } from './files.ts';
import { chanceOf } from './loot.ts';
import {
  addItem,
  addWeapons,
  canAdd,
  copyOf,
  deleteItem,
  deleteTable,
  dropTable,
  missingWeapons,
  newItem,
  SAMPLE,
  setItemIcon,
} from './project.ts';

const [crate, bag, safe] = SAMPLE.lootTables;
if (!crate || !bag || !safe) throw new Error('The sample needs three tables');

const opened = (project: object) => {
  const result = openText(JSON.stringify(project));
  if (!result.ok) throw new Error(result.message);
  return result.project;
};
const problemWith = (project: object) => {
  const result = openText(JSON.stringify(project));
  return result.ok ? null : result.message;
};

describe('files', () => {
  it('has a sample without problems', () => {
    expect(checkProject(SAMPLE)).toEqual([]);
  });

  it('opens what it saves, unchanged', () => {
    expect(openText(toText(SAMPLE))).toEqual({ ok: true, project: SAMPLE });
  });

  it('opens a Weapon Lab file, with an empty table to start from', () => {
    const project = opened(example);
    expect(project.lootTables).toHaveLength(1);
    expect(project.damageModel).toEqual(example.damageModel);
  });

  it('refuses tables that would go wrong', () => {
    const loop = dropTable(bag.id, crate.id)(SAMPLE);
    expect(problemWith(loop)).toContain('ends up opening itself');
    expect(problemWith({ ...SAMPLE, items: [] })).toContain('does not exist');
    expect(problemWith({ ...SAMPLE, items: [...SAMPLE.items, ...SAMPLE.items] })).toContain(
      'more than once',
    );
    expect(problemWith({ ...SAMPLE, lootTables: [{ ...safe, picksMin: 9 }] })).toContain(
      'picksMin cannot be higher',
    );
    expect(openText('{').ok).toBe(false);
  });
});

describe('changes', () => {
  it('removes a deleted item from every table', () => {
    const project = deleteItem('bandage')(SAMPLE);
    expect(checkProject(project)).toEqual([]);
    expect(chanceOf(project.lootTables, crate.id, 'bandage')).toBe(0);
  });

  it('removes a deleted table from the tables that open it, and keeps the last one', () => {
    let project = deleteTable(bag.id)(SAMPLE);
    expect(checkProject(project)).toEqual([]);
    expect(project.lootTables).toHaveLength(2);
    for (const { id } of SAMPLE.lootTables) project = deleteTable(id)(project);
    expect(project.lootTables).toHaveLength(1);
  });

  it('only offers tables that do not lead back', () => {
    expect(canAdd(SAMPLE, bag).tables.map(({ id }) => id)).toEqual([safe.id]);
    expect(canAdd(SAMPLE, crate).tables.map(({ id }) => id)).toEqual([safe.id]);
  });

  it('copies a table under a new ID', () => {
    const copy = copyOf(crate);
    expect(copy.id).not.toBe(crate.id);
    expect(copy.entries).toEqual(crate.entries);
  });

  it('names a new item after its icon, but keeps a name someone typed', () => {
    const item = newItem();
    const project = setItemIcon(item.id, 'sword')(addItem(item)(SAMPLE));
    expect(project.items.at(-1)).toMatchObject({ name: 'Sword', icon: 'sword' });
    const renamed = setItemIcon('ammo', 'apple')(SAMPLE);
    expect(renamed.items[0]).toMatchObject({ name: 'Rifle ammo', icon: 'apple' });
  });
});

describe('Weapon Lab', () => {
  const lab = weaponLabProject(JSON.stringify({ project: example, view: {} })) as Project;

  it('reads its saved work, and ignores anything else', () => {
    expect(lab.items).toHaveLength(example.items.length);
    expect(weaponLabProject(null)).toBeNull();
    expect(weaponLabProject('{')).toBeNull();
    expect(weaponLabProject('{"project":1}')).toBeNull();
  });

  it('adds its weapons once, with what they need to open there', () => {
    const count = missingWeapons(SAMPLE, lab).length;
    const project = addWeapons(lab)(SAMPLE);
    expect(count).toBeGreaterThan(0);
    expect(project.items).toHaveLength(SAMPLE.items.length + count);
    expect(missingWeapons(project, lab)).toEqual([]);
    expect(checkProject(project)).toEqual([]);
    expect(opened(project)).toEqual(project);
  });
});
