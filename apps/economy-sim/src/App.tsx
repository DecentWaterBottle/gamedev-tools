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
import { useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react';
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
import { iconOf as iconFor } from '@gamedev-tools/loot-tables/loot';
import { IconPicker } from './IconPicker.tsx';
import { Rows } from './Rows.tsx';
import { Shop } from './Shop.tsx';
import { Timeline } from './Timeline.tsx';
import { Road } from './Road.tsx';
import { number } from './text.ts';
import { unitOf, UnitProvider, type Unit } from './unit.ts';
import { AddItem, useSources } from './AddItem.tsx';
import { PriceList } from './PriceList.tsx';
import { addItem, changeItems, forgetItem, listed, stopSaving, type Work } from './project.ts';
import { CountIn } from './CountIn.tsx';
import { FAR } from './priceList.ts';
import { Unlocks } from './Unlocks.tsx';
import { Types } from './Types.tsx';

/** The answer, and the thing most worth looking at. */
function findings(economy: Economy, run: Run, unit: Unit): [string, string] {
  const { goals } = economy;
  if (goals.length === 0)
    return [
      'Nothing to buy yet',
      'Add something for players to save up for, and you’ll see how long it takes them.',
    ];
  const missed = goals[run.bought.length];
  if (missed)
    return run.brokeAt === null
      ? [
          `The ${missed.name} takes over ${unit.text(MOST_HOURS)}`,
          'Try dragging its shop back, or give players a way to earn more.',
        ]
      : [
          `Players can never afford the ${missed.name}`,
          `They spend more than they earn, and run out of money after ${unit.text(hoursAt(economy, run.brokeAt))}.`,
        ];
  const counts = run.bought.map((step) => Math.round(hoursAt(economy, step) / unit.size));
  const waits = counts.map((count, i) => count - (counts[i - 1] ?? 0));
  const longest = Math.max(...waits);
  const name = goals[waits.indexOf(longest)]?.name ?? '';
  return [
    `Players own everything after ${unit.text(hoursAt(economy, run.bought.at(-1) ?? 0))}`,
    `The longest wait is for the ${name}, which takes them ${unit.text(longest * unit.size)} to save up for.`,
  ];
}

/** Shared by every tool on the site. */
const THEME_KEY = 'theme';
const SPEEDS = [0.25, 0.5, 1, 2, 4, 8, 16];
const speedText = (speed: number) =>
  speed === 1 ? 'Normal' : speed > 1 ? `${String(speed)}× faster` : `${String(1 / speed)}× slower`;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

export function App() {
  const [work, setWork] = useState(restore);
  const { economy, project } = work;
  const [typeId, setTypeId] = useState('average');
  /** The hour the player has walked to. Null is halfway. */
  const [walked, setWalked] = useState(calm.matches ? null : 0);
  const [speed, setSpeed] = useState(SPEEDS.indexOf(1));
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
  const [smallOpen, setSmallOpen] = useState(false);
  const [past, setPast] = useState<{ work: Work; changed: boolean; at: number }[]>([]);
  // Stays the same while the player walks, so the price list doesn't have to be drawn again
  const replace = useCallback(
    (next: Work, edited: boolean) => {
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
    },
    [work, changed],
  );
  const editWork = useCallback(
    (next: Work) => {
      replace(next, true);
    },
    [replace],
  );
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
  const end = last === undefined ? 0 : hoursAt(economy, last);
  const bought =
    last === undefined ? 50 : fives(Math.max(10, end + Math.min(end * 0.2, 15 * unit.size)));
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

  const now = Math.min(axis, walked ?? axis / 2);
  const holding = held !== null;
  // The same pace however long the timeline is, but a short one still takes 20 seconds
  const pace = Math.min(2 * unit.size, axis / 20) * (SPEEDS[speed] ?? 1);
  useEffect(() => {
    if (!playing || holding) return;
    let before = performance.now();
    let frameId = 0;
    const frame = (time: number) => {
      const passed = Math.max(0, Math.min(100, time - before)) / 1000;
      before = time;
      setWalked((hour) => Math.min(axis, (hour ?? axis / 2) + passed * pace));
      frameId = requestAnimationFrame(frame);
    };
    frameId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(frameId);
    };
  }, [playing, holding, axis, pace]);
  if (playing && !holding && now >= axis) setPlaying(false);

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
  const picturedItem = pictured ? undefined : project.items.find(({ id }) => id === iconOf);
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
            title="1. What do players earn and spend?"
            note="Start with how money comes in and goes out in your game. Rough guesses are fine, because you can come back and change them at any time."
          >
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
            <p className="kept" role="status">
              {earned >= spent
                ? 'That leaves them with about '
                : 'That means they’re losing about '}
              <strong>
                {number(Math.abs(earned - spent) * unit.size)} {economy.money} {unit.per}
              </strong>
              {earned >= spent
                ? ' to put towards the things they want.'
                : ', so they can’t save up for anything.'}
            </p>
            <details className="types">
              <summary>Change the starting money or the types of player</summary>
              <div className="settings">
                <TextField
                  label="What’s your money called?"
                  value={economy.money}
                  onChange={(money) => {
                    change({ money });
                  }}
                />
                <NumberField
                  label="What they start with"
                  value={economy.start}
                  max={MOST_MONEY}
                  step={100}
                  onChange={(start) => {
                    change({ start });
                  }}
                />
              </div>
              <Types
                economy={economy}
                onChange={(types) => {
                  change({ types });
                }}
              />
            </details>
          </Pane>
          <Pane
            title="2. When should they be able to buy things?"
            note="Each shop stands at the point in your game where players can afford what it sells. Drag one to where you’d like it to be and you’ll get the price it needs, or type in a price and see where the shop ends up."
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
            <div className="time">
              <Button
                onClick={() => {
                  if (!playing && now >= axis) setWalked(0);
                  setPlaying(!playing);
                }}
              >
                {playing ? 'Pause' : 'Play'}
              </Button>
              <span>
                After <strong>{unit.text(now)}</strong>
              </span>
              <label className="speed">
                <span>
                  Speed <strong>{speedText(SPEEDS[speed] ?? 1)}</strong>
                </span>
                <input
                  type="range"
                  min={0}
                  max={SPEEDS.length - 1}
                  value={speed}
                  aria-label="Speed"
                  aria-valuetext={speedText(SPEEDS[speed] ?? 1)}
                  onChange={(event) => {
                    setSpeed(event.target.valueAsNumber);
                  }}
                />
              </label>
              <CountIn
                economy={economy}
                onChange={(next) => {
                  change(next);
                }}
              />
            </div>
            <Timeline {...{ axis, now, playing }} held={holding}>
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
                  setWalked(hour);
                }}
              />
              <Shop
                {...{ economy, type, run, luck, axis, playing }}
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
                onList={(id) => {
                  replace(stopSaving(work, run, new Set([id])), true);
                  setSmallOpen(true);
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
                    const rows = [...economy.goals, ...listed(work)].map(
                      ({ name, price = 0 }) => `${name}\t${String(price)}`,
                    );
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
            </Timeline>
          </Pane>
          <PriceList
            {...{ work, type, run }}
            open={smallOpen}
            onOpen={setSmallOpen}
            onChange={editWork}
            onIcon={setIconOf}
          />
        </main>
        <Footer />
        <Examples
          open={dialog === 'examples'}
          changed={changed}
          onPick={(next) => {
            replace(next, false);
            if (calm.matches) return;
            setWalked(0);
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
          name={(pictured ?? picturedItem)?.name}
          chosen={pictured?.icon ?? (picturedItem && iconFor(picturedItem))}
          onPick={(icon) => {
            if (picturedItem) {
              replace(
                changeItems(work, new Set([picturedItem.id]), () => ({ icon })),
                true,
              );
              return;
            }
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
                It helps you decide what things in your game should cost. You tell it what players
                earn and spend, and it works out how long they’d have to play before they can afford
                each thing. If that feels too long or too short, you can change the price and see
                what happens.
              </p>
            ),
            quickStart: (
              <ol>
                <li>
                  Fill in what players earn and spend in your game. Rough guesses are fine to begin
                  with.
                </li>
                <li>
                  Add the things they’ll be saving up for. If they find new ways to earn later in
                  the game, you can add those too, under Unlocks.
                </li>
                <li>
                  Drag each shop to the point where you think players should be able to afford it.
                  The handle on its bar does the same thing. The price changes to match, and that’s
                  the price to use in your game.
                </li>
                <li>
                  If you’re wondering about small things like ammo or potions, open the section at
                  the bottom of the page to see how long each one takes to earn.
                </li>
              </ol>
            ),
            readingTheResults: (
              <p>
                Think of the road as the time someone spends playing your game, starting on the
                left. Each shop stands where they can first afford what it sells. The bar below it,
                in the same colour, shows how long they spent saving up for it. Some players are
                luckier than others, and the thin line under each bar shows how much earlier or
                later that could make it. If there are too many shops to fit on the road, you’ll
                only see the dearest ones, but the list always has them all.
              </p>
            ),
            howItIsWorkedOut: (
              <>
                <p>
                  Players buy things in the order you’ve listed them, and they always hold on to
                  enough money to pay each of their costs once. The bars assume average luck. For
                  the thin lines, it plays your game up to 300 times with random luck and leaves out
                  the luckiest and unluckiest tenth.
                </p>
                <p>
                  For small items, it divides the price by what players have left over in an hour at
                  that point in the game. It also points out prices that look like mistakes, which
                  means they’re at least {FAR} times higher or lower than is usual for that rarity.
                  If your prices vary a lot anyway, they have to be even further out than that.
                </p>
              </>
            ),
            wordsExplained: (
              <dl>
                <dt>Count time in</dt>
                <dd>
                  Hours work for any game, but if yours is played in raids, matches or runs, it can
                  be easier to think in those instead.
                </dd>
                <dt>Times {unit.per}</dt>
                <dd>
                  How often something happens on average. If it only happens every other{' '}
                  {unit.text(unit.size).slice(2)}, put 0.5.
                </dd>
                <dt>Unlock</dt>
                <dd>
                  A way to earn money that players don’t have when they start, but find later on.
                </dd>
              </dl>
            ),
            notIncluded: (
              <p>
                It doesn’t cover players trading with each other, games with more than one kind of
                money, or anything after {unit.text(MOST_HOURS)}. Buying small items doesn’t slow
                down saving either, so if players get through a lot of them, add them to what they
                spend.
              </p>
            ),
            yourData: (
              <>
                <p>
                  {saved
                    ? 'Your work is saved in this browser and never gets sent anywhere. It would be lost if you cleared your browser’s data, so it’s worth downloading a copy from Import / export now and then.'
                    : 'Your browser isn’t letting this page save anything, so your work will be gone when you close it. You can keep a copy by downloading it from Import / export.'}
                </p>
                <p>
                  Loot Tables and Weapon Lab use the same kind of file, so you can open your work in
                  those as well. Weapon Lab just needs the file to have at least one weapon in it.
                </p>
              </>
            ),
          }}
        />
      </div>
    </UnitProvider>
  );
}
