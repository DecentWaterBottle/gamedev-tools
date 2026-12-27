import type { BodyPart, DamageModel, Item, Project, WeaponStats } from '@gamedev-tools/format';
import type { SeriesSlot } from '@gamedev-tools/ui';
import type { MetricId } from '../model/index.ts';

export type LabProject = Project & { damageModel: DamageModel };
export type Weapon = Item & { weapon: WeaponStats };

/** What is on screen. Saved in the browser, but not part of the project file. */
export interface View {
  /** Weapons on the chart. */
  shown: readonly string[];
  /** Chart colours. There are only eight, so some weapons may have none. */
  slots: Readonly<Record<string, SeriesSlot>>;
  selected: string;
  metric: MetricId;
  /** null for no armour. */
  armourId: string | null;
  bodyPartId: string;
  metres: number;
  /** Where the range axis ends. */
  maxMetres: number;
  /** The penetration curve is drawn from minus this to plus this. */
  penetrationSpan: number;
}

export interface Snapshot {
  project: LabProject;
  view: View;
}

export interface Lab extends Snapshot {
  /** Set after something is deleted or replaced, until the next change. */
  undo: { message: string; before: Snapshot } | null;
}

/** A change to the state. */
export type Update = (change: (lab: Lab) => Lab) => void;

export const isWeapon = (item: Item): item is Weapon => item.weapon !== undefined;
export const weaponsOf = (project: Project): Weapon[] => project.items.filter(isWeapon);

function known<T>(value: T | undefined): T {
  if (value === undefined) throw new Error('The view does not match the project');
  return value;
}

export const selectedWeapon = ({ project, view }: Snapshot): Weapon =>
  known(weaponsOf(project).find((weapon) => weapon.id === view.selected));

export const targetBodyPart = ({ project, view }: Snapshot): BodyPart =>
  known(project.damageModel.bodyParts.find((part) => part.id === view.bodyPartId));

export const targetArmour = ({ project, view }: Snapshot) =>
  project.damageModel.armourClasses.find((armour) => armour.id === view.armourId) ?? null;

export const target = (lab: Snapshot) => ({
  metres: lab.view.metres,
  bodyPart: targetBodyPart(lab),
  armour: targetArmour(lab),
});
