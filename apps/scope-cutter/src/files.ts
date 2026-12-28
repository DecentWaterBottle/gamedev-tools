import { loadText, saveText } from '@gamedev-tools/platform';
import { z } from 'zod';
import { IMPORTANCE, MOST_HOURS, MOST_HOURS_A_WEEK, SAMPLE, type Plan } from './plan.ts';

const FORMAT = 'gamedev-scope-plan';
/** Raise it with every change to saved files, and keep opening the older ones. 2 added `done`. */
const FORMAT_VERSION = 2;

const name = z.string().min(1).max(100);

const PlanFile = z
  .object({
    name,
    hoursPerWeek: z.int().min(1).max(MOST_HOURS_A_WEEK),
    targetDate: z.iso.date().optional(),
    features: z
      .array(
        z.object({
          id: z.string().min(1),
          name,
          hours: z.number().min(0).max(MOST_HOURS),
          importance: z.enum(IMPORTANCE.map(({ id }) => id)),
          done: z.boolean().optional(),
        }),
      )
      .refine((features) => new Set(features.map(({ id }) => id)).size === features.length, {
        error: 'Two features have the same ID',
      }),
    kept: z.int().min(0),
  })
  .refine(({ features, kept }) => kept <= features.length, {
    error: 'The line is below the last feature',
    path: ['kept'],
  });

const Header = z.object({ format: z.literal(FORMAT), formatVersion: z.int().min(1) });

export type OpenResult = { ok: true; plan: Plan } | { ok: false; message: string };

const MAX_LISTED = 3;

export function openText(text: string): OpenResult {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, message: 'This file is not valid JSON.' };
  }
  const header = Header.safeParse(raw);
  if (!header.success) return { ok: false, message: 'This is not a Scope Cutter file.' };
  if (header.data.formatVersion > FORMAT_VERSION) {
    const message = 'This file was made with a newer version. Update the tool to open it.';
    return { ok: false, message };
  }
  const parsed = PlanFile.safeParse(raw);
  if (parsed.success) return { ok: true, plan: parsed.data };
  const { issues } = parsed.error;
  const listed = issues
    .slice(0, MAX_LISTED)
    .map(({ path, message }) => `${path.map(String).join('.')}: ${message}`);
  const more = issues.length - listed.length;
  return {
    ok: false,
    message: [
      'This file has missing or invalid values.',
      ...listed,
      ...(more > 0 ? [`and ${String(more)} more`] : []),
    ].join('\n'),
  };
}

export const toText = (plan: Plan): string =>
  JSON.stringify({ format: FORMAT, formatVersion: FORMAT_VERSION, ...plan }, null, 2);

const KEY = 'scope-cutter';
/** Saved work that couldn't be opened is moved here, so it isn't overwritten. */
const UNREADABLE_KEY = 'scope-cutter.unreadable';

/** The plan saved in this browser, or the sample. */
export function restore(): Plan {
  const text = loadText(KEY);
  if (text === null) return SAMPLE;
  const opened = openText(text);
  if (opened.ok) return opened.plan;
  saveText(UNREADABLE_KEY, text);
  return SAMPLE;
}

/** Returns whether it was saved. */
export const save = (plan: Plan): boolean => saveText(KEY, toText(plan));
