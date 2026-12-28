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
import { FeatureList } from './FeatureList.tsx';
import { openText, restore, save, toText } from './files.ts';
import { deleteFeature, SAMPLE, setTarget, startOfDay, type Plan } from './plan.ts';
import { ShipDate } from './ShipDate.tsx';

/** Shared by every tool on the site. */
const THEME_KEY = 'theme';

export function App() {
  const [plan, setPlan] = useState<Plan>(restore);
  const [undo, setUndo] = useState<{ message: string; before: Plan } | null>(null);
  const [today] = useState(() => startOfDay(new Date()));
  const [dialog, setDialog] = useState<'help' | 'file' | null>(null);
  const closeDialog = () => {
    setDialog(null);
  };
  const saved = useAutosave(plan, save);
  const savedTheme = loadText(THEME_KEY);
  const [theme, setTheme] = useTheme(
    savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : undefined,
  );

  const change = (next: (plan: Plan) => Plan) => {
    setPlan(next);
    setUndo(null);
  };
  /** For changes that delete something. */
  const replace = (message: string, next: Plan) => {
    setUndo({ message, before: plan });
    setPlan(next);
  };

  return (
    <div className="ui">
      <AppBar
        tool="Scope Cutter"
        home={homeUrl(SITE_URL)}
        project={plan.name}
        onProjectChange={(name) => {
          change((current) => ({ ...current, name }));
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
            replace('Sample restored.', SAMPLE);
          }}
        >
          Reset to sample
        </Button>
      </AppBar>

      <main className="layout">
        <div className="side">
          <ShipDate
            plan={plan}
            today={today}
            onHoursPerWeek={(hoursPerWeek) => {
              change((current) => ({ ...current, hoursPerWeek }));
            }}
            onTarget={(date) => {
              change((current) => setTarget(current, date));
            }}
            onFit={(kept) => {
              replace('Moved the line.', { ...plan, kept });
            }}
          />
        </div>
        <FeatureList
          plan={plan}
          today={today}
          onChange={change}
          onDelete={({ id, name }) => {
            replace(`Deleted ${name}.`, deleteFeature(plan, id));
          }}
        />
      </main>
      <Footer />

      <UndoNotice
        message={undo?.message ?? null}
        onUndo={() => {
          if (undo) change(() => undo.before);
        }}
        onDismiss={() => {
          setUndo(null);
        }}
      />

      <FileDialog
        open={dialog === 'file'}
        onClose={closeDialog}
        text={toText(plan)}
        fileName={fileNameFor(plan.name)}
        onLoad={(text) => {
          const opened = openText(text);
          if (!opened.ok) return opened.message;
          replace(`Opened ${opened.plan.name}.`, opened.plan);
          return null;
        }}
      />

      <HelpDialog
        tool="Scope Cutter"
        open={dialog === 'help'}
        onClose={closeDialog}
        sections={{
          whatThisDoes: <p>Shows when your game can ship, and what cutting features does to it.</p>,
          quickStart: (
            <ol>
              <li>List your features, most important first, and guess the hours for each.</li>
              <li>Set the hours you can work each week.</li>
              <li>
                Drag the line up until you like the date, or set a target date and move it to fit.
              </li>
              <li>Tick features off as you finish them.</li>
            </ol>
          ),
          readingTheResults: (
            <>
              <p>
                <strong>Done by:</strong> the date you would finish if you stopped after that
                feature. It turns red when it is past your target.
              </p>
              <p>
                <strong>Fitting the target:</strong> the line goes as low as it can without being
                late. It stops at the first feature marked Won&apos;t.
              </p>
            </>
          ),
          howItIsWorkedOut: (
            <p>
              The hours above the line that aren&apos;t done, divided by your hours a week, counted
              in days from today. If a feature is half done, lower its hours to what is left.
            </p>
          ),
          wordsExplained: (
            <dl>
              <dt>Must, should, could, won&apos;t</dt>
              <dd>How much the game needs a feature. This is also called MoSCoW.</dd>
            </dl>
          ),
          notIncluded: <p>Holidays, bugs and estimates that turn out too low.</p>,
          yourData: (
            <p>
              {saved
                ? 'Your work is saved in this browser and is never sent anywhere. Clearing the browser’s data deletes it, so download a copy from Import / export.'
                : 'This browser is not letting the page save, so your work is lost when you close it. Download a copy from Import / export.'}
            </p>
          ),
        }}
      />
    </div>
  );
}
