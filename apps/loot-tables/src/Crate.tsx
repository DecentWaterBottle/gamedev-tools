import { createCrate } from '@gamedev-tools/pixel';
import { Button, Pane } from '@gamedev-tools/ui';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ItemIcon } from './Icon.tsx';
import { rarityStyle } from './ItemFields.tsx';
import { averageOf, bestOf, iconOf, itemsIn, open, rankOf, rarityOf, workOf } from './loot.ts';
import type { LootProject } from './project.ts';
import { amountText, countText } from './text.ts';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;
const MOST_SHOWN = 6;
/** Opening more than this at once would freeze the page. */
const MOST_WORK = 3_000_000;

interface Tally {
  opened: number;
  got: ReadonlyMap<string, number>;
  last: ReadonlyMap<string, number>;
  /** How many were opened last time. */
  batch: number;
}
const NONE: Tally = { opened: 0, got: new Map(), last: new Map(), batch: 0 };

interface CrateProps {
  project: LootProject;
  tableId: string;
}

/** Mount it again for every table, so the counts always belong to the odds on screen. */
export function Crate({ project: { items, lootTables }, tableId }: CrateProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const crate = useRef<ReturnType<typeof createCrate>>(null);
  /** Starts the animation, or stops it while the crate is off screen. */
  const animate = useRef<(visible: boolean) => void>(null);
  const [tally, setTally] = useState(NONE);
  const table = lootTables.find(({ id }) => id === tableId);
  const container = table?.icon;

  // Old counts would be compared with the wrong odds after a change. A new name is fine.
  const odds = useMemo(
    () => JSON.stringify(lootTables.map(({ name: _, icon: __, ...rest }) => rest)),
    [lootTables],
  );
  const [counted, setCounted] = useState(odds);
  if (counted !== odds) {
    setCounted(odds);
    setTally(NONE);
  }

  useEffect(() => {
    if (!canvas.current) return;
    const scene = createCrate(canvas.current);
    crate.current = scene;
    let [frameId, last] = [0, 0];
    const frame = (now: number) => {
      scene.step(Math.min(50, now - last));
      last = now;
      scene.draw();
      frameId = requestAnimationFrame(frame);
    };
    const run = (visible: boolean) => {
      cancelAnimationFrame(frameId);
      if (!visible || calm.matches) return;
      last = performance.now();
      frameId = requestAnimationFrame(frame);
    };
    animate.current = run;
    const fit = () => {
      scene.resize(root.dataset.theme === 'dark' ? 'dark' : 'light');
    };
    const resize = new ResizeObserver(fit);
    resize.observe(canvas.current);
    const themeChange = new MutationObserver(fit);
    themeChange.observe(root, { attributeFilter: ['data-theme'] });
    const seen = new IntersectionObserver((entries) => {
      run(entries.at(-1)?.isIntersecting ?? true);
    });
    seen.observe(canvas.current);
    return () => {
      cancelAnimationFrame(frameId);
      resize.disconnect();
      themeChange.disconnect();
      seen.disconnect();
    };
  }, []);

  useEffect(() => {
    crate.current?.reset(container);
  }, [container]);

  const openMany = (times: number) => {
    const last = new Map<string, number>();
    for (let n = 0; n < times; n++) open(lootTables, tableId, Math.random, last);
    const got = new Map(tally.got);
    for (const [id, amount] of last) got.set(id, (got.get(id) ?? 0) + amount);
    setTally({ opened: tally.opened + times, got, last, batch: times });
    const styles = getComputedStyle(root);
    const drops = bestOf(items, last, MOST_SHOWN).map((item) => ({
      icon: iconOf(item),
      amount: last.get(item.id) ?? 0,
      rank: rankOf(item),
      color: styles.getPropertyValue(rarityOf(item).color),
    }));
    crate.current?.open(drops, calm.matches);
    animate.current?.(true);
  };

  const work = workOf(lootTables, tableId);
  const named = items
    .filter(({ id }) => tally.last.has(id))
    .sort((a, b) => rankOf(b) - rankOf(a))
    .map(({ id, name }) => {
      const amount = tally.last.get(id) ?? 0;
      return amount > 1 ? `${name} ×${amount.toLocaleString('en-GB')}` : name;
    });
  const found = tally.batch === 1 ? named.join(', ') : `Best find: ${named[0] ?? ''}`;

  return (
    <Pane title="Open it">
      <div className="stack">
        <button
          type="button"
          className="stage"
          aria-label={`Open one ${table?.name ?? ''}`}
          disabled={work > MOST_WORK}
          onClick={() => {
            openMany(1);
          }}
        >
          <canvas ref={canvas} aria-hidden="true" />
          {tally.opened === 0 && <span className="hint">Click to open</span>}
        </button>
        <div className="buttons">
          {[1, 10, 1000].map((times) => (
            <Button
              key={times}
              primary={times === 1}
              disabled={work * times > MOST_WORK}
              onClick={() => {
                openMany(times);
              }}
            >
              Open {times === 1 ? 'one' : times.toLocaleString('en-GB')}
            </Button>
          ))}
        </div>
        <p role="status" className="last">
          {tally.opened > 0 && (named.length > 0 ? found : 'Empty.')}
        </p>
        <div>
          <div className="tally-head">
            <h3 className="ui-sub">
              {tally.opened === 0 ? 'What to expect' : `After ${countText(tally.opened)}`}
            </h3>
            {tally.opened > 0 && (
              <Button
                onClick={() => {
                  setTally(NONE);
                  crate.current?.reset(container);
                }}
              >
                Start again
              </Button>
            )}
          </div>
          <table className="ui-table tally">
            <thead>
              <tr>
                <th scope="col">Item</th>
                {tally.opened > 0 && <th scope="col">You got</th>}
                <th scope="col">{tally.opened > 0 ? 'Expected' : 'Each time'}</th>
              </tr>
            </thead>
            <tbody>
              {itemsIn(items, lootTables, tableId).map(({ item }) => {
                const got = tally.got.get(item.id) ?? 0;
                const each = averageOf(lootTables, tableId, item.id);
                return (
                  <tr key={item.id}>
                    <th scope="row">
                      <span className="named">
                        <i className="chip" style={rarityStyle(item)}>
                          <ItemIcon icon={iconOf(item)} />
                        </i>
                        {item.name}
                      </span>
                    </th>
                    {tally.opened > 0 && (
                      <td className={got > 0 ? 'got' : 'got none'}>
                        {got.toLocaleString('en-GB')}
                      </td>
                    )}
                    <td>{amountText(each * Math.max(1, tally.opened))}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </Pane>
  );
}
