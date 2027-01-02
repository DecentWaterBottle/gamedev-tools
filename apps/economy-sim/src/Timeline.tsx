import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { EDGE as ROAD_EDGE, pixelFor } from './road.ts';
import { ticksFor, zoomFor } from './ticks.ts';
import { useUnit } from './unit.ts';

/** Half a slider's handle. */
const HANDLE = 14;

export const place = (values: Record<string, number>) =>
  Object.fromEntries(
    Object.entries(values).map(([key, value]) => [`--${key}`, value]),
  ) as CSSProperties;

interface View {
  axis: number;
  /** How wide the part on screen is. */
  wide: number;
  zoom: number;
  /** The space at each end. The road has the same. */
  edge: number;
  /** Scrolls to an hour if it's out of sight. */
  show: (hour: number) => void;
  /** Scrolls along by some pixels. False at the end. */
  pan: (by: number) => boolean;
}
const ViewContext = createContext<View | null>(null);
/** Changes all the time while it scrolls, so it's kept apart from the rest. */
const ShiftContext = createContext(0);
export const useShift = () => useContext(ShiftContext);
const BarContext = createContext<((to: number) => void) | null>(null);
export function useTimeline(): View {
  const view = useContext(ViewContext);
  if (!view) throw new Error('No Timeline');
  return view;
}

interface TimelineProps {
  /** How many hours it covers. */
  axis: number;
  /** The hour the player has got to. */
  now: number;
  /** The timeline keeps the player in sight while they walk. */
  playing: boolean;
  /** Something on it is being dragged, so it mustn't move. */
  held: boolean;
  children: ReactNode;
}

