import type { ReactNode } from 'react';
import { metricValue, rank, shotTimeMs, type Metric } from '../model/index.ts';
import type { Lab } from '../state/lab.ts';
import { metres, metricText, milliseconds, one, shots } from '../text.ts';
import type { Entry } from './RangeChart.tsx';
import { weaponColor } from './WeaponsPane.tsx';

/** More marks than this can't be told apart. */
const MOST_MARKS = 80;
const MOST_BLOCKS = 60;

const share = (value: number, of: number) => `${String(Math.min(100, (value / of) * 100))}%`;

const bar = (width: string, background: string) => (
  <b className="block" style={{ left: 0, width, background }} />
);

/** The measure on the chart, at the chosen range, best weapon first. */
export function Comparison(props: { lab: Lab; entries: readonly Entry[]; metric: Metric }) {
  const { lab, entries, metric } = props;
  const health = lab.project.damageModel.targetHealth;
  const highest = entries
    .map((entry) => metricValue(entry.result, metric.id))
    .filter(Number.isFinite)
    .reduce((a, b) => Math.max(a, b), 0);
  const end = highest || 1;

  const text = {
    ttk: {
      title: 'Shot by shot',
      note: 'One mark per shot, ending with the kill. A wider gap in a row is a reload.',
      from: milliseconds(0),
      to: milliseconds(highest),
    },
    shots: { title: 'Shots needed', note: 'One block per shot.', from: '', to: shots(highest) },
    damage: {
      title: 'Damage per shot',
      note: "A full bar is all of the target's health.",
      from: '0',
      to: `${String(health)} health`,
    },
    dps: {
      title: 'Damage per second',
      note: 'Average over a full magazine plus the reload.',
      from: '0',
      to: `${one(highest)} per second`,
    },
  }[metric.id];

  const extra = ({ result }: Entry): string => {
    if (result.shotsToKill === Infinity) return '';
    switch (metric.id) {
      case 'ttk':
        return `, ${shots(result.shotsToKill)}, ${one(result.damagePerShot)} damage each`;
      case 'damage':
        return `, ${shots(result.shotsToKill)} to kill`;
      default:
        return `, kills in ${milliseconds(result.timeToKillMs)}`;
    }
  };

  const marks = ({ id, weapon, result }: Entry): ReactNode => {
    const value = metricValue(result, metric.id);
    const background = weaponColor(lab, id);
    if (!Number.isFinite(value)) return null;
    if (metric.id === 'ttk') {
      const count = Math.min(result.shotsToKill, MOST_MARKS);
      return (
        <>
          <i style={{ width: share(value, end), background }} />
          {Array.from({ length: count - 1 }, (_, i) => (
            <b key={i} style={{ left: share(shotTimeMs(weapon, i + 1), end), background }} />
          ))}
          <b className="end" style={{ left: share(value, end), background }} />
        </>
      );
    }
    if (metric.id === 'shots' && highest <= MOST_BLOCKS) {
      return Array.from({ length: value }, (_, i) => (
        <b
          key={i}
          className="block"
          style={{ left: share(i, end), width: `calc(${share(1, end)} - 2px)`, background }}
        />
      ));
    }
    if (metric.id === 'damage') {
      return (
        <>
          {bar('100%', 'var(--line)')}
          {bar(share(value, health), background)}
        </>
      );
    }
    return bar(share(value, end), background);
  };

  if (entries.length === 0) return null;
  return (
    <section className="comparison">
      <h3 className="ui-section">
        {text.title} at {metres(lab.view.metres)}
      </h3>
      <p className="ui-note">{text.note}</p>
      {rank(entries, metric.id).map((entry) => (
        <div key={entry.id}>
          <div className="comparison-row">
            <strong>{entry.name}</strong>
            <span>
              <strong>{metricText(entry.result, metric.id)}</strong>
              {extra(entry)}
            </span>
          </div>
          <div className="timeline" aria-hidden="true">
            {marks(entry)}
          </div>
        </div>
      ))}
      <div className="comparison-axis ui-note">
        <span>{text.from}</span>
        <span>{text.to}</span>
      </div>
    </section>
  );
}
