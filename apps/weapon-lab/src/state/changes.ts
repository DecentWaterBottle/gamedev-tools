import {
  ArmourClassId,
  ItemId,
  type ArmourClass,
  type BodyPart,
  type Curve,
  type DamageModel,
  type WeaponStats,
} from '@gamedev-tools/format';
import type { SeriesSlot } from '@gamedev-tools/ui';
import { colourName, nextColour } from './colours.ts';
import {
  isWeapon,
  selectedWeapon,
  weaponsOf,
  type Lab,
  type LabProject,
  type Snapshot,
  type View,
  type Weapon,
} from './lab.ts';
import { show, viewFor } from './view.ts';

const snapshot = ({ project, view }: Snapshot): Snapshot => ({ project, view });

const withProject = (lab: Lab, project: LabProject): Lab => ({ ...lab, project, undo: null });

/** For changes that delete or replace something, so they can be undone. */
const undoable = (lab: Lab, message: string, next: Snapshot): Lab => ({
  ...next,
  undo: { message, before: snapshot(lab) },
});

export const undo = (lab: Lab): Lab => (lab.undo ? { ...lab.undo.before, undo: null } : lab);
export const dismissUndo = (lab: Lab): Lab => ({ ...lab, undo: null });

export const changeView = (lab: Lab, changes: Partial<View>): Lab => ({
  ...lab,
  view: { ...lab.view, ...changes },
});

export function setMaxMetres(lab: Lab, maxMetres: number): Lab {
  return changeView(lab, { maxMetres, metres: Math.min(lab.view.metres, maxMetres) });
}

export const renameProject = (lab: Lab, name: string): Lab =>
  withProject(lab, { ...lab.project, name });

// Weapons

function freeId(name: string, fallback: string, used: readonly string[]): string {
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 50)
    .replace(/^-+|-+$/g, '');
  const base = slug === '' ? fallback : slug;
  let id = base;
  for (let n = 2; used.includes(id); n++) id = `${base}-${String(n)}`;
  return id;
}

/** Adds a copy of a weapon under a new ID, in a new colour, selects it, and shows it if there is room. */
export function addWeapon(lab: Lab, from: Weapon, name: string): Lab {
  const { items } = lab.project;
  const id = ItemId.parse(
    freeId(
      name,
      'weapon',
      items.map((item) => item.id),
    ),
  );
  const weapon = { ...from.weapon, colour: nextColour(lab.project) };
  const project = { ...lab.project, items: [...items, { ...from, id, name, weapon }] };
  return { project, view: show({ ...lab.view, selected: id }, id), undo: null };
}

/** The last weapon can't be deleted. */
export function deleteWeapon(lab: Lab): Lab {
  const { project, view } = lab;
  const weapon = selectedWeapon(lab);
  const weapons = weaponsOf(project);
  const index = weapons.indexOf(weapon);
  const neighbour = weapons[index + 1] ?? weapons[index - 1];
  if (!neighbour) return lab;
  return undoable(lab, `Deleted ${weapon.name}.`, {
    project: { ...project, items: project.items.filter((item) => item !== weapon) },
    view: {
      ...view,
      selected: neighbour.id,
      shown: view.shown.filter((id) => id !== weapon.id),
    },
  });
}

function changeSelected(lab: Lab, change: (weapon: Weapon) => Weapon): Lab {
  const { selected } = lab.view;
  const items = lab.project.items.map((item) =>
    item.id === selected && isWeapon(item) ? change(item) : item,
  );
  return withProject(lab, { ...lab.project, items });
}

export const renameWeapon = (lab: Lab, name: string): Lab =>
  changeSelected(lab, (weapon) => ({ ...weapon, name }));

export const changeStats = (lab: Lab, stats: Partial<WeaponStats>): Lab =>
  changeSelected(lab, (item) => ({ ...item, weapon: { ...item.weapon, ...stats } }));

/** An empty archetype removes it. */
export function setArchetype(lab: Lab, archetype: string): Lab {
  return changeSelected(lab, (item) => {
    const { archetype: _, ...rest } = item.weapon;
    const weapon = archetype === '' ? rest : { ...rest, archetype };
    return { ...item, weapon: weapon };
  });
}

export const setColour = (lab: Lab, slot: SeriesSlot): Lab =>
  changeStats(lab, { colour: colourName(slot) });

/** null lets the tool pick a drawing. */
export function setIcon(lab: Lab, icon: string | null): Lab {
  return changeSelected(lab, (item) => {
    const { icon: _, ...rest } = item.weapon;
    return { ...item, weapon: icon === null ? rest : { ...rest, icon } };
  });
}

