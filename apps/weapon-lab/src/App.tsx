import { homeUrl, loadText, saveText } from '@gamedev-tools/platform';
import { AppBar, Button, Footer, SITE_URL, useTheme, type Theme } from '@gamedev-tools/ui';
import { useState } from 'react';
import { dismissUndo, renameProject, resetTo, undo } from './state/changes.ts';
import { sample } from './state/files.ts';
import { useLab } from './state/useLab.ts';
import { ComparePane } from './view/ComparePane.tsx';
import { DetailPane } from './view/DetailPane.tsx';
import { EditPane } from './view/EditPane.tsx';
import { FileDialog } from './view/FileDialog.tsx';
import { Help } from './view/Help.tsx';
import { TargetPane } from './view/TargetPane.tsx';
import { WeaponsPane } from './view/WeaponsPane.tsx';

/** Shared by every tool on the site. */
const THEME_KEY = 'theme';

function savedTheme(): Theme | undefined {
  const theme = loadText(THEME_KEY);
  return theme === 'light' || theme === 'dark' ? theme : undefined;
}

export function App() {
  const { lab, update, saved } = useLab();
  const [theme, setTheme] = useTheme(savedTheme());
  const [dialog, setDialog] = useState<'help' | 'file' | null>(null);
  const closeDialog = () => {
    setDialog(null);
  };

  return (
    <div className="ui">
      <AppBar
        tool="Weapon Lab"
        home={homeUrl(SITE_URL)}
        project={lab.project.name}
        onProjectChange={(name) => {
          update((current) => renameProject(current, name));
        }}
        theme={theme}
        onThemeChange={(next) => {
          setTheme(next);
          saveText(THEME_KEY, next);
        }}
        onHelp={() => {
          setDialog('help');
        }}
      >
        <Button
          onClick={() => {
            setDialog('file');
          }}
        >
          Import / export
        </Button>
        <Button
          onClick={() => {
            update((current) => resetTo(current, sample()));
          }}
        >
          Reset to sample
        </Button>
      </AppBar>

      <main>
        <div className="columns">
          <WeaponsPane lab={lab} update={update} />
          <ComparePane lab={lab} update={update} />
          <EditPane lab={lab} update={update} />
        </div>
        <DetailPane lab={lab} />
        <TargetPane lab={lab} update={update} />
      </main>
      <Footer />

      <div role="status">
        {lab.undo && (
          <div className="notice">
            <span>{lab.undo.message}</span>
            <Button
              onClick={() => {
                update(undo);
              }}
            >
              Undo
            </Button>
            <Button
              onClick={() => {
                update(dismissUndo);
              }}
            >
              Dismiss
            </Button>
          </div>
        )}
      </div>

      <Help lab={lab} saved={saved} open={dialog === 'help'} onClose={closeDialog} />
      <FileDialog lab={lab} update={update} open={dialog === 'file'} onClose={closeDialog} />
    </div>
  );
}
