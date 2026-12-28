// @vitest-environment jsdom
import { loadProject, type Curve } from '@gamedev-tools/format';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  addArmour,
  addPoint,
  addWeapon,
  changeArmour,
  changeStats,
  changeView,
  deleteArmour,
  deleteWeapon,
  movePoint,
  openProject,
  removeLastPoint,
  renameProject,
  renameWeapon,
  resetTo,
  setArchetype,
  setIcon,
  setMaxMetres,
  setMultiplier,
  setProtects,
  undo,
} from './changes.ts';
import { fileName, openText, sample, toText } from './files.ts';
import { selectedWeapon, weaponsOf, type Lab, type LabProject } from './lab.ts';
import { PRESETS } from './presets.ts';
import { restore, save } from './saved.ts';
import { canTake, hide, recolor, show, viewFor } from './view.ts';

const lab = (): Lab => ({ ...sample(), undo: null });

function first<T>(list: readonly T[]): T {
  const [value] = list;
  if (value === undefined) throw new Error('Expected at least one entry');
  return value;
}

/** Every change must leave a file that opens again exactly as it was. */
function expectValid({ project }: { project: LabProject }) {
  expect(loadProject(JSON.parse(toText(project)))).toEqual({ ok: true, project });
}

function withWeapons(count: number): Lab {
  let state = lab();
  const { weapon } = first(PRESETS);
  while (weaponsOf(state.project).length < count) state = addWeapon(state, weapon, 'Gun');
  return state;
}

it('renames the project and its file', () => {
  const state = renameProject(lab(), 'My Game: Alpha');
  expect(state.project.name).toBe('My Game: Alpha');
  expect(fileName(state.project)).toBe('my-game-alpha.json');
  expectValid(state);
});

describe('weapons', () => {
  it.each(PRESETS)('adds a $label', ({ weapon }) => {
    const state = addWeapon(lab(), weapon, weapon.name);
    expect(selectedWeapon(state).name).toBe(weapon.name);
    expect(state.view.shown).toContain(state.view.selected);
    expectValid(state);
  });

  it('gives every weapon its own ID, whatever its name', () => {
    let state = lab();
    for (const name of ['Carbine', 'Carbine', '???', '銃', 'x'.repeat(200), 'x'.repeat(200)]) {
      state = addWeapon(state, first(weaponsOf(state.project)), name);
    }
    const ids = state.project.items.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toContain('carbine-2');
    expectValid(state);
  });

  it('changes only the selected weapon', () => {
    const before = lab();
    const state = renameWeapon(changeStats(before, { damage: 50 }), 'Big gun');
    expect(selectedWeapon(state)).toMatchObject({ name: 'Big gun', weapon: { damage: 50 } });
    expect(state.project.items.slice(1)).toEqual(before.project.items.slice(1));
    expectValid(state);
  });

  it('removes an empty type', () => {
    const state = setArchetype(lab(), '');
    expect(selectedWeapon(state).weapon).not.toHaveProperty('archetype');
    expectValid(state);
    expect(selectedWeapon(setArchetype(state, 'Rifle')).weapon.archetype).toBe('Rifle');
  });

  it('drops a multiplier that matches the shared one', () => {
    const head = first(lab().project.damageModel.bodyParts);
    const changed = setMultiplier(lab(), head, 3);
    expect(selectedWeapon(changed).weapon.bodyPartOverrides).toEqual([
      { bodyPartId: 'head', multiplier: 3 },
    ]);
    expectValid(changed);
    const back = setMultiplier(changed, head, head.multiplier);
    expect(selectedWeapon(back).weapon).not.toHaveProperty('bodyPartOverrides');
  });

  it('deletes a weapon and brings it back', () => {
    const before = lab();
    const state = deleteWeapon(before);
    expect(state.view).toMatchObject({ selected: 'compact-smg' });
    expect(state.view.shown).not.toContain('carbine');
    expect(state.undo?.message).toBe('Deleted Carbine.');
    expectValid(state);
    expect(undo(state)).toEqual(before);
  });

  it('keeps the last weapon', () => {
    let state = lab();
    for (let i = 0; i < 10; i++) state = deleteWeapon(state);
    expect(weaponsOf(state.project)).toHaveLength(1);
    expect(selectedWeapon(state).id).toBe('light-mg');
  });

  it('cannot undo a deletion after another change', () => {
    expect(changeStats(deleteWeapon(lab()), { damage: 1 }).undo).toBeNull();
  });
});