/** Sets the weapon's own multiplier. One that matches the shared multiplier is removed. */
export function setMultiplier(lab: Lab, bodyPart: BodyPart, multiplier: number): Lab {
  return changeSelected(lab, (item) => {
    const { bodyPartOverrides = [], ...rest } = item.weapon;
    const others = bodyPartOverrides.filter((o) => o.bodyPartId !== bodyPart.id);
    const overrides =
      multiplier === bodyPart.multiplier
        ? others
        : [...others, { bodyPartId: bodyPart.id, multiplier }];
    const weapon = overrides.length > 0 ? { ...rest, bodyPartOverrides: overrides } : rest;
    return { ...item, weapon: weapon };
  });
}

// Target and armour

export const changeModel = (lab: Lab, changes: Partial<DamageModel>): Lab =>
  withProject(lab, {
    ...lab.project,
    damageModel: { ...lab.project.damageModel, ...changes },
  });

export const setBodyPartMultiplier = (lab: Lab, id: string, multiplier: number): Lab =>
  changeModel(lab, {
    bodyParts: lab.project.damageModel.bodyParts.map((part) =>
      part.id === id ? { ...part, multiplier } : part,
    ),
  });

export const changeArmour = (lab: Lab, id: string, changes: Partial<ArmourClass>): Lab =>
  changeModel(lab, {
    armourClasses: lab.project.damageModel.armourClasses.map((armour) =>
      armour.id === id ? { ...armour, ...changes } : armour,
    ),
  });

export function setProtects(lab: Lab, armour: ArmourClass, part: BodyPart, on: boolean): Lab {
  const others = armour.protects.filter((id) => id !== part.id);
  return changeArmour(lab, armour.id, { protects: on ? [...others, part.id] : others });
}

export function addArmour(lab: Lab): Lab {
  const { armourClasses, bodyParts } = lab.project.damageModel;
  const ids = armourClasses.map((armour) => armour.id as string);
  let n = armourClasses.length + 1;
  while (ids.includes(`armour-${String(n)}`)) n++;
  const usual = bodyParts[1] ?? bodyParts[0];
  const armour: ArmourClass = {
    id: ArmourClassId.parse(`armour-${String(n)}`),
    name: `Armour ${String(n)}`,
    rating: 30,
    damageReduction: 0.4,
    protects: usual ? [usual.id] : [],
  };
  return changeModel(lab, { armourClasses: [...armourClasses, armour] });
}

export function deleteArmour(lab: Lab, armour: ArmourClass): Lab {
  const { damageModel } = lab.project;
  const armourClasses = damageModel.armourClasses.filter((other) => other !== armour);
  const { armourId } = lab.view;
  return undoable(lab, `Removed ${armour.name} armour.`, {
    project: { ...lab.project, damageModel: { ...damageModel, armourClasses } },
    view: { ...lab.view, armourId: armourId === armour.id ? null : armourId },
  });
}

// Curves

export interface CurveArea {
  minX: number;
  maxX: number;
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));
const hundredths = (value: number) => Math.round(value * 100) / 100;

/** Moves a point, keeping the points in order and inside the area. */
export function movePoint(
  curve: Curve,
  index: number,
  x: number,
  y: number,
  area: CurveArea,
): Curve {
  const point = curve.points[index];
  if (!point) return curve;
  const low = Math.max(area.minX, (curve.points[index - 1]?.x ?? -Infinity) + 1);
  const high = Math.min(area.maxX, (curve.points[index + 1]?.x ?? Infinity) - 1);
  const moved = {
    ...point,
    x: low <= high ? clamp(Math.round(x), low, high) : point.x,
    // A loaded file can have values over 100%.
    y: clamp(hundredths(y), 0, Math.max(1, point.y)),
  };
  return { ...curve, points: curve.points.with(index, moved) };
}

/** Adds a point after the last one, or in the widest gap when there is no room. */
export function addPoint(curve: Curve, area: CurveArea): Curve | null {
  const { points } = curve;
  const last = points.at(-1);
  if (last && last.x + 10 <= area.maxX) {
    const y = clamp(hundredths(last.y - 0.1), 0, 1);
    return { ...curve, points: [...points, { x: last.x + 10, y }] };
  }

  let widest = { index: 0, gap: 0 };
  points.forEach((point, i) => {
    const gap = point.x - (points[i - 1]?.x ?? point.x);
    if (gap > widest.gap) widest = { index: i, gap };
  });
  const [before, after] = [points[widest.index - 1], points[widest.index]];
  if (!before || !after || widest.gap < 2) return null;
  const middle = {
    x: Math.floor((before.x + after.x) / 2),
    y: hundredths((before.y + after.y) / 2),
  };
  return { ...curve, points: points.toSpliced(widest.index, 0, middle) };
}

export const removeLastPoint = (curve: Curve): Curve | null =>
  curve.points.length > 1 ? { ...curve, points: curve.points.slice(0, -1) } : null;

// Files

export const openProject = (lab: Lab, project: LabProject): Lab =>
  undoable(lab, `Opened ${project.name}.`, { project, view: viewFor(project) });

export const resetTo = (lab: Lab, fresh: Snapshot): Lab => undoable(lab, 'Sample restored.', fresh);
