import { seriesColor, Button, NumberField, NumberInput, TextInput } from '@gamedev-tools/ui';
import {
  useEffect,
  useEffectEvent,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import {
  hoursAt,
  MOST_HOURS,
  MOST_MONEY,
  moveGoal,
  priceAt,
  stepOf,
  type Economy,
  type Goal,
  type Luck,
  type PlayerType,
  type Run,
} from './economy.ts';
import { IconButton } from './Icon.tsx';
import { MoreButton, RemoveButton } from './More.tsx';
import { signed } from './text.ts';
import { useUnit, type Unit } from './unit.ts';

interface ShopProps {
  economy: Economy;
  type: PlayerType;
  run: Run;
  luck: Luck;
  /** How many hours the timeline covers. */
  axis: number;
  /** The hour the player on the road has got to. */
  now: number;
  /** The timeline mustn't change size under a handle that's being dragged. */
  onHold: (held: boolean) => void;
  onChange: (goals: readonly Goal[]) => void;
  onAdd: () => void;
  onIcon: (id: string) => void;
  onRemove: (id: string) => void;
  /** More buttons beside Add. */
  children: ReactNode;
}

const extras = ({ earns, costs, from }: Goal, unit: Unit) =>
  [
    from > 0 && `Locked until ${unit.text(from)}`,
    earns !== 0 && `Earn ${signed(earns)}`,
    costs !== 0 && `Spend ${signed(costs)}`,
  ]
    .filter(Boolean)
    .join(', ');

export const place = (values: Record<string, number>) =>
  Object.fromEntries(
    Object.entries(values).map(([key, value]) => [`--${key}`, value]),
  ) as CSSProperties;

/** Round numbers along the timeline, in hours. */
export function ticksFor(axis: number, { size }: Unit) {
  const long = axis / size;
  const gap = [1, 2, 5, 10, 20, 50, 100, 200, 500].find((n) => long / n <= 6) ?? 500;
  return Array.from({ length: Math.floor(long / gap + 0.001) + 1 }, (_, i) => i * gap * size);
}

export function Shop({
  economy,
  type,
  run,
  luck,
  axis,
  now,
  onHold,
  onChange,
  onAdd,
  onIcon,
  onRemove,
  children,
}: ShopProps) {
  const [open, setOpen] = useState<string | null>(null);
  const { goals } = economy;
  const unit = useUnit();
  const edit = (id: string, part: Partial<Goal>) => {
    onChange(goals.map((goal) => (goal.id === id ? { ...goal, ...part } : goal)));
  };
  const list = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState<string | null>(null);
  /** The row whose grip needs the focus again after a move. */
  const focus = useRef<string | null>(null);
  useEffect(() => {
    if (focus.current === null) return;
    list.current
      ?.querySelector<HTMLElement>(`[data-id="${CSS.escape(focus.current)}"] .handle`)
      ?.focus();
    focus.current = null;
  });
  const dragTo = useEffectEvent((y: number) => {
    const rows = [...(list.current?.querySelectorAll('.goal-item') ?? [])];
    const from = goals.findIndex(({ id }) => id === dragging);
    const to = rows.filter((row, i) => {
      const box = row.getBoundingClientRect();
      return i !== from && box.top + box.height / 2 < y;
    }).length;
    if (from >= 0 && from !== to) onChange(moveGoal(goals, from, to));
  });
  useEffect(() => {
    if (dragging === null) return;
    const onMove = (event: PointerEvent) => {
      dragTo(event.clientY);
    };
    const onEnd = () => {
      setDragging(null);
    };
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onEnd);
    window.addEventListener('pointercancel', onEnd);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onEnd);
      window.removeEventListener('pointercancel', onEnd);
    };
  }, [dragging]);
  const ticks = ticksFor(axis, unit);
  const size = ticks[1] ?? 1;
  const part = (hour: number) => Math.min(1, hour / axis);
  const late = run.brokeAt === null ? `Over ${unit.text(MOST_HOURS)}` : 'Never';
  const release = () => {
    onHold(false);
  };

  return (
    <div className={dragging === null ? 'shop' : 'shop busy'} ref={list}>
      <div className="row goal head" aria-hidden="true">
        <span />
        <span />
        <span>Name</span>
        <span>Price</span>
        <div className="ticks">
          {ticks.map((tick) => (
            <span key={tick} style={place({ at: part(tick) })}>
              {tick === size && tick > 0 ? unit.text(tick) : Math.round(tick / unit.size)}
            </span>
          ))}
        </div>
        <span>Can afford it</span>
      </div>
      {goals.map((goal, i) => {
        const { id, name } = goal;
        const step = run.bought[i];
        const from = i === 0 ? 0 : run.bought[i - 1];
        const start = from === undefined ? null : hoursAt(economy, from);
        const end = step === undefined ? null : hoursAt(economy, step);
        const range = luck[i];
        return (
          <div
            className={dragging === id ? 'item goal-item held' : 'item goal-item'}
            key={id}
            data-id={id}
          >
            <div className="row goal">
              <button
                type="button"
                className="handle"
                aria-label={`Move ${name}, number ${String(i + 1)}. Use the up and down arrow keys.`}
                onPointerDown={(event) => {
                  if (event.button === 0) setDragging(id);
                }}
                onKeyDown={(event) => {
                  const by = { ArrowUp: -1, ArrowDown: 1 }[event.key];
                  if (by === undefined) return;
                  event.preventDefault();
                  focus.current = id;
                  onChange(moveGoal(goals, i, i + by));
                }}
              >
                <svg viewBox="0 0 10 16" aria-hidden="true">
                  <path d="M1 1h3v3H1zM6 1h3v3H6zM1 6.5h3v3H1zM6 6.5h3v3H6zM1 12h3v3H1zM6 12h3v3H6z" />
                </svg>
              </button>
              <IconButton
                icon={goal.icon}
                name={name}
                onClick={() => {
                  onIcon(id);
                }}
              />
              <div className="named">
                <TextInput
                  className="ui-input name"
                  label="Name"
                  value={name}
                  onChange={(next) => {
                    edit(id, { name: next });
                  }}
                />
                {extras(goal, unit) && <span className="extras">{extras(goal, unit)}</span>}
              </div>
              <label className="small">
                <span>Price</span>
                <NumberInput
                  label={`${name}, price`}
                  value={goal.price}
                  max={MOST_MONEY}
                  step={100}
                  onChange={(price) => {
                    edit(id, { price });
                  }}
                />
              </label>
              <div className="track">
                {ticks.map((tick) => (
                  <i key={tick} className="rule" style={place({ from: part(tick) })} />
                ))}
                {start !== null && (
                  <i
                    className={end === null ? 'saving never' : 'saving'}
                    style={{
                      ...place({ from: part(start), to: part(end ?? axis) }),
                      background: seriesColor(type.color),
                    }}
                  />
                )}
                {end !== null && range && range.lucky !== null && (
                  <i
                    className="luck"
                    style={place({ from: part(range.lucky), to: part(range.unlucky ?? axis) })}
                  />
                )}
                <i className="now" style={place({ from: part(now) })} />
                <input
                  type="range"
                  aria-label={`${name}, when players can afford it`}
                  aria-valuetext={end === null ? late : unit.text(end)}
                  min={0}
                  max={axis}
                  step="any"
                  disabled={start === null}
                  value={end ?? axis}
                  onPointerDown={() => {
                    onHold(true);
                  }}
                  onPointerUp={release}
                  onPointerCancel={release}
                  onKeyDown={(event) => {
                    const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[
                      event.key
                    ];
                    if (!by) return;
                    event.preventDefault();
                    const price = priceAt(economy, type, i, (end ?? axis) + by * unit.size);
                    if (price !== null) edit(id, { price });
                  }}
                  onChange={(event) => {
                    const price = priceAt(economy, type, i, event.target.valueAsNumber);
                    if (price !== null) edit(id, { price });
                  }}
                />
              </div>
              <div className="when">
                {end === null || start === null ? (
                  <b className="never">{late}</b>
                ) : (
                  <>
                    <b>After {unit.text(end)}</b>
                    <span>
                      {/* Held back by the lock, not by money */}
                      {goal.from > start && end - goal.from < stepOf(economy)
                        ? 'As soon as it unlocks'
                        : `${unit.between(start, end)} of saving`}
                    </span>
                  </>
                )}
              </div>
              <MoreButton
                name={name}
                open={open === id}
                onClick={() => {
                  setOpen(open === id ? null : id);
                }}
              />
              <RemoveButton
                name={name}
                onClick={() => {
                  onRemove(id);
                }}
              />
            </div>
            {open === id && (
              <div className="details">
                <NumberField
                  label="They then earn (% more)"
                  value={goal.earns}
                  min={-90}
                  max={500}
                  onChange={(earns) => {
                    edit(id, { earns });
                  }}
                />
                <NumberField
                  label="They then spend (% more)"
                  value={goal.costs}
                  min={-90}
                  max={500}
                  onChange={(costs) => {
                    edit(id, { costs });
                  }}
                />
                <NumberField
                  label={`Can’t be bought before (${unit.many})`}
                  value={unit.show(goal.from)}
                  max={unit.show(MOST_HOURS)}
                  onChange={(from) => {
                    edit(id, { from: unit.hours(from) });
                  }}
                />
              </div>
            )}
          </div>
        );
      })}
      {goals.length > 0 && (
        <p className="below legend">
          <span>
            <i className="key saving" style={{ background: seriesColor(type.color) }} /> Saving up
            for it
          </span>
          <span>
            <i className="key luck" /> When 8 in 10 players get it, depending on luck
          </span>
        </p>
      )}
      <div className="add">
        <Button onClick={onAdd}>Add an item</Button>
        {children}
      </div>
    </div>
  );
}