describe('chart colours', () => {
  it('gives every weapon a colour while there are enough', () => {
    expect(Object.values(lab().view.slots).toSorted()).toEqual([1, 2, 3, 4, 5]);
  });

  it('keeps a colour when the weapon is hidden and shown again', () => {
    const { view } = lab();
    const slot = view.slots.carbine;
    expect(show(hide(view, 'carbine'), 'carbine').slots.carbine).toBe(slot);
  });

  it('shows eight at most, each with its own colour', () => {
    const { view } = withWeapons(12);
    expect(view.shown).toHaveLength(8);
    const slots = view.shown.map((id) => view.slots[id]);
    expect(new Set(slots).size).toBe(8);
    expect(slots).not.toContain(undefined);
  });

  it('takes a colour from a hidden weapon when none are left', () => {
    const state = withWeapons(12);
    const waiting = weaponsOf(state.project).find((w) => !(w.id in state.view.slots));
    const id = waiting?.id ?? '';
    expect(show(state.view, id)).toBe(state.view);
    const view = show(hide(state.view, 'carbine'), id);
    expect(view.slots[id]).toBe(state.view.slots.carbine);
    expect(view.slots).not.toHaveProperty('carbine');
  });

  it('takes a free colour, or swaps with the weapon that has it', () => {
    const { view } = lab();
    const { carbine, 'compact-smg': smg } = view.slots;
    if (carbine === undefined || smg === undefined) throw new Error('Expected colours');
    expect(recolor(view, 'carbine', 8).slots).toEqual({ ...view.slots, carbine: 8 });
    const swapped = { ...view.slots, carbine: smg, 'compact-smg': carbine };
    expect(recolor(view, 'carbine', smg).slots).toEqual(swapped);
    expect(recolor(view, 'carbine', carbine).slots).toEqual(view.slots);
  });

  it('never takes a colour off the chart', () => {
    const { project, view } = withWeapons(12);
    const id = weaponsOf(project).find((w) => !(w.id in view.slots))?.id ?? '';
    const slot = view.slots.carbine ?? 1;
    expect(canTake(view, id, slot)).toBe(false);
    expect(recolor(view, id, slot)).toBe(view);
    const { slots } = recolor(hide(view, 'carbine'), id, slot);
    expect(slots[id]).toBe(slot);
    expect(slots).not.toHaveProperty('carbine');
  });
});

describe('armour', () => {
  it('adds, changes and removes a class', () => {
    let state = addArmour(lab());
    const armour = state.project.damageModel.armourClasses.at(-1);
    if (!armour) throw new Error('Expected armour');
    const head = first(state.project.damageModel.bodyParts);
    state = changeArmour(state, armour.id, { rating: 55, name: 'Titan' });
    expectValid(state);
    const titan = state.project.damageModel.armourClasses.at(-1) ?? armour;
    state = setProtects(state, titan, head, true);
    expect(state.project.damageModel.armourClasses.at(-1)).toMatchObject({
      name: 'Titan',
      rating: 55,
      protects: ['torso', 'head'],
    });
    expectValid(state);
  });

  it('falls back to no armour when the chosen class is removed', () => {
    const before = lab();
    const state = deleteArmour(before, first(before.project.damageModel.armourClasses));
    expect(state.view.armourId).toBeNull();
    expect(undo(state)).toEqual(before);
  });
});

describe('curves', () => {
  const area = { minX: 0, maxX: 100 };
  const curve = (...points: [number, number][]): Curve => ({
    interpolation: 'linear',
    points: points.map(([x, y]) => ({ x, y })),
  });
  const points = (c: Curve | null) => c?.points.map(({ x, y }) => [x, y]);

  it('keeps points in order and inside the area', () => {
    const c = curve([0, 1], [30, 1], [80, 0.7]);
    expect(points(movePoint(c, 1, 200, 5, area))?.[1]).toEqual([79, 1]);
    expect(points(movePoint(c, 1, -50, -5, area))?.[1]).toEqual([1, 0]);
    expect(points(movePoint(c, 2, 200, 0.333, area))?.[2]).toEqual([100, 0.33]);
  });

  it('leaves x alone when neighbours leave no room', () => {
    const c = curve([0, 1], [0.5, 1], [1, 0.7]);
    expect(points(movePoint(c, 1, 50, 0.5, area))?.[1]).toEqual([0.5, 0.5]);
  });

  it('keeps a loaded value over 100% when moving sideways', () => {
    expect(points(movePoint(curve([0, 1.2]), 0, 5, 1.2, area))).toEqual([[5, 1.2]]);
  });

  it('adds a point at the end, then in the widest gap, until there is no room', () => {
    expect(points(addPoint(curve([0, 1], [80, 0.7]), area))?.[2]).toEqual([90, 0.6]);
    expect(points(addPoint(curve([0, 1], [100, 0.5]), area))?.[1]).toEqual([50, 0.75]);
    expect(addPoint(curve([99, 1], [100, 0.5]), area)).toBeNull();
  });

  it('keeps at least one point', () => {
    expect(points(removeLastPoint(curve([0, 1], [5, 0])))).toEqual([[0, 1]]);
    expect(removeLastPoint(curve([0, 1]))).toBeNull();
  });
});

