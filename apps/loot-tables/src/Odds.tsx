import { Pane } from '@gamedev-tools/ui';
import { useState, type PointerEvent } from 'react';
import { rarityStyle } from './ItemFields.tsx';
import { itemsIn, opensFor, shareAfter } from './loot.ts';
import type { LootProject } from './project.ts';
import { countText, percentText } from './text.ts';

/** 100 players in a mixed order, so the lucky ones are spread out. */
const PLAYERS = Array.from({ length: 100 }, (_, i) => ((i * 37 + 11) % 100) + 0.5);

/** The end of the axis. Always splits into four whole numbers. */
function nice(n: number) {
  for (let size = 1; ; size *= 10)
    for (const step of [4, 8, 12, 20]) if (step * size >= n) return step * size;
}

interface OddsProps {
  project: LootProject;
  tableId: string;
  selected: string;
  onSelect: (id: string) => void;
}

/** Mount it again for every table and item. */

export function Odds({ project, tableId, selected, onSelect }: OddsProps) {
  const [wanted, setOpens] = useState<number | null>(null);
  const items = itemsIn(project.items, project.lootTables, tableId);
  const shown = items.find(({ item }) => item.id === selected) ?? items[0];
  if (!shown)
    return (
      <Pane title="How long it takes to find">
        <p>Add an item with some weight to see its odds.</p>
      </Pane>
    );

  const { item, chance } = shown;
  const [half, most] = [opensFor(chance, 0.5), opensFor(chance, 0.9)];
  const end = nice(opensFor(chance, 0.95));
  const opens = Math.min(end, wanted ?? half);
  const share = shareAfter(chance, opens);
  const found = Math.round(share * 100);
  const steps = Math.min(end, 200);
  const line = Array.from(
    { length: steps + 1 },
    (_, i) =>
      `${String((i / steps) * 100)},${String(100 - shareAfter(chance, (i / steps) * end) * 100)}`,
  ).join(' ');
  const point = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    setOpens(
      Math.max(1, Math.min(end, Math.round(((event.clientX - box.left) / box.width) * end))),
    );
  };

  return (
    <Pane title="How long it takes to find">
      <div className="odds" style={rarityStyle(item)}>
        <label className="ui-field pick">
          <span className="ui-label">Item</span>
          <select
            className="ui-input"
            value={item.id}
            onChange={(event) => {
              onSelect(event.target.value);
            }}
          >
            {items.map(({ item: { id, name } }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <div>
          <p className="ui-finding">
            {chance >= 1
              ? 'Everyone finds it the first time'
              : half === 1
                ? 'Most players find it the first time'
                : `Half of players find it within ${countText(half)}`}
          </p>
          {chance < 1 && (
            <p className="under">
              {percentText(chance)} chance each time. 1 in 10 players still won&apos;t have it after{' '}
              {countText(most)}.
            </p>
          )}
        </div>
        {chance < 1 && (
          <>
            <div className="plot">
              {[0, 25, 50, 75, 100].map((y) => (
                <span key={y} className="line" style={{ bottom: `${String(y)}%` }}>
                  <b>{y}%</b>
                </span>
              ))}
              <div
                className="area"
                onPointerDown={point}
                onPointerMove={(event) => {
                  if (event.pointerType === 'mouse' || event.buttons) point(event);
                }}
              >
                <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  <polygon points={`0,100 ${line} 100,100`} />
                  <polyline points={line} />
                </svg>
                <span className="cursor" style={{ left: `${String((opens / end) * 100)}%` }}>
                  <span className="dot" style={{ bottom: `${String(share * 100)}%` }} />
                </span>
              </div>
              {[0, 0.25, 0.5, 0.75, 1].map((x) => (
                <span key={x} className="mark" style={{ left: `${String(x * 100)}%` }}>
                  {(x * end).toLocaleString('en-GB', { maximumFractionDigits: 0 })}
                </span>
              ))}
            </div>
            <label className="after">
              <span>
                After <strong>{countText(opens)}</strong>, <strong>{found} of 100</strong> players
                have it
              </span>
              <input
                type="range"
                min={1}
                max={end}
                value={opens}
                aria-label="Times opened"
                onChange={(event) => {
                  setOpens(event.target.valueAsNumber);
                }}
              />
            </label>
            <div className="crowd" aria-hidden="true">
              {PLAYERS.map((luck, i) => (
                <svg key={i} viewBox="0 0 6 10" className={luck < found ? 'has' : ''}>
                  <path d="M2 0h2v2h2v4H5v4H4V7H2v3H1V6H0V2h2z" />
                </svg>
              ))}
            </div>
          </>
        )}
      </div>
    </Pane>
  );
}
