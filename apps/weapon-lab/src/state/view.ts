import { weaponsOf, type LabProject, type View } from './lab.ts';

export const MAX_SHOWN = 8;
export const LONGEST_RANGE = 5000;
export const SHORTEST_RANGE = 20;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Puts a weapon on the chart, if there is room. */
export const show = (view: View, id: string): View =>
  view.shown.includes(id) || view.shown.length >= MAX_SHOWN
    ? view
    : { ...view, shown: [...view.shown, id] };

export const hide = (view: View, id: string): View => ({
  ...view,
  shown: view.shown.filter((other) => other !== id),
});

/** The view for a project, using whatever still makes sense from an earlier one. */
export function viewFor(project: LabProject, previous: Partial<View> = {}): View {
  const { damageModel } = project;
  const ids = weaponsOf(project).map((weapon) => weapon.id as string);
  const pick = (id: string | undefined, from: readonly string[]) =>
    id !== undefined && from.includes(id) ? id : (from[0] ?? '');

  const shown = (previous.shown ?? ids.slice(0, 3)).filter((id) => ids.includes(id));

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
    shown: [...new Set(shown)].slice(0, MAX_SHOWN),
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
