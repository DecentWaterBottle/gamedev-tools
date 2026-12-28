import { useEffect, useEffectEvent, useState } from 'react';

const WAIT_MS = 300;

/** Saves a value shortly after each change. Returns whether the last save worked. */
export function useAutosave<T>(value: T, save: (value: T) => boolean): boolean {
  const [saved, setSaved] = useState(true);
  const saveNow = useEffectEvent(() => save(value));

  useEffect(() => {
    const timer = setTimeout(() => {
      setSaved(saveNow());
    }, WAIT_MS);
    return () => {
      clearTimeout(timer);
    };
  }, [value]);

  // Don't lose a change made just before the page closes.
  useEffect(() => {
    const onPageHide = () => {
      saveNow();
    };
    window.addEventListener('pagehide', onPageHide);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
    };
  }, []);

  return saved;
}
