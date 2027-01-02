import {
  checkProject,
  explainFailure,
  parseProject,
  savedProject,
  type LoadResult,
} from '@gamedev-tools/format';
import { loadText, saveText } from '@gamedev-tools/platform';
import { SERIES_SLOTS } from '@gamedev-tools/ui';
import { z } from 'zod';
import { GAME_MINUTES, MOST_HOURS, MOST_MONEY, MOST_TYPES } from './economy.ts';
import { EXAMPLES } from './examples.ts';
import { projectOf, workFrom, workOn, type Work } from './project.ts';

const id = z.string().min(1);
const name = z.string().min(1).max(200);
const icon = z.string().max(100);
const money = z.number().min(0).max(MOST_MONEY);
const hour = z.number().min(0).max(MOST_HOURS);
/** How much more or less players earn or spend. */
const extra = z.number().min(-90).max(500);

const Flow = z.object({
  id,
  name,
  icon,
  amount: money,
  share: z.boolean(),
  times: z.number().min(0).max(1_000_000),
  from: hour,
  after: z.string().nullable(),
  varies: z.number().min(0).max(100),
  growth: z.number().min(-90).max(200),
});

/** What this tool can work with, which is less than the file format allows. */
const Limits = z.object({
  name,
  money: name,
  game: z.object({
    on: z.boolean(),
    name,
    minutes: z.number().min(GAME_MINUTES.min).max(GAME_MINUTES.max),
  }),
  start: money,
  income: z.array(Flow),
  costs: z.array(Flow),
  goals: z.array(
    z.object({ id, name, icon, price: money, from: hour, earns: extra, costs: extra }),
  ),
  /** Of everything in the project. */
  prices: z.array(money),
  types: z
    .array(
      z.object({
        id,
        name,
        color: z.literal(SERIES_SLOTS),
        earns: z.number().min(0).max(500),
        spends: z.number().min(0).max(500),
      }),
    )
    .min(1)
    .max(MOST_TYPES),
});

export type OpenResult = { ok: true; work: Work } | { ok: false; message: string };

function forEconomy(result: LoadResult): OpenResult {
  if (!result.ok) return { ok: false, message: explainFailure(result) };
  const { project } = result;
  const problem = checkProject(project).find(
    ({ severity, path }) =>
      severity === 'error' && (path[0] === 'economy' || (path[0] === 'items' && path.length === 3)),
  );
  if (problem) return { ok: false, message: `${problem.message}.` };
  const work = workFrom(project);
  const issue = Limits.safeParse({
    ...work.economy,
    prices: project.items.map(({ price = 0 }) => price),
  }).error?.issues[0];
  return issue
    ? {
        ok: false,
        message: `This economy has a value that can’t be used here.\n${issue.path.map(String).join('.')}: ${issue.message}`,
      }
    : { ok: true, work };
}

export const openText = (text: string): OpenResult => forEconomy(parseProject(text));
export const toText = (work: Work): string => JSON.stringify(projectOf(work), null, 2);

const KEY = 'economy-sim';
/** Saved work that couldn't be opened is moved here, so it isn't overwritten. */
const UNREADABLE_KEY = 'economy-sim.unreadable';

/** The work saved in this browser, or the sample. */
export function restore(): Work {
  const text = loadText(KEY);
  const [sample] = EXAMPLES;
  if (text === null) return workOn(sample.economy, sample.small);
  const project = savedProject(text);
  const opened = project && forEconomy({ ok: true, project });
  if (opened?.ok) return opened.work;
  saveText(UNREADABLE_KEY, text);
  return workOn(sample.economy, sample.small);
}

/** Returns whether it was saved. The other tools save the same way, so they can read it. */
export const save = (work: Work): boolean =>
  saveText(KEY, JSON.stringify({ project: projectOf(work) }));

/** Whether it's exactly as an example came, so replacing it loses nothing. */
export function isExample(work: Work): boolean {
  // Opened files have their values in the order of the format, so compare them all that way
  const same = (one: Work) => {
    const opened = openText(toText(one));
    return opened.ok ? toText(opened.work) : '';
  };
  const text = same(work);
  return EXAMPLES.some(({ economy, small }) => same(workOn(economy, small)) === text);
}
