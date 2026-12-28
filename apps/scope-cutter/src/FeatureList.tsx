import { Button, ColorKey, NumberInput, Pane, TextInput } from '@gamedev-tools/ui';
import { useEffect, useEffectEvent, useRef, useState, type KeyboardEvent } from 'react';
import {
  addFeature,
  changeFeature,
  dayOf,
  finishDates,
  IMPORTANCE,
  MOST_HOURS,
  moveRow,
  parseDay,
  rowsOf,
  type Feature,
  type Plan,
} from './plan.ts';
import { longDate, shortDate } from './text.ts';

const LINE = 'cut-line';
const EDGE = 70;

interface FeatureListProps {
  plan: Plan;
  today: Date;
  onChange: (change: (plan: Plan) => Plan) => void;
  onDelete: (feature: Feature) => void;
}

export function FeatureList({ plan, today, onChange, onDelete }: FeatureListProps) {
  const list = useRef<HTMLOListElement>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  // What to focus once the list has been drawn again.
  const focus = useRef<string | null>(null);
  const rows = rowsOf(plan);
  const dates = finishDates(plan, today);
  const target = plan.targetDate === undefined ? null : parseDay(plan.targetDate);

  useEffect(() => {
    if (focus.current === null) return;
    const target = list.current?.querySelector<HTMLElement>(focus.current);
    focus.current = null;
    target?.focus();
    if (target instanceof HTMLInputElement) target.select();
  });

  const dragTo = useEffectEvent((y: number) => {
    const items = [...(list.current?.children ?? [])];
    const from = items.findIndex((item) => item.id === `row-${dragging ?? ''}`);
    const to = items.filter((item, i) => {
      const box = item.getBoundingClientRect();
      return i !== from && box.top + box.height / 2 < y;
    }).length;
    if (from !== to) onChange((current) => moveRow(current, from, to));
  });

  useEffect(() => {
    if (dragging === null) return;
    let y: number | null = null;
    let frameId = requestAnimationFrame(function scroll() {
      if (y !== null && (y < EDGE || y > innerHeight - EDGE)) {
        scrollBy(0, y < EDGE ? -9 : 9);
        dragTo(y);
      }
      frameId = requestAnimationFrame(scroll);
    });
    const onMove = (event: PointerEvent) => {
      y = event.clientY;
      dragTo(y);
    };
    const onEnd = () => {
      setDragging(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
    };
  }, [dragging]);

  const handle = (id: string, label: string, index: number) => (
    <button
      type="button"
      className="handle"
      aria-label={`Move ${label}, row ${String(index + 1)}. Use the up and down arrow keys.`}
      onPointerDown={(event) => {
        if (event.button === 0) setDragging(id);
      }}
      onKeyDown={(event: KeyboardEvent) => {
        const by = { ArrowUp: -1, ArrowDown: 1 }[event.key];
        if (by === undefined) return;
        event.preventDefault();
        focus.current = `#row-${CSS.escape(id)} .handle`;
        onChange((current) => moveRow(current, index, index + by));
      }}
    >
      <svg viewBox="0 0 10 16" aria-hidden="true">
        <path d="M1 1h3v3H1zM6 1h3v3H6zM1 6.5h3v3H1zM6 6.5h3v3H6zM1 12h3v3H1zM6 12h3v3H6z" />
      </svg>
    </button>
  );

  return (
    <Pane title="Features" note="Drag the line, or a feature, to change what ships">
      <div className="features-head" aria-hidden="true">
        <span>Done</span>
        <span>Name</span>
        <span>Importance</span>
        <span>Hours</span>
        <span>Done by</span>
      </div>
      <ol ref={list} className={dragging === null ? 'features' : 'features busy'}>
        {rows.map((row, index) => {
          const id = row?.id ?? LINE;
          const className = [
            row ? 'feature' : 'cut-line',
            index > plan.kept && 'cut',
            row?.done && 'done',
            dragging === id && 'held',
            index < plan.kept && !row?.done && target && (dates[index] ?? today) > target && 'late',
          ]
            .filter(Boolean)
            .join(' ');
          if (!row) {
            return (
              <li key={id} id={`row-${id}`} className={className}>
                {handle(id, 'the cut line', index)}
                <strong>Cut everything below</strong>
              </li>
            );
          }
          const change = (changes: Partial<Feature>) => {
            onChange((current) => changeFeature(current, id, changes));
          };
          const date = dates[index > plan.kept ? index - 1 : index] ?? today;
          return (
            <li key={id} id={`row-${id}`} className={className}>
              {handle(id, row.name, index)}
              <ColorKey
                color={IMPORTANCE.find((level) => level.id === row.importance)?.color ?? ''}
              />
              <label className="tick">
                <input
                  type="checkbox"
                  aria-label={`${row.name} is done`}
                  checked={row.done ?? false}
                  onChange={(event) => {
                    change({ done: event.target.checked });
                  }}
                />
              </label>
              <TextInput
                className="ui-input name"
                label="Name"
                value={row.name}
                onChange={(name) => {
                  change({ name });
                }}
              />
              <select
                className="ui-input importance"
                aria-label={`Importance of ${row.name}`}
                value={row.importance}
                onChange={(event) => {
                  const level = IMPORTANCE.find(({ id: value }) => value === event.target.value);
                  if (level) change({ importance: level.id });
                }}
              >
                {IMPORTANCE.map(({ id: value, label }) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
              <NumberInput
                label={`Hours for ${row.name}`}
                value={row.hours}
                max={MOST_HOURS}
                onChange={(hours) => {
                  change({ hours });
                }}
              />
              {row.done ? (
                <span className="finished">Done</span>
              ) : (
                <time dateTime={dayOf(date)} title={longDate(date)}>
                  {shortDate(date)}
                </time>
              )}
              <button
                type="button"
                className="remove"
                aria-label={`Delete ${row.name}`}
                onClick={() => {
                  onDelete(row);
                }}
              >
                ×
              </button>
            </li>
          );
        })}
      </ol>
      <Button
        onClick={() => {
          const id = crypto.randomUUID();
          focus.current = `#row-${CSS.escape(id)} .name`;
          onChange((current) =>
            addFeature(current, { id, name: 'New feature', hours: 20, importance: 'could' }),
          );
        }}
      >
        Add feature
      </Button>
    </Pane>
  );
}
