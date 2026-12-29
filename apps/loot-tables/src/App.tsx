import { homeUrl, loadText, saveText } from '@gamedev-tools/platform';
import {
  AppBar,
  Button,
  FileDialog,
  fileNameFor,
  Footer,
  HelpDialog,
  SITE_URL,
  UndoNotice,
  useAutosave,
  useTheme,
} from '@gamedev-tools/ui';
import { useState } from 'react';
import { Crate } from './Crate.tsx';
import { Editor, type Picking } from './Editor.tsx';
import { openText, restore, SAMPLE_WORK, save, toText, type Work } from './files.ts';
import { ContainerPicker, ItemIconPicker } from './IconPicker.tsx';
import { Items } from './Items.tsx';
import { iconOf } from './loot.ts';
import { Odds } from './Odds.tsx';
import {
  changeTable,
  deleteEntry,
  deleteItem,
  deleteTable,
  setItemIcon,
  type Change,
} from './project.ts';

/** Shared by every tool on the site. */
const THEME_KEY = 'theme';

export function App() {
  const [work, setWork] = useState<Work>(restore);
  const [undo, setUndo] = useState<{ message: string; before: Work } | null>(null);
  const [dialog, setDialog] = useState<'help' | 'file' | null>(null);
  const [picking, setPicking] = useState<Picking | null>(null);
  const saved = useAutosave(work, save);
  const savedTheme = loadText(THEME_KEY);
  const [theme, setTheme] = useTheme(
    savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : undefined,
  );

  const { project, itemId } = work;
  const table = project.lootTables.find(({ id }) => id === work.tableId) ?? project.lootTables[0];
  const change = (next: Change) => {
    setWork((now) => ({ ...now, project: next(now.project) }));
    setUndo(null);
  };
  /** For changes that delete something. */
  const replace = (message: string, next: Partial<Work>) => {
    setUndo({ message, before: work });
    setWork({ ...work, ...next });
  };
  const show = (next: { tableId?: string; itemId?: string }) => {
    setWork((now) => ({ ...now, ...next }));
  };
  const closeDialog = () => {
    setDialog(null);
  };
  const closePicker = () => {
    setPicking(null);
  };
  if (!table) return null;

  const pickedItem = project.items.find(
    ({ id }) => picking !== null && 'item' in picking && id === picking.item,
  );
  const pickedTable = project.lootTables.find(
    ({ id }) => picking !== null && 'table' in picking && id === picking.table,
  );

  return (
    <div className="ui">
      <AppBar
        tool="Loot Tables"
        home={homeUrl(SITE_URL)}
        project={project.name}
        onProjectChange={(name) => {
          change((now) => ({ ...now, name }));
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
            replace('Sample restored.', SAMPLE_WORK);
          }}
        >
          Reset to sample
        </Button>
      </AppBar>

      <main className="layout">
        <div className="main">
          <Editor
            project={project}
            table={table}
            selected={itemId}
            onChange={change}
            onSelectItem={(id) => {
              show({ itemId: id });
            }}
            onSelectTable={(id) => {
              show({ tableId: id });
            }}
            onDeleteEntry={(id, name) => {
              replace(`Removed ${name}.`, { project: deleteEntry(table.id, id)(project) });
            }}
            onDeleteTable={() => {
              replace(`Deleted ${table.name}.`, { project: deleteTable(table.id)(project) });
            }}
            onPick={setPicking}
          />
          <Odds
            key={`${table.id} ${itemId}`}
            project={project}
            tableId={table.id}
            selected={itemId}
            onSelect={(id) => {
              show({ itemId: id });
            }}
          />
          <Items
            project={project}
            onChange={change}
            onShow={(tableId, id) => {
              show({ tableId, itemId: id });
            }}
            onDelete={({ id, name }) => {
              replace(`Deleted ${name}.`, { project: deleteItem(id)(project) });
            }}
            onPick={setPicking}
          />
        </div>
        <div className="side">
          <Crate key={table.id} project={project} tableId={table.id} />
        </div>
      </main>
      <Footer />

      <UndoNotice
        message={undo?.message ?? null}
        onUndo={() => {
          if (undo) setWork(undo.before);
          setUndo(null);
        }}
        onDismiss={() => {
          setUndo(null);
        }}
      />

      <ItemIconPicker
        name={pickedItem?.name}
        chosen={pickedItem && iconOf(pickedItem)}
        onPick={(icon) => {
          if (pickedItem) change(setItemIcon(pickedItem.id, icon));
        }}
        onClose={closePicker}
      />
      <ContainerPicker
        name={pickedTable?.name}
        chosen={pickedTable?.icon}
        onPick={(icon) => {
          if (pickedTable) change(changeTable(pickedTable.id, (now) => ({ ...now, icon })));
        }}
        onClose={closePicker}
      />

      <FileDialog
        open={dialog === 'file'}
        onClose={closeDialog}
        text={toText(project)}
        fileName={fileNameFor(project.name)}
        onLoad={(text) => {
          const opened = openText(text);
          if (!opened.ok) return opened.message;
          replace(`Opened ${opened.project.name}.`, { project: opened.project });
          return null;
        }}
      />

      <HelpDialog
        tool="Loot Tables"
        open={dialog === 'help'}
        onClose={closeDialog}
        sections={{
          whatThisDoes: <p>Shows what your crates, chests and enemies really give players.</p>,
          quickStart: (
            <ol>
              <li>List what can drop, and give each thing a weight.</li>
              <li>Set how many things are picked each time.</li>
              <li>Open some, and check how long the rare items take to find.</li>
              <li>Click any picture to change it.</li>
            </ol>
          ),
          readingTheResults: (
            <p>
              <strong>Chance:</strong> how often you get at least one each time you open it,
              including from tables inside it. Click it to see how long the item takes to find.
            </p>
          ),
          howItIsWorkedOut: (
            <p>
              A weight of 20 is picked twice as often as a weight of 10. The chances are worked out
              exactly. Only the crates you open yourself are random.
            </p>
          ),
          wordsExplained: (
            <dl>
              <dt>Always</dt>
              <dd>Drops every time, on top of the picks.</dd>
              <dt>Another table</dt>
              <dd>Opens that table and gives what is inside.</dd>
            </dl>
          ),
          notIncluded: (
            <p>Drops that depend on level or area, and rules that help unlucky players.</p>
          ),
          yourData: (
            <>
              <p>
                {saved
                  ? 'Your work is saved in this browser and is never sent anywhere. Clearing the browser’s data deletes it, so download a copy from Import / export.'
                  : 'This browser is not letting the page save, so your work is lost when you close it. Download a copy from Import / export.'}
              </p>
              <p>
                Weapon Lab and Economy Simulator use the same kind of file, so each tool can open
                the others&apos;. Weapon Lab only opens files with weapons in them.
              </p>
            </>
          ),
        }}
      />
    </div>
  );
}
