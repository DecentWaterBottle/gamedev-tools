import {
  AppBar,
  Button,
  FileDialog,
  fileNameFor,
  Footer,
  HelpDialog,
  NumberField,
  Pane,
  SegmentedControl,
  SITE_URL,
  TextField,
  useAutosave,
  useTheme,
} from '@gamedev-tools/ui';
import { copyText, homeUrl, loadText, saveText } from '@gamedev-tools/platform';
import { useDeferredValue, useEffect, useMemo, useState } from 'react';
import {
  averageHourly,
  dragGoal,
  evenOut,
  hoursAt,
  playAverage,
  playMany,
  MOST_HOURS,
  MOST_MONEY,
  newGoal,
  stepOf,
  stepsIn,
  typeIn,
  unlockedAt,
  withoutGoal,
  type Economy,
  type Run,
} from './economy.ts';
import { Examples } from './Examples.tsx';
import { isExample, openText, restore, save, toText } from './files.ts';
import { IconPicker } from './IconPicker.tsx';
import { Rows } from './Rows.tsx';
import { Shop } from './Shop.tsx';
import { Road } from './Road.tsx';
import { number } from './text.ts';
import { unitOf, UnitProvider, type Unit } from './unit.ts';
import { AddItem, useSources } from './AddItem.tsx';
import { addItem, forgetItem, workOn, type Work } from './project.ts';
import { CountIn } from './CountIn.tsx';
import { Unlocks } from './Unlocks.tsx';
import { Types } from './Types.tsx';

/** The answer, and the thing most worth looking at. */
function findings(economy: Economy, run: Run, unit: Unit): [string, string] {
  const { goals } = economy;
  if (goals.length === 0) return ['Nothing to buy yet', 'Add something players save up for.'];
  const missed = goals[run.bought.length];
  if (missed)
    return run.brokeAt === null
      ? [
          `The ${missed.name} takes over ${unit.text(MOST_HOURS)}`,
          'Drag its shop back, or let players earn more.',
        ]
      : [
          `Players never afford the ${missed.name}`,
          `They run out of money after ${unit.text(hoursAt(economy, run.brokeAt))}.`,
        ];
  const counts = run.bought.map((step) => Math.round(hoursAt(economy, step) / unit.size));
  const waits = counts.map((count, i) => count - (counts[i - 1] ?? 0));
  const longest = Math.max(...waits);
  const name = goals[waits.indexOf(longest)]?.name ?? '';
  return [
    `Players own everything after ${unit.text(hoursAt(economy, run.bought.at(-1) ?? 0))}`,
    `The longest wait is ${unit.text(longest * unit.size)}, for the ${name}.`,
  ];
}

