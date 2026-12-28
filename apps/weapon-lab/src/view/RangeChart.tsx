import type { WeaponStats } from '@gamedev-tools/format';
import { Button } from '@gamedev-tools/ui';
import { useEffect, useEffectEvent, useRef, type PointerEvent } from 'react';
import {
  canZoomIn,
  canZoomOut,
  chartScale,
  metricValue,
  niceStep,
  panTo,
  performance,
  ticksBetween,
  zoomBy,
  type Metric,
  type Performance,
  type Zoom,
} from '../model/index.ts';
import { target, type Lab } from '../state/lab.ts';
import { metres, two } from '../text.ts';
import { slotOf } from '../state/colours.ts';
import { weaponColor } from './WeaponsPane.tsx';

export interface Entry {
  id: string;
  name: string;
  weapon: WeaponStats;
  result: Performance;
}

/** From the fourth colour on, a pattern helps to tell the lines apart. */
const DASHES = ['', '', '', '10 5', '3 4', '14 4 3 4', '6 3', '2 6'];
const SAMPLES = 200;

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

const CAPTIONS: Record<Metric['id'], string> = {
  ttk: 'Time to kill in ms by range. Lower is better.',
  shots: 'Shots to kill by range. Lower is better.',
  damage: 'Damage per shot by range. Higher is better.',
  dps: 'Damage per second, reloads included, by range. Higher is better.',
};

interface RangeChartProps {
  lab: Lab;
  entries: readonly Entry[];
  metric: Metric;
  zoom: Zoom;
  onZoom: (zoom: Zoom) => void;
  onRange: (metres: number) => void;
}

export function RangeChart({ lab, entries, metric, zoom, onZoom, onRange }: RangeChartProps) {
  const { view, project } = lab;
  const plot = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; low: number } | null>(null);

  const lines = entries.map((entry) => ({
    ...entry,
    values: Array.from({ length: SAMPLES + 1 }, (_, i) =>
      metricValue(
        performance(project.damageModel, entry.weapon, {
          ...target(lab),
          metres: (i / SAMPLES) * view.maxMetres,
        }),
        metric.id,
      ),
    ),
  }));
  const scale = chartScale(
    lines.flatMap((line) => line.values),
    zoom,
    metric.id === 'shots',
  );
  const zoomed = zoom !== 'whole';
  const size = scale.high - scale.low;
  /** Distance from the top, in percent. Values outside the view stay just outside it. */
  const y = (value: number) => clamp(100 - ((value - scale.low) / size) * 100, -20, 120);
  const x = (view.metres / view.maxMetres) * 100;

  const path = (values: readonly number[]) =>
    values
      .map((value, i) => {
        const [px, py] = [String((i / SAMPLES) * 100), String(y(value))];
        if (i === 0) return `M0 ${py}`;
        // Shots change in steps, so time to kill does too.
        return metric.higherIsBetter ? `L${px} ${py}` : `H${px} V${py}`;
      })
      .join('');

  // React's own wheel events can't stop the page from scrolling.
  const onWheel = useEffectEvent((event: WheelEvent) => {
    if (!plot.current) return;
    const box = plot.current.getBoundingClientRect();
    if (event.ctrlKey || event.metaKey) {
      event.preventDefault();
      const factor = Math.exp(clamp(event.deltaY, -60, 60) * 0.006);
      onZoom(zoomBy(scale, factor, 1 - (event.clientY - box.top) / box.height));
      return;
    }
    if (!zoomed) return;
    const low = clamp(scale.low - (event.deltaY / box.height) * size, 0, scale.top - size);
    if (Math.abs(low - scale.low) > scale.top * 1e-6) {
      event.preventDefault();
      onZoom(panTo(scale, low));
    }
  });
  useEffect(() => {
    const element = plot.current;
    const listener = (event: WheelEvent) => {
      onWheel(event);
    };
    element?.addEventListener('wheel', listener, { passive: false });
    return () => {
      element?.removeEventListener('wheel', listener);
    };
  }, []);

  const pickRange = (event: PointerEvent<HTMLDivElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const share = clamp((event.clientX - box.left) / box.width, 0, 1);
    onRange(Math.round(share * view.maxMetres));
  };
  const stopDragging = () => {
    drag.current = null;
  };

  const cannotKill = lines.flatMap(({ id, name, values }) => {
    const from = values.indexOf(Infinity);
    if (from === -1) return [];
    const start = Math.ceil((from / SAMPLES) * view.maxMetres);
    return [{ id, text: `${name} can't kill this target${from ? ` from ${metres(start)}` : ''}.` }];
  });

  return (
    <div>
      <div className="chart-head">
        <p className="ui-note">{CAPTIONS[metric.id]}</p>
        <div className="ui-seg" role="group" aria-label="Chart zoom">
          <Button
            disabled={!canZoomIn(scale)}
            onClick={() => {
              onZoom(zoomBy(scale, 1 / 1.6));
            }}
          >
            Zoom in
          </Button>
          <Button
            disabled={!canZoomOut(scale)}
            onClick={() => {
              onZoom(zoomBy(scale, 1.6));
            }}
          >
            Zoom out
          </Button>
          <Button
            onClick={() => {
              onZoom('fit');
            }}
          >
            Fit
          </Button>
        </div>
      </div>

      <div
        ref={plot}
        className={zoomed ? 'plot chart zoomed' : 'plot chart'}
        onPointerDown={(event) => {
          if (!zoomed) {
            pickRange(event);
            return;
          }
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current = { y: event.clientY, low: scale.low };
        }}
        onPointerMove={(event) => {
          if (!drag.current) {
            pickRange(event);
            return;
          }
          const moved = (event.clientY - drag.current.y) / event.currentTarget.clientHeight;
          onZoom(panTo(scale, drag.current.low + moved * size));
        }}
        onPointerUp={stopDragging}
        onPointerCancel={stopDragging}
      >
        {scale.ticks.map((tick) => (
          <div key={two(tick)} className="grid-line" style={{ top: `${String(y(tick))}%` }}>
            <span className="tick">{two(tick)}</span>
          </div>
        ))}
        {ticksBetween(0, view.maxMetres, niceStep(view.maxMetres / 5)).map((tick) => (
          <span
            key={tick}
            className="tick below"
            style={{ left: `${String((tick / view.maxMetres) * 100)}%` }}
          >
            {metres(tick)}
          </span>
        ))}
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          {lines.map(({ id, weapon, values }) => (
            <path
              key={id}
              d={path(values)}
              stroke={weaponColor(lab, id)}
              strokeDasharray={DASHES[slotOf(weapon) - 1]}
            />
          ))}
        </svg>
        <div className="cursor" style={{ left: `${String(x)}%` }} />
        {entries.map(({ id, result }) => {
          const value = metricValue(result, metric.id);
          if (value < scale.low || value > scale.high) return null;
          return (
            <span
              key={id}
              className="dot"
              style={{
                left: `${String(x)}%`,
                top: `${String(y(value))}%`,
                background: weaponColor(lab, id),
              }}
            />
          );
        })}
      </div>

      <label className="range">
        <strong>Range {metres(view.metres)}</strong>
        <input
          type="range"
          min={0}
          max={view.maxMetres}
          value={view.metres}
          onChange={(event) => {
            onRange(event.target.valueAsNumber);
          }}
        />
      </label>
      {cannotKill.map(({ id, text }) => (
        <p key={id} className="ui-note">
          {text}
        </p>
      ))}
      <p className="ui-note">
        {zoomed ? 'Scroll or drag to pan.' : 'Ctrl/Cmd + scroll or trackpad pinch to zoom.'}
      </p>
    </div>
  );
}
