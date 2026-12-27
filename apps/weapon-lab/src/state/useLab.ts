import { useEffect, useEffectEvent, useState } from 'react';
import type { Lab } from './lab.ts';
import { restore, save } from './saved.ts';

/** The state of the tool, saved in the browser shortly after each change. */
export function useLab() {
  const [lab, update] = useState<Lab>(() => ({ ...restore(), undo: null }));
  const [saved, setSaved] = useState(true);
  const { project, view } = lab;

  useEffect(() => {
    const timer = setTimeout(() => {
      setSaved(save({ project, view }));
    }, 300);
    return () => {
      clearTimeout(timer);
    };
  }, [project, view]);

  // Don't lose a change made just before the page closes.
  const saveNow = useEffectEvent(() => {
    save({ project, view });
  });
  useEffect(() => {
    const onPageHide = () => {
      saveNow();
    };
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
    };
  }, []);

  return { lab, update, saved };
}