/** Shared by every tool on the site. */
const THEME_KEY = 'theme';
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function App() {
  const [work, setWork] = useState(restore);
  const { economy, project } = work;
  const [typeId, setTypeId] = useState('average');
  /** How far through the timeline it has played, from 0 to 1. */
  const [played, setPlayed] = useState(calm.matches ? 0.5 : 0);
  const [playing, setPlaying] = useState(!calm.matches);
  const [held, setHeld] = useState<number | null>(null);
  const [dialog, setDialog] = useState<'help' | 'examples' | 'file' | 'add' | null>(null);
  const closeDialog = () => {
    setDialog(null);
  };
  const saved = useAutosave(work, save);
  const savedTheme = loadText(THEME_KEY);
  const [theme, setTheme] = useTheme(
    savedTheme === 'light' || savedTheme === 'dark' ? savedTheme : undefined,
  );
  /** Whether choosing an example would lose something. */
  const [changed, setChanged] = useState(() => !isExample(work));
  const [iconOf, setIconOf] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [past, setPast] = useState<{ work: Work; changed: boolean; at: number }[]>([]);
  const replace = (next: Work, edited: boolean) => {
    const at = Date.now();
    // One drag, or a few quick letters, is one step back
    setPast((steps) => {
      const last = steps.at(-1);
      return last && edited && at - last.at < 700
        ? [...steps.slice(0, -1), { ...last, at }]
        : [...steps.slice(-49), { work, changed, at }];
    });
    setWork(next);
    setChanged(edited);
    setCopied(false);
  };
  const change = (part: Partial<Economy>) => {
    replace({ project, economy: { ...economy, ...part } }, true);
  };

  const type = typeIn(economy, typeId);
  const unit = useMemo(() => unitOf(economy), [economy]);
  const run = useMemo(() => playAverage(economy, type), [economy, type]);
  const last = run.bought.at(-1);
  const unlocks = useMemo(
    () => economy.income.filter(({ from, after }) => from > 0 || after !== null),
    [economy],
  );
  const furthest = Math.max(
    0,
    ...unlocks.map(({ from }) => from),
    ...economy.goals.map(({ from }) => from),
  );
  // Whole fives of whatever it's counted in, with some room to drag into
  const fives = (hours: number) => Math.ceil(hours / unit.size / 5) * 5 * unit.size;
  const bought = last === undefined ? 50 : fives(Math.max(10, hoursAt(economy, last) * 1.2));
  const fitted = Math.min(MOST_HOURS, Math.max(bought, fives(furthest * 1.1)));
  const axis = held ?? fitted;
  const unlockAt = (id: string, hour: number) => {
    const from = Math.max(1, Math.round(hour / unit.size)) * unit.size;
    change({
      income: economy.income.map((one) =>
        one.id === id && one.after === null ? { ...one, from } : one,
      ),
    });
  };
  // Luck takes longer to work out, so it's allowed to follow a moment behind
  const settled = useDeferredValue(economy);
  const settledAxis = useDeferredValue(axis);
  const luck = useMemo(
    () => playMany(settled, typeIn(settled, typeId), settledAxis),
    [settled, settledAxis, typeId],
  );

  useEffect(() => {
    if (!playing) return;
    let before = performance.now();
    let frameId = 0;
    const frame = (time: number) => {
      const passed = (time - before) / 12000;
      before = time;
      setPlayed((current) => Math.min(1, current + passed));
      frameId = requestAnimationFrame(frame);
    };
    frameId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [playing]);
  if (playing && played >= 1) setPlaying(false);

  const now = played * axis;
  const step = Math.min(run.money.length - 1, Math.floor(now / stepOf(economy)));
  const money = run.money[step] ?? 0;
  const owned = run.bought.filter((when) => when <= step).length;
  const trip = useMemo(
    () => ({
      stops: economy.goals.map(({ id, icon, price }, i) => {
        const when = run.bought[i];
        return { id, icon, price, hour: when === undefined ? null : hoursAt(economy, when) };
      }),
      axis,
      hour: now,
      money,
      owned,
      unlocks: unlocks.flatMap((one) => {
        const hour = unlockedAt(economy, run, one);
        return hour === null ? [] : [{ id: one.id, icon: one.icon, name: one.name, hour }];
      }),
    }),
    [economy, run, unlocks, axis, now, money, owned],
  );
  const sources = useSources(work);
  const addNew = () => {
    const price = economy.goals.at(-1)?.price ?? 1000;
    change({ goals: [...economy.goals, newGoal({ name: 'New item', price })] });
  };
  const hold = (on: boolean) => {
    setHeld(on ? axis : null);
  };

  const average = useMemo(
    () => averageHourly(economy, type, run, stepsIn(economy, axis)),
    [economy, type, run, axis],
  );
  const hourly = ({ id }: { id: string }) => average.get(id) ?? 0;
  const sum = (flows: Economy['income']) => flows.reduce((total, one) => total + hourly(one), 0);
  const [earned, spent] = [sum(economy.income), sum(economy.costs)];
  const most = Math.max(1, ...average.values());
  const pictured = [...economy.income, ...economy.costs, ...economy.goals].find(
    ({ id }) => id === iconOf,
  );
  const [answer, detail] = findings(economy, run, unit);

  return (
    <UnitProvider value={unit}>
      <div className="ui">
        <AppBar
          tool="Economy Simulator"
          home={homeUrl(SITE_URL)}
          project={economy.name}
          onProjectChange={(name) => {
            change({ name });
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
              setDialog('examples');
            }}
          >
            Examples
          </Button>
          <Button
            disabled={past.length === 0}
            onClick={() => {
              const last = past.at(-1);
              if (!last) return;
              setWork(last.work);
              setChanged(last.changed);
              setPast(past.slice(0, -1));
              setCopied(false);
            }}
          >
            Undo
          </Button>
        </AppBar>
        <main className="layout">
          <Pane
            title="When can players afford things?"
            note="Drag a shop to choose when, and its price changes to match. Drag it past another to swap them."
          >
            <div className="answer">
              <div role="status">
                <p className="ui-finding">{answer}</p>
                <p>{detail}</p>
              </div>
              <div className="controls">
                <SegmentedControl
                  label="Player"
                  options={economy.types.map(({ id, name }) => ({ value: id, label: name }))}
                  value={type.id}
                  onChange={setTypeId}
                />
              </div>
            </div>
            <Road
              currency={economy.money}
              trip={trip}
              onHold={hold}
              onMove={(id, hour) => {
                change({ goals: dragGoal(economy, type, id, hour) });
              }}
              onUnlock={unlockAt}
              onHour={(hour) => {
                setPlaying(false);
                setPlayed(hour / axis);
              }}
            />
            <div className="time">
              <Button
                onClick={() => {
                  if (!playing && played >= 1) setPlayed(0);
                  setPlaying(!playing);
                }}
              >
                {playing ? 'Pause' : 'Play'}
              </Button>
              <span>
                After <strong>{unit.text(now)}</strong>
              </span>
              <CountIn
                economy={economy}
                onChange={(next) => {
                  change(next);
                }}
              />
            </div>
            <Shop
              {...{ economy, type, run, luck, axis }}
              now={now}
              onHold={hold}
              onIcon={setIconOf}
              onAdd={() => {
                if (sources.length > 0) setDialog('add');
                else addNew();
              }}
              onRemove={(id) => {
                replace(
                  { economy: withoutGoal(economy, run, id), project: forgetItem(project, id) },
                  true,
                );
              }}
              onChange={(goals) => {
                change({ goals });
              }}
            >
              <Button
                disabled={economy.goals.length < 2}
                onClick={() => {
                  change({
                    goals: evenOut(
                      economy,
                      type,
                      run.bought.length < economy.goals.length || last === undefined
                        ? axis
                        : hoursAt(economy, last),
                    ),
                  });
                }}
              >
                Even out the waits
              </Button>
              <Button
                disabled={economy.goals.length === 0}
                onClick={() => {
                  const rows = economy.goals.map(({ name, price }) => `${name}\t${String(price)}`);
                  void copyText(rows.join('\n')).then(setCopied);
                }}
              >
                {copied ? 'Copied' : 'Copy prices'}
              </Button>
            </Shop>
            <Unlocks
              {...{ economy, type, run, unlocks, axis, now }}
              onHold={hold}
              onMove={unlockAt}
              onIcon={setIconOf}
              onChange={(income) => {
                change({ income });
              }}
            />
          </Pane>
          <Pane
            title="What players earn and spend"
            note={
              earned >= spent
                ? `They keep about ${number((earned - spent) * unit.size)} ${economy.money} ${unit.per}`
                : `They lose about ${number((spent - earned) * unit.size)} ${economy.money} ${unit.per}`
            }
          >
            <div className="settings">
              <TextField
                label="Money is called"
                value={economy.money}
                onChange={(money) => {
                  change({ money });
                }}
              />
              <NumberField
                label="Starting money"
                value={economy.start}
                max={MOST_MONEY}
                step={100}
                onChange={(start) => {
                  change({ start });
                }}
              />
            </div>
            <div className="both">
              <Rows
                {...{ economy }}
                onIcon={setIconOf}
                title="Earn"
                note={`${number(earned * unit.size)} ${unit.per}`}
                color="var(--series-3)"
                {...{ most, hourly }}
                flows={economy.income}
                onChange={(income) => {
                  change({ income });
                }}
              />
              <Rows
                {...{ economy }}
                onIcon={setIconOf}
                title="Spend"
                note={`${number(spent * unit.size)} ${unit.per}`}
                color="var(--series-2)"
                shares
                {...{ most, hourly }}
                flows={economy.costs}
                onChange={(costs) => {
                  change({ costs });
                }}
              />
            </div>
            <details className="types">
              <summary>Types of player</summary>
              <Types
                economy={economy}
                onChange={(types) => {
                  change({ types });
                }}
              />
            </details>
          </Pane>
        </main>
        <Footer />
        <Examples
          open={dialog === 'examples'}
          changed={changed}
          onPick={(next) => {
            replace(workOn(next), false);
            if (calm.matches) return;
            setPlayed(0);
            setPlaying(true);
          }}
          onClose={closeDialog}
        />
        <AddItem
          open={dialog === 'add'}
          sources={sources}
          onNew={addNew}
          onAdd={(item, from) => {
            replace(addItem(work, item, from), true);
          }}
          onClose={closeDialog}
        />
        <FileDialog
          open={dialog === 'file'}
          onClose={closeDialog}
          text={toText(work)}
          fileName={fileNameFor(economy.name)}
          onLoad={(text) => {
            const opened = openText(text);
            if (!opened.ok) return opened.message;
            replace(opened.work, true);
            return null;
          }}
        />
        <IconPicker
          name={pictured?.name}
          chosen={pictured?.icon}
          onPick={(icon) => {
            const swap = <T extends { id: string }>(all: readonly T[]) =>
              all.map((one) => (one.id === iconOf ? { ...one, icon } : one));
            change({
              income: swap(economy.income),
              costs: swap(economy.costs),
              goals: swap(economy.goals),
            });
          }}
          onClose={() => {
            setIconOf(null);
          }}
        />
        <HelpDialog
          tool="Economy Simulator"
          open={dialog === 'help'}
          onClose={closeDialog}
          sections={{
            whatThisDoes: (
              <p>
                Shows how long players have to save up for things, so you can choose prices that
                feel right.
              </p>
            ),
            quickStart: (
              <ol>
                <li>Fill in what players earn and spend in your game.</li>
                <li>
                  Add the things they save up for, and anything they unlock later that earns them
                  money.
                </li>
                <li>
                  Drag each shop, or the handle on its bar, to when players should be able to afford
                  it, and use the price it gives you.
                </li>
              </ol>
            ),
            readingTheResults: (
              <p>
                The road is the time players spend in your game. Each shop stands where they can
                first pay for what it sells. Each bar is the time spent saving for one item. The
                thin line under it runs from lucky players to unlucky ones.
              </p>
            ),
            howItIsWorkedOut: (
              <p>
                Players buy things in the order listed, and always keep enough money to pay every
                cost once. The bars are for average luck. The thin lines come from playing it 300
                times with random luck.
              </p>
            ),
            wordsExplained: (
              <dl>
                <dt>Count in</dt>
                <dd>
                  Hours suit any game. If yours is played in raids, matches or runs, you can count
                  in those instead.
                </dd>
                <dt>Times {unit.per}</dt>
                <dd>
                  How often it happens on average. 0.5 is every other{' '}
                  {unit.text(unit.size).slice(2)}.
                </dd>
                <dt>Unlock</dt>
                <dd>A way to earn that players don’t have at the start.</dd>
              </dl>
            ),
            notIncluded: (
              <p>
                Players trading with each other, more than one kind of money, and anything after{' '}
                {unit.text(MOST_HOURS)}.
              </p>
            ),
            yourData: (
              <>
                <p>
                  {saved
                    ? 'Your work is saved in this browser and is never sent anywhere. Clearing the browser’s data deletes it, so download a copy from Import / export.'
                    : 'This browser is not letting the page save, so your work is lost when you close it. Download a copy from Import / export.'}
                </p>
                <p>
                  Loot Tables and Weapon Lab use the same kind of file, so each tool can open the
                  others’. Weapon Lab only opens files with weapons in them.
                </p>
              </>
            ),
          }}
        />
      </div>
    </UnitProvider>
  );
}
