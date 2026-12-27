import { useEffect, useState } from 'react';

export type Theme = 'light' | 'dark';

/** The theme already set on the page, or the system setting. */
function currentTheme(): Theme {
  const { theme } = document.documentElement.dataset;
  if (theme === 'light' || theme === 'dark') return theme;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/** The current theme, applied to the whole page. Starts from `initial` when given. */
export function useTheme(initial?: Theme) {
  const [theme, setTheme] = useState<Theme>(() => initial ?? currentTheme());
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return [theme, setTheme] as const;
}
