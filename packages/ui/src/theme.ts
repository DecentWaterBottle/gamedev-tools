import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

const systemTheme = (): Theme =>
  window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

/** The current theme, applied to the whole page. Starts from `initial`, or the system setting. */
export function useTheme(initial?: Theme) {
  const [theme, setTheme] = useState<Theme>(() => initial ?? systemTheme());
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return [theme, setTheme] as const;
}
