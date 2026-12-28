import { loadText, saveText } from '@gamedev-tools/platform';
import { SERIES_SLOTS } from '@gamedev-tools/ui';
import { z } from 'zod';
import { METRICS } from '../model/index.ts';
import { openRaw, sample } from './files.ts';
import type { Snapshot } from './lab.ts';
import { viewFor } from './view.ts';

const KEY = 'weapon-lab';
/** Saved work that couldn't be opened is moved here, so it isn't overwritten. */
const UNREADABLE_KEY = 'weapon-lab.unreadable';

// Anything unusable is dropped, and `viewFor` fills it in.
const SavedView = z.object({
  shown: z.array(z.string()).optional().catch(undefined),
  /** Colours, from before they were part of the project. */
  slots: z.record(z.string(), z.literal(SERIES_SLOTS)).optional().catch(undefined),
  selected: z.string().optional().catch(undefined),
  metric: z
    .enum(METRICS.map((metric) => metric.id))
    .optional()
    .catch(undefined),
  armourId: z.string().nullable().optional().catch(undefined),
  bodyPartId: z.string().optional().catch(undefined),
  metres: z.number().optional().catch(undefined),
  maxMetres: z.number().optional().catch(undefined),
});

const Saved = z.object({ project: z.unknown(), view: SavedView.catch({}) });

function parse(text: string): Snapshot | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  const saved = Saved.safeParse(raw);
  if (!saved.success) return null;
  const opened = openRaw(saved.data.project, saved.data.view.slots);
  if (!opened.ok) return null;
  const { slots: _, ...rest } = saved.data.view;
  const view = Object.fromEntries(Object.entries(rest).filter(([, value]) => value !== undefined));
  return { project: opened.project, view: viewFor(opened.project, view) };
}

/** The work saved in this browser, or the sample. */
export function restore(): Snapshot {
  const text = loadText(KEY);
  if (text === null) return sample();
  const saved = parse(text);
  if (saved) return saved;
  saveText(UNREADABLE_KEY, text);
  return sample();
}

/** Returns whether it was saved. */
export const save = ({ project, view }: Snapshot): boolean =>
  saveText(KEY, JSON.stringify({ project, view }));
