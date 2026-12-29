import { useEffect, useRef, useState } from 'react';
import { createRoad, placeOf, playerAt, shopsAt, type Trip } from './road.ts';
import { number } from './text.ts';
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

export function Road({ currency, trip, onHold, onMove, onUnlock, onHour }: RoadProps) {
  const unit = useUnit();
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = useRef<ReturnType<typeof createRoad>>(null);
  const [wide, setWide] = useState(900);
  const [drag, setDrag] = useState<{
    what: 'shop' | 'unlock' | 'player';
    id: string;
    by: number;
  } | null>(null);
  const pixel = wide < 600 ? 2 : 3;
  const width = wide / pixel;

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
      setWide(canvas.current?.clientWidth ?? 900);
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
    Math.max(0, Math.min(trip.axis, ((x - 20) / (width - 40)) * trip.axis));
  const release = () => {
    setDrag(null);
    onHold(false);
  };

  return (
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
          setDrag({ what: 'player', id: '', by: 0 });
          onHour(hourOf(x));
        } else {
          setDrag({
            what,
            id: (what === 'shop' ? trip.stops : trip.unlocks)[index]?.id ?? '',
            by: x - (places[index] ?? x),
          });
          onHold(true);
        }
      }}
      onPointerMove={(event) => {
        if (!drag) return;
        const hour = hourOf(xOf(event) - drag.by);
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
      <span className="purse" style={{ left: Math.max(58, Math.min(wide - 58, player * pixel)) }}>
        {number(trip.money)} {currency}
      </span>
    </div>
  );
}
