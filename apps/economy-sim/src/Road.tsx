import { useEffect, useMemo, useRef, useState } from 'react';
import {
  createRoad,
  EDGE,
  fitting,
  pixelFor,
  passing,
  placeOf,
  playerAt,
  shopsAt,
  type Trip,
} from './road.ts';
import { number } from './text.ts';
import { useShift, useTimeline } from './Timeline.tsx';
import { useUnit } from './unit.ts';

const calm = matchMedia('(prefers-reduced-motion: reduce)');
const root = document.documentElement;

interface RoadProps {
  /** What the money is called. */
  currency: string;
  trip: Trip;
  onHold: (held: boolean) => void;
  /** A shop was dragged to another hour. */
  onMove: (id: string, hour: number) => void;
  /** An unlock was dragged to another hour. */
  onUnlock: (id: string, hour: number) => void;
  /** The player was dragged to another hour. */
  onHour: (hour: number) => void;
}

export function Road({ currency, trip: all, onHold, onMove, onUnlock, onHour }: RoadProps) {
  const unit = useUnit();
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createRoad>>(null);
  const { wide, zoom, pan } = useTimeline();
  const shift = useShift();
  const [drag, setDrag] = useState<{
    what: 'shop' | 'unlock' | 'player';
    id: string;
    by: number;
    /** The shops on the road when the drag began. Its price changes, and it mustn't vanish. */
    shown: ReadonlySet<string>;
  } | null>(null);
  const pixel = pixelFor(wide);
  const width = wide / pixel;
  const whole = useMemo(() => ({ ...all, view: { zoom, shift } }), [all, zoom, shift]);
  const held = drag?.shown;
  // Scrolling doesn't change which ones fit
  const room = useMemo(
    () => fitting({ ...all, view: { zoom, shift: 0 } }, width),
    [all, zoom, width],
  );
  const shown = held ?? room;
  const trip = useMemo(() => passing(whole, shown), [whole, shown]);

  useEffect(() => {
    if (!canvas.current) return;
    const road = createRoad(canvas.current);
    scene.current = road;
    let [frameId, last] = [0, 0];
    const frame = (now: number) => {
      road.step(Math.max(0, Math.min(50, now - last)));
      last = now;
      road.draw();
      frameId = requestAnimationFrame(frame);
    };
    const fit = () => {
      road.resize(root.dataset.theme === 'dark' ? 'dark' : 'light');
    };
    const resize = new ResizeObserver(fit);
    resize.observe(canvas.current);
    const themeChange = new MutationObserver(fit);
    themeChange.observe(root, { attributeFilter: ['data-theme'] });
    const seen = new IntersectionObserver((entries) => {
      cancelAnimationFrame(frameId);
      if (!entries.at(-1)?.isIntersecting || calm.matches) return;
      last = performance.now();
      frameId = requestAnimationFrame(frame);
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
    scene.current?.show(trip, calm.matches);
  }, [trip]);

  const shops = shopsAt(trip, width);
  const player = playerAt(trip, width);
  const unlocks = trip.unlocks.map(({ hour }) => placeOf(trip, width, hour));
  const xOf = (event: React.PointerEvent) =>
    (event.clientX - event.currentTarget.getBoundingClientRect().left) / pixel;
  const hourOf = (x: number) =>
    Math.max(
      0,
      Math.min(
        trip.axis,
        ((x + shift * width * zoom - EDGE) / (width * zoom - EDGE * 2)) * trip.axis,
      ),
    );
  const release = () => {
    setDrag(null);
    onHold(false);
  };

  return (
    <>
      <div
        className={drag ? 'road held' : 'road'}
        aria-hidden="true"
        onPointerDown={(event) => {
          const x = xOf(event);
          const low = event.clientY - event.currentTarget.getBoundingClientRect().top;
          const up = event.currentTarget.clientHeight - low;
          event.currentTarget.setPointerCapture(event.pointerId);
          const [what, places] =
            up < 24 * pixel
              ? (['unlock', unlocks] as const)
              : up > 48 * pixel
                ? (['shop', shops] as const)
                : ['player' as const, []];
          const index = places.findIndex((at) => Math.abs(at - x) < 18);
          if (index < 0) {
            setDrag({ what: 'player', id: '', by: 0, shown });
            onHour(hourOf(x));
          } else {
            setDrag({
              what,
              id: (what === 'shop' ? trip.stops : trip.unlocks)[index]?.id ?? '',
              by: x - (places[index] ?? x),
              shown,
            });
            onHold(true);
          }
        }}
        onPointerMove={(event) => {
          if (!drag) return;
          const x = xOf(event);
          if (x < 12) pan(-12);
          else if (x > width - 12) pan(12);
          const hour = hourOf(x - drag.by);
          if (drag.what === 'player') onHour(hour);
          else (drag.what === 'shop' ? onMove : onUnlock)(drag.id, hour);
        }}
        onPointerUp={release}
        onPointerCancel={release}
      >
        <canvas ref={canvas} />
        {trip.stops.map(({ hour }, i) => (
          <span key={i} className="sign" style={{ left: (shops[i] ?? 0) * pixel }}>
            {hour === null ? 'Never' : wide < 600 ? unit.short(hour) : unit.text(hour)}
          </span>
        ))}
        {trip.unlocks.map(({ name, hour }, i) => {
          const at = (unlocks[i] ?? 0) * pixel;
          const clear = unlocks.every((other, j) => j === i || Math.abs(other * pixel - at) > 260);
          const left = at > wide * 0.7;
          return (
            <span
              key={i}
              className={left ? 'unlock left' : 'unlock'}
              style={{ left: left ? at - 38 : at + 38 }}
            >
              {clear && wide >= 600 ? `${name}, ${unit.text(hour)}` : unit.short(hour)}
            </span>
          );
        })}
        <span
          className="purse"
          hidden={player < 0 || player > width}
          style={{ left: Math.max(58, Math.min(wide - 58, player * pixel)) }}
        >
          {number(trip.money)} {currency}
        </span>
      </div>
      {trip.stops.length < whole.stops.length && (
        <p className="below">
          There isn’t room for all {number(whole.stops.length)} shops on the road, so you’re seeing
          the {trip.stops.length} dearest that fit. They’re all in the list below.
        </p>
      )}
    </>
  );
}
