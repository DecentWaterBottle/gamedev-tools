import type { ReactNode } from 'react';
import { Button } from './Button.tsx';
import type { Theme } from './theme.ts';

interface AppBarProps {
  tool: string;
  /** Name of the open project. */
  project?: string;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  onHelp: () => void;
  /** File actions, such as Import and Export. */
  children?: ReactNode;
}

/** The bar at the top of every tool. Theme and Help always come first, then file actions. */
export function AppBar({ tool, project, theme, onThemeChange, onHelp, children }: AppBarProps) {
  const otherTheme = theme === 'dark' ? 'light' : 'dark';
  return (
    <header className="ui-bar">
      <h1 className="ui-title">{tool}</h1>
      <span className="ui-name">{project}</span>
      <Button
        onClick={() => {
          onThemeChange(otherTheme);
        }}
      >
        {otherTheme === 'dark' ? 'Dark theme' : 'Light theme'}
      </Button>
      <Button onClick={onHelp}>Help</Button>
      {children}
    </header>
  );
}
