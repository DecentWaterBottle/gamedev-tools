import { useAutosave } from '@gamedev-tools/ui';
import { useMemo, useState } from 'react';
import type { Lab } from './lab.ts';
import { restore, save } from './saved.ts';

/** The state of the tool, saved in the browser shortly after each change. */
export function useLab() {
  const [lab, update] = useState<Lab>(() => ({ ...restore(), undo: null }));
  const { project, view } = lab;
  const saved = useAutosave(
    useMemo(() => ({ project, view }), [project, view]),
    save,
  );
  return { lab, update, saved };
}