describe('files', () => {
  const file = (change: (project: LabProject) => object) =>
    JSON.stringify(change(sample().project));

  it('opens what it saved', () => {
    const { project } = withWeapons(9);
    expect(openText(toText(project))).toEqual({ ok: true, project });
  });

  it('keeps data from other tools', () => {
    const text = file((p) => ({
      ...p,
      items: [{ id: 'medkit', name: 'Medkit' }, ...p.items],
      recipes: [1],
    }));
    const opened = openText(text);
    if (!opened.ok) throw new Error(opened.message);
    const state = deleteWeapon(openProject(lab(), opened.project));
    expect(state.project).toMatchObject({ recipes: [1] });
    expect(first(state.project.items).id).toBe('medkit');
  });

  it('adds the sample target when a file has none', () => {
    const opened = openText(file(({ damageModel: _, ...rest }) => rest));
    expect(opened).toEqual({ ok: true, project: sample().project });
  });

  it.each([
    ['nonsense', 'hello', 'not valid JSON'],
    ['another file', '{}', 'not a project file'],
    ['no weapons', file((p) => ({ ...p, items: [] })), 'no weapons'],
    ['a repeated ID', file((p) => ({ ...p, items: [...p.items, ...p.items] })), 'more than once'],
    ['a bad value', file((p) => ({ ...p, name: '' })), 'name: '],
  ])('explains %s', (_, text, message) => {
    const opened = openText(text);
    expect(opened.ok ? '' : opened.message).toContain(message);
  });

  it('fits the view to the file', () => {
    let state = changeStats(lab(), {
      falloff: { interpolation: 'linear', points: [{ x: 620, y: 1 }] },
    });
    state = openProject(state, state.project);
    expect(state.view).toMatchObject({ maxMetres: 650, metres: 325, armourId: null });
    expect(state.view.shown).toHaveLength(3);
  });

  it('names the file after the project', () => {
    const { project } = sample();
    expect(fileName(project)).toBe('example-shooter.json');
    expect(fileName({ ...project, name: '???' })).toBe('project.json');
  });

  it('can undo a reset', () => {
    const edited = changeStats(lab(), { damage: 99 });
    const state = resetTo(edited, sample());
    expect(selectedWeapon(state).weapon.damage).toBe(34);
    expect(undo(state)).toEqual(edited);
  });
});

describe('view', () => {
  it('moves the range in when the axis gets shorter', () => {
    const state = setMaxMetres(changeView(lab(), { metres: 90 }), 60);
    expect(state.view).toMatchObject({ metres: 60, maxMetres: 60 });
  });

  it('ignores anything that no longer exists', () => {
    const view = viewFor(sample().project, {
      shown: ['gone', 'light-mg', 'light-mg'],
      slots: { gone: 1, 'light-mg': 5 },
      selected: 'gone',
      armourId: 'gone',
      bodyPartId: 'gone',
      metres: 9999,
    });
    expect(view).toMatchObject({
      shown: ['light-mg'],
      slots: { 'light-mg': 5 },
      selected: 'carbine',
      armourId: null,
      bodyPartId: 'head',
      metres: 100,
    });
  });
});

describe('icons', () => {
  it('sets one, keeps it in the file, and goes back to automatic', () => {
    const before = lab();
    const state = setIcon(before, 'bow');
    expect(selectedWeapon(state).weapon.icon).toBe('bow');
    expect(openText(toText(state.project))).toEqual({ ok: true, project: state.project });
    expect(setIcon(state, null).project).toEqual(before.project);
  });
});

describe('saving in the browser', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('starts with the sample', () => {
    expect(restore()).toEqual(sample());
  });

  it('restores the project and the view', () => {
    const { project, view } = changeView(withWeapons(10), {
      metric: 'dps',
      metres: 12,
      armourId: null,
      shown: [],
    });
    expect(save({ project, view })).toBe(true);
    expect(restore()).toEqual({ project, view });
  });

  it('drops a broken view but keeps the project', () => {
    const { project } = changeStats(lab(), { damage: 77 });
    localStorage.setItem(
      'weapon-lab',
      JSON.stringify({ project, view: { metric: 'x', shown: 4 } }),
    );
    expect(restore()).toEqual({ project, view: viewFor(project) });
  });

  it.each(['oops', '{"project":{"format":"other"}}'])('keeps a copy of %s', (text) => {
    localStorage.setItem('weapon-lab', text);
    expect(restore()).toEqual(sample());
    expect(localStorage.getItem('weapon-lab.unreadable')).toBe(text);
  });
});
