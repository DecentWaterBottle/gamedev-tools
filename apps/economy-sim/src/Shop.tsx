import { Button, NumberField, NumberInput, TextInput } from '@gamedev-tools/ui';
import { useEffect, useEffectEvent, useRef, useState, type ReactNode, type RefObject } from 'react';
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
import { colorOf } from './road.ts';
import { signed } from './text.ts';
import { place, ScrollBar, Ticks, TimeSlider, Track, useShift, useTimeline } from './Timeline.tsx';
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
  playing: boolean;
  /** The timeline mustn't change size under a handle that's being dragged. */
  onHold: (held: boolean) => void;
  onChange: (goals: readonly Goal[]) => void;
  onAdd: () => void;
  onIcon: (id: string) => void;
  onRemove: (id: string) => void;
  /** Moves it to the price list. */
  onList: (id: string) => void;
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

interface KeepUpProps {
  list: RefObject<HTMLDivElement | null>;
  /** Set while a row is showing its own bar, which mustn't move the row away. */
  busy: RefObject<boolean>;
  /** Set once someone scrolls the list themselves, until it's played or paused again. */
  theirs: RefObject<boolean>;
  playing: boolean;
  /** The hour each row's bar ends. */
  ends: readonly number[];
}

/** Scrolls a long list down as the timeline scrolls along, so the rows with bars are in sight. */
function KeepUp({ list, busy, theirs, playing, ends }: KeepUpProps) {
  const { axis, zoom } = useTimeline();
  const shift = useShift();
  const keepUp = useEffectEvent(() => {
    const box = list.current;
    if (
      !box ||
      zoom <= 1 ||
      busy.current ||
      (playing && theirs.current) ||
      box.contains(document.activeElement)
    )
      return;
    const part = shift / (1 - 1 / zoom);
    const index = ends.findIndex((hour) => hour >= part * axis);
    const rows = box.querySelectorAll<HTMLElement>('.goal-item');
    const at = index < 0 ? ends.length - 1 : index;
    const row = rows[at];
    if (!row) return;
    const top = row.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop;
    // How far along this row's bar it is, so the list glides from row to row
    const [from, to] = [ends[at - 1] ?? 0, ends[at] ?? axis];
    const along = to > from ? Math.min(1, (part * axis - from) / (to - from)) : 1;
    const head = box.querySelector<HTMLElement>('.head')?.offsetHeight ?? 0;
    // The first row at the start, the last at the end, and in between on the way
    box.scrollTo({
      top: top - head + along * row.offsetHeight - part * (box.clientHeight - head),
    });
  });
  useEffect(() => {
    keepUp();
  }, [shift]);
  return null;
}

