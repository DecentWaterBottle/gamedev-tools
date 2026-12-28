import { nextSeriesSlot, SERIES_SLOTS, type SeriesSlot } from '@gamedev-tools/ui';
import { weaponsOf, type LabProject, type View } from './lab.ts';

export const MAX_SHOWN = SERIES_SLOTS.length;
export const LONGEST_RANGE = 5000;
export const SHORTEST_RANGE = 20;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

type Slots = View['slots'];

/** Puts a weapon on the chart. If every colour is taken, it gets one from a hidden weapon. */
export function show<T extends Pick<View, 'shown' | 'slots'>>(view: T, id: string): T {
  if (view.shown.includes(id) || view.shown.length >= MAX_SHOWN) return view;
  const shown = [...view.shown, id];
  if (view.slots[id] !== undefined) return { ...view, shown };

  const free = nextSeriesSlot(Object.values(view.slots));
  if (free !== undefined) return { ...view, shown, slots: { ...view.slots, [id]: free } };

  const hidden = Object.entries(view.slots).filter(([other]) => !view.shown.includes(other));
  const [donor] = hidden;
  if (!donor) return view;
  const slots: Slots = { ...withoutKey(view.slots, donor[0]), [id]: donor[1] };
  return { ...view, shown, slots };
}

/** Gives a weapon a colour before it is on the chart, if one is free. */
export function reserveSlot<T extends Pick<View, 'slots'>>(view: T, id: string): T {
  const free = nextSeriesSlot(Object.values(view.slots));
  if (view.slots[id] !== undefined || free === undefined) return view;
  return { ...view, slots: { ...view.slots, [id]: free } };
}

/** The weapon that has a colour, if any. */
export const ownerOf = ({ slots }: Pick<View, 'slots'>, slot: SeriesSlot): string | undefined =>
  Object.keys(slots).find((id) => slots[id] === slot);

/** A weapon without a colour has none to swap, so it can't take one that is on the chart. */
export function canTake(view: Pick<View, 'shown' | 'slots'>, id: string, slot: SeriesSlot) {
  const owner = ownerOf(view, slot);
  return view.slots[id] !== undefined || owner === undefined || !view.shown.includes(owner);
}

/** Gives a weapon a colour. A weapon that already has it gets this one's old colour. */
export function recolor(view: View, id: string, slot: SeriesSlot): View {
  if (!canTake(view, id, slot)) return view;
  const old = view.slots[id];
  const owner = ownerOf(view, slot);
  const others = owner === undefined ? view.slots : withoutKey(view.slots, owner);
  const swapped = owner === undefined || old === undefined ? {} : { [owner]: old };
  return { ...view, slots: { ...others, ...swapped, [id]: slot } };
}

export const hide = (view: View, id: string): View => ({
  ...view,
  shown: view.shown.filter((other) => other !== id),
});

export const withoutKey = (slots: Slots, id: string): Slots =>
  Object.fromEntries(Object.entries(slots).filter(([other]) => other !== id));

/** The view for a project, using whatever still makes sense from an earlier one. */
export function viewFor(project: LabProject, previous: Partial<View> = {}): View {
  const { damageModel } = project;
  const ids = weaponsOf(project).map((weapon) => weapon.id as string);
  const pick = (id: string | undefined, from: readonly string[]) =>
    id !== undefined && from.includes(id) ? id : (from[0] ?? '');

  const slots: Record<string, SeriesSlot> = {};
  for (const [id, slot] of Object.entries(previous.slots ?? {})) {
    if (ids.includes(id) && !Object.values(slots).includes(slot)) slots[id] = slot;
  }
  let chart: Pick<View, 'shown' | 'slots'> = { shown: [], slots };
  for (const id of previous.shown ?? ids.slice(0, 3)) {
    if (ids.includes(id)) chart = show(chart, id);
  }
  for (const id of ids) chart = reserveSlot(chart, id);

  const farthest = Math.max(
    ...weaponsOf(project).flatMap(({ weapon }) => weapon.falloff.points.map((point) => point.x)),
  );
  const widest = Math.max(...damageModel.penetrationCurve.points.map(({ x }) => Math.abs(x)));
  const maxMetres = clamp(
    Math.round(previous.maxMetres ?? Math.max(100, Math.ceil(farthest / 50) * 50)),
    SHORTEST_RANGE,
    LONGEST_RANGE,
  );
  const armourIds = damageModel.armourClasses.map((armour) => armour.id as string);
  const armourId = previous.armourId ?? null;

  return {
    ...chart,
    selected: pick(previous.selected, ids),
    metric: previous.metric ?? 'ttk',
    armourId: armourId !== null && armourIds.includes(armourId) ? armourId : null,
    bodyPartId: pick(
      previous.bodyPartId,
      damageModel.bodyParts.map((part) => part.id),
    ),
    metres: clamp(Math.round(previous.metres ?? maxMetres / 2), 0, maxMetres),
    maxMetres,
    penetrationSpan: Math.max(40, Math.ceil(widest / 10) * 10),
  };
}