/** Scrolls every row inside it along together, when the time is too long to fit. */
export function Timeline({ axis, now, playing, held, children }: TimelineProps) {
  const unit = useUnit();
  const [wide, setWide] = useState(1000);
  const zoom = zoomFor(axis, unit, wide);
  const edge = ROAD_EDGE * pixelFor(wide);
  const all = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);
  /** How much of it is off to the left, from 0 to 1. */
  const shift = useRef(0);
  const long = zoom > 1;

  const moveTo = useCallback(
    (to: number) => {
      const before = shift.current;
      shift.current = Math.max(0, Math.min(1 - 1 / zoom, to));
      all.current?.style.setProperty('--shift', String(shift.current));
      setShown(shift.current);
      return shift.current !== before;
    },
    [zoom],
  );
  useEffect(() => {
    moveTo(shift.current);
  }, [moveTo]);
  useLayoutEffect(() => {
    const element = all.current;
    if (!element) return;
    const fit = () => {
      setWide(element.clientWidth);
    };
    fit();
    const resize = new ResizeObserver(fit);
    resize.observe(element);
    return () => {
      resize.disconnect();
    };
  }, []);
  /** Set once someone scrolls it themselves, until the player walks back to the middle. */
  const loose = useRef(false);
  const scrollTo = useCallback(
    (to: number) => {
      loose.current = true;
      return moveTo(to);
    },
    [moveTo],
  );
  const pan = useCallback(
    (by: number) => scrollTo(shift.current + by / (wide * zoom)),
    [scrollTo, wide, zoom],
  );
  /** Where an hour is on screen. */
  const spotOf = useCallback(
    (hour: number) =>
      edge + Math.min(1, hour / axis) * (wide * zoom - edge * 2) - shift.current * wide * zoom,
    [axis, edge, wide, zoom],
  );
  const show = useCallback(
    (hour: number) => {
      const at = spotOf(hour);
      if (at < edge - 1 || at > wide - edge + 1) pan(at - wide / 2);
    },
    [edge, pan, spotOf, wide],
  );
  const view = useMemo(
    () => ({ axis, wide, zoom, edge, show, pan }),
    [axis, wide, zoom, edge, show, pan],
  );

  const before = useRef({ hour: now, time: 0 });
  const follow = useEffectEvent(() => {
    const last = before.current;
    const time = performance.now();
    before.current = { hour: now, time };
    if (!playing) {
      show(now);
      return;
    }
    const middle = wide * 0.45;
    const at = spotOf(now);
    if (now < last.hour) loose.current = false;
    if (loose.current) {
      const was = spotOf(last.hour);
      const met = [middle, wide - edge].some((line) => was < line && at >= line);
      if (!met) return;
      loose.current = false;
    }
    // Glides after them, so nothing jumps
    const near = at > -edge && at < wide + edge;
    const ease = near ? 1 - Math.exp(-Math.min(50, time - last.time) / 250) : 1;
    moveTo(shift.current + ((at - middle) * ease) / (wide * zoom));
  });
  useEffect(() => {
    if (playing) loose.current = false;
  }, [playing]);
  useEffect(() => {
    if (held) loose.current = true;
  }, [held]);
  useEffect(() => {
    follow();
  }, [now]);

  useEffect(() => {
    const element = all.current;
    if (!element || !long) return;
    // React can't stop the page scrolling from its own wheel events
    const onWheel = (event: WheelEvent) => {
      const by = event.shiftKey && event.deltaX === 0 ? event.deltaY : event.deltaX;
      const inside =
        event.target instanceof Element && event.target.closest('.track, .ticks, .road');
      if (!inside || by === 0 || (!event.shiftKey && Math.abs(event.deltaY) > Math.abs(by))) return;
      event.preventDefault();
      pan(by);
    };
    element.addEventListener('wheel', onWheel, { passive: false });
    return () => {
      element.removeEventListener('wheel', onWheel);
    };
  }, [long, pan]);

  const grabbed = useRef<number | null>(null);
  return (
    <ViewContext value={view}>
      <BarContext value={scrollTo}>
        <ShiftContext value={shown}>
          <div
            className={long ? 'timeline long' : 'timeline'}
            ref={all}
            style={place({ zoom, wide, edge })}
            onPointerDown={(event) => {
              const { target } = event;
              if (!long || !(target instanceof Element) || target.matches('input')) return;
              if (!target.closest('.track, .ticks')) return;
              grabbed.current = event.clientX;
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={(event) => {
              if (grabbed.current === null) return;
              pan(grabbed.current - event.clientX);
              grabbed.current = event.clientX;
            }}
            onPointerUp={() => {
              grabbed.current = null;
            }}
            onPointerCancel={() => {
              grabbed.current = null;
            }}
          >
            {children}
          </div>
        </ShiftContext>
      </BarContext>
    </ViewContext>
  );
}

/** The bar that scrolls it, when it doesn't all fit. */
export function ScrollBar() {
  const { wide, zoom, pan } = useTimeline();
  const moveTo = useContext(BarContext);
  const shift = useShift();
  if (zoom <= 1) return null;
  const most = 1 - 1 / zoom;
  const step = (way: number) => {
    pan(way * wide * 0.8);
  };
  return (
    <div className="scroller">
      <button
        type="button"
        aria-label="Earlier"
        onClick={() => {
          step(-1);
        }}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="M10 3 5 8l5 5" />
        </svg>
      </button>
      <input
        className="bar"
        type="range"
        aria-label="Scroll the timeline"
        min={0}
        max={1}
        step="any"
        value={Math.min(1, shift / most)}
        onChange={(event) => {
          moveTo?.(event.target.valueAsNumber * most);
        }}
      />
      <button
        type="button"
        aria-label="Later"
        onClick={() => {
          step(1);
        }}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          <path d="m6 3 5 5-5 5" />
        </svg>
      </button>
    </div>
  );
}

/** The hours along the top. */
export function Ticks() {
  const { axis, wide } = useTimeline();
  const unit = useUnit();
  const ticks = ticksFor(axis, unit, wide);
  return (
    <div className="ticks">
      <div className="lane">
        {ticks.map((tick, i) => (
          <span key={tick} style={place({ at: Math.min(1, tick / axis) })}>
            {i === 1 ? unit.text(tick) : Math.round(tick / unit.size).toLocaleString('en-GB')}
          </span>
        ))}
      </div>
    </div>
  );
}

/** One row's part of the timeline. */
export function Track({ now, children }: { now: number; children: ReactNode }) {
  const { axis, wide } = useTimeline();
  const gap = ticksFor(axis, useUnit(), wide)[1] ?? axis;
  return (
    <div className="track">
      <div className="lane">
        <i className="rules" style={place({ gap: gap / axis })} />
        {children}
        <i className="now" style={place({ from: Math.min(1, now / axis) })} />
      </div>
    </div>
  );
}

interface TimeSliderProps {
  label: string;
  text: string;
  hour: number;
  step: number | 'any';
  disabled: boolean;
  /** The timeline mustn't change size while it's being dragged. */
  onHold: (held: boolean) => void;
  onHour: (hour: number) => void;
  onKeyDown?: (event: KeyboardEvent) => void;
}

/** The handle on a row. Dragging it to the edge scrolls the timeline. */
export function TimeSlider({
  label,
  text,
  hour,
  step,
  disabled,
  onHold,
  onHour,
  onKeyDown,
}: TimeSliderProps) {
  const { axis, show, pan } = useTimeline();
  const input = useRef<HTMLInputElement>(null);
  const [holding, setHolding] = useState(false);
  const dragged = useRef(false);
  const push = useEffectEvent((x: number) => {
    const track = input.current?.closest('.track')?.getBoundingClientRect();
    if (!track || !input.current) return;
    const by = x > track.right - 24 ? 8 : x < track.left + 24 ? -8 : 0;
    if (by === 0 || !pan(by)) return;
    const lane = input.current.getBoundingClientRect();
    const inside = Math.min(track.right, Math.max(track.left, x));
    const at = ((inside - lane.left - HANDLE) / (lane.width - HANDLE * 2)) * axis;
    onHour(Math.max(0, Math.min(axis, at)));
  });
  const settle = useEffectEvent(() => {
    show(hour);
  });
  useEffect(() => {
    if (!holding) {
      // Letting go can change how long the timeline is
      if (dragged.current) settle();
      dragged.current = false;
      return;
    }
    dragged.current = true;
    let x: number | null = null;
    let frameId = 0;
    const onMove = (event: PointerEvent) => {
      x = event.clientX;
    };
    const frame = () => {
      if (x !== null) push(x);
      frameId = requestAnimationFrame(frame);
    };
    frameId = requestAnimationFrame(frame);
    window.addEventListener('pointermove', onMove);
    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('pointermove', onMove);
    };
  }, [holding]);
  const release = () => {
    setHolding(false);
    onHold(false);
  };
  return (
    <input
      ref={input}
      type="range"
      aria-label={label}
      aria-valuetext={text}
      min={0}
      max={axis}
      step={step}
      disabled={disabled}
      value={hour}
      onPointerDown={() => {
        setHolding(true);
        onHold(true);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onKeyDown={onKeyDown}
      onChange={(event) => {
        onHour(event.target.valueAsNumber);
      }}
    />
  );
}