export function Shop({
  economy,
  type,
  run,
  luck,
  axis,
  now,
  playing,
  onHold,
  onChange,
  onAdd,
  onIcon,
  onRemove,
  onList,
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
  const scroller = useRef<HTMLDivElement>(null);
  const many = goals.length > 8;
  // Something added goes at the bottom, which may be out of sight
  const ends = useRef({ count: goals.length, last: goals.at(-1)?.id });
  useEffect(() => {
    const [count, last] = [goals.length, goals.at(-1)?.id];
    if (count === ends.current.count + 1 && last !== ends.current.last)
      scroller.current?.scrollTo({ top: scroller.current.scrollHeight });
    ends.current = { count, last };
  }, [goals]);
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
    let y: number | null = null;
    let frameId = 0;
    const onMove = (event: PointerEvent) => {
      y = event.clientY;
      dragTo(y);
    };
    // Holding a row near the top or bottom scrolls the list
    const frame = () => {
      const box = scroller.current?.getBoundingClientRect();
      if (box && y !== null) {
        const by = y < box.top + 60 ? -8 : y > box.bottom - 40 ? 8 : 0;
        const before = scroller.current?.scrollTop;
        if (by !== 0) scroller.current?.scrollBy({ top: by });
        if (scroller.current?.scrollTop !== before) dragTo(y);
      }
      frameId = requestAnimationFrame(frame);
    };
    frameId = requestAnimationFrame(frame);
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
  const part = (hour: number) => Math.min(1, hour / axis);
  const { show } = useTimeline();
  const showing = useRef(false);
  const scrolled = useRef(false);
  useEffect(() => {
    scrolled.current = false;
  }, [playing]);
  const takeOver = () => {
    scrolled.current = true;
  };
  const late = run.brokeAt === null ? `Over ${unit.text(MOST_HOURS)}` : 'Never';

  return (
    <div className={dragging === null ? 'shop' : 'shop busy'} ref={list}>
      <div
        className={many ? 'goals many' : 'goals'}
        ref={scroller}
        onPointerDown={takeOver}
        onTouchMove={takeOver}
        onWheel={(event) => {
          // Sideways moves the timeline instead
          if (Math.abs(event.deltaY) > Math.abs(event.deltaX) && !event.shiftKey) takeOver();
        }}
      >
        {many && (
          <KeepUp
            list={scroller}
            busy={showing}
            theirs={scrolled}
            playing={playing}
            ends={goals.map((_, i) => hoursAt(economy, run.bought[i] ?? Infinity))}
          />
        )}
        <div className="row goal head" aria-hidden="true">
          <span />
          <span />
          <span>Name</span>
          <span>Price</span>
          <Ticks />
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
              <div
                className="row goal"
                onClick={(event) => {
                  // Its bar may be further along than the timeline is showing
                  if (event.target instanceof Element && event.target.closest('.track')) return;
                  showing.current = true;
                  show(end ?? axis);
                  requestAnimationFrame(() => {
                    showing.current = false;
                  });
                }}
              >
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
                <Track now={now}>
                  {start !== null && (
                    <i
                      className={end === null ? 'saving never' : 'saving'}
                      style={{
                        ...place({ from: part(start), to: part(end ?? axis) }),
                        background: colorOf(id),
                      }}
                    />
                  )}
                  {end !== null && range && range.lucky !== null && (
                    <i
                      className="luck"
                      style={place({ from: part(range.lucky), to: part(range.unlucky ?? axis) })}
                    />
                  )}
                  <TimeSlider
                    label={`${name}, when players can afford it`}
                    text={end === null ? late : unit.text(end)}
                    hour={end ?? axis}
                    step="any"
                    disabled={start === null}
                    onHold={onHold}
                    onHour={(hour) => {
                      const price = priceAt(economy, type, i, hour);
                      if (price !== null) edit(id, { price });
                    }}
                    onKeyDown={(event) => {
                      const by = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[
                        event.key
                      ];
                      if (!by) return;
                      event.preventDefault();
                      const price = priceAt(economy, type, i, (end ?? axis) + by * unit.size);
                      if (price !== null) edit(id, { price });
                    }}
                  />
                </Track>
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
                    label="Once they have it, they earn (% more)"
                    value={goal.earns}
                    min={-90}
                    max={500}
                    onChange={(earns) => {
                      edit(id, { earns });
                    }}
                  />
                  <NumberField
                    label="Once they have it, they spend (% more)"
                    value={goal.costs}
                    min={-90}
                    max={500}
                    onChange={(costs) => {
                      edit(id, { costs });
                    }}
                  />
                  <NumberField
                    label={`Players can’t buy it before (${unit.many})`}
                    value={unit.show(goal.from)}
                    max={unit.show(MOST_HOURS)}
                    onChange={(from) => {
                      edit(id, { from: unit.hours(from) });
                    }}
                  />
                  <Button
                    onClick={() => {
                      onList(id);
                    }}
                  >
                    Move to the small items
                  </Button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      <ScrollBar />
      {goals.length > 0 && (
        <p className="below legend">
          <span>
            <i className="key saving" /> How long they spend saving for it, in the same colour as
            its shop
          </span>
          <span>
            <i className="key luck" /> Some players are luckier than others, but 8 in 10 will get it
            along this line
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
