import type { SeriesSlot } from '@gamedev-tools/ui';
import { checkProject, loadProject, parseProject, type LoadResult } from '@gamedev-tools/format';
import example from '@gamedev-tools/format/example.json';
import { withColours } from './colours.ts';
import { isWeapon, weaponsOf, type LabProject, type Snapshot } from './lab.ts';
import { viewFor } from './view.ts';

function sampleProject(): LabProject {
  const result = loadProject(example);
  if (!result.ok || !result.project.damageModel) throw new Error('The sample project is broken');
  const { project } = result;
  // The example also has an item that isn't a weapon, which would only be confusing here.
  return withColours({
    ...project,
    items: project.items.filter(isWeapon),
    damageModel: result.project.damageModel,
  });
}

export function sample(): Snapshot {
  const project = sampleProject();
  return {
    project,
    view: viewFor(project, { armourId: 'light', bodyPartId: 'torso', metres: 50, maxMetres: 100 }),
  };
}

export type OpenResult = { ok: true; project: LabProject } | { ok: false; message: string };

const MAX_LISTED = 3;

function explain(result: Extract<LoadResult, { ok: false }>): string {
  if (result.reason !== 'invalid') return result.message;
  const listed = result.issues
    .slice(0, MAX_LISTED)
    .map(({ path, message }) => `${path.map(String).join('.')}: ${message}`);
  const more = result.issues.length - listed.length;
  return [result.message, ...listed, ...(more > 0 ? [`and ${String(more)} more`] : [])].join('\n');
}

type EarlierColours = Readonly<Record<string, SeriesSlot>>;

function forLab(result: LoadResult, earlier?: EarlierColours): OpenResult {
  if (!result.ok) return { ok: false, message: explain(result) };
  const { project } = result;
  if (weaponsOf(project).length === 0) {
    return { ok: false, message: 'This project has no weapons.' };
  }
  const duplicate = checkProject(project).find((problem) => problem.code === 'duplicate-id');
  if (duplicate) return { ok: false, message: `${duplicate.message}.` };
  return {
    ok: true,
    project: withColours(
      { ...project, damageModel: project.damageModel ?? sampleProject().damageModel },
      earlier,
    ),
  };
}

export const openText = (text: string): OpenResult => forLab(parseProject(text));
export const openRaw = (raw: unknown, earlier?: EarlierColours): OpenResult =>
  forLab(loadProject(raw), earlier);

export const toText = (project: LabProject): string => JSON.stringify(project, null, 2);

export function fileName(project: LabProject): string {
  const slug = project.name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 50)
    .replace(/^-+|-+$/g, '');
  return `${slug === '' ? 'project' : slug}.json`;
}
