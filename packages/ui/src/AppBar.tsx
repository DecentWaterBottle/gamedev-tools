import type { ReactNode } from 'react';
import { Button } from './Button.tsx';
import { TextInput } from './Field.tsx';
import { Landscape } from './Landscape.tsx';
import type { Theme } from './theme.ts';

interface AppBarProps {
  tool: string;
  /** Address of the page that lists every tool. */
  home: string;
  /** Name of the open project. */
  project: string;
  onProjectChange: (name: string) => void;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  onHelp: () => void;
  /** File actions, such as Import and Export. */
  children?: ReactNode;
}

/** The bar at the top of every tool. Theme and Help always come first, then file actions. */
export function AppBar({
  tool,
  home,
  project,
  onProjectChange,
  theme,
  onThemeChange,
  onHelp,
  children,
}: AppBarProps) {
  const otherTheme = theme === 'dark' ? 'light' : 'dark';
  return (
    <header className="ui-bar scenic">
      <Landscape theme={theme} />
      <a className="ui-home" href={home}>
        <svg viewBox="0 0 8 8" aria-hidden="true">
          <path d="M3 0h2v1h1v1h1v1h1v1H7v4H5V5H3v3H1V4H0V3h1V2h1V1h1z" />
        </svg>
        All tools
      </a>
      <h1 className="ui-title">{tool}</h1>
      <div className="ui-name">
        <TextInput
          className="ui-name-input"
          label="Project name"
          value={project}
          onChange={onProjectChange}
        />
        <svg viewBox="0 0 8 8" aria-hidden="true">
          <path d="M6 0h1v1h1v1H7v1H6V2H5V1h1zM4 2h1v1h1v1H5v1H4v1H3v1H2V6H1V5h1V4h1V3h1zM0 6h1v1h1v1H0z" />
        </svg>
      </div>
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
