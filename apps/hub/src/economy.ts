import {
  hoursAt,
  playAverage,
  priceAt,
  stepOf,
  typeIn,
  type Economy,
} from '@gamedev-tools/economy-sim/economy';
import { SAMPLE } from '@gamedev-tools/economy-sim/examples';
import { createRoad, playerAt, shopsAt, type Trip } from '@gamedev-tools/economy-sim/road';
import { element } from './page.ts';
import { calm, show, type Picture } from './show.ts';

const PLAYER = typeIn(SAMPLE, 'average');
const text = (hours: number) =>
  `${String(Math.round(hours))} ${Math.round(hours) === 1 ? 'hour' : 'hours'}`;

/** Where everything on the road is after some hours. */
function tripOf(economy: Economy, axis: number, hour: number): Trip {
  const run = playAverage(economy, PLAYER);
  const step = Math.floor(hour / stepOf(economy));
  return {
    stops: economy.goals.map(({ id, icon, price }, i) => {
      const when = run.bought[i];
      return { id, icon, price, hour: when === undefined ? null : hoursAt(economy, when) };
    }),
    axis,
    hour,
    money: run.money[step] ?? 0,
    owned: run.bought.filter((when) => when <= step).length,
    unlocks: [],
  };
}

/** Walks to the end, waits a moment, and starts again. */
function walk(axis: number, ms: number, onHour: (hour: number) => void) {
  let at = 0;
  return (passed: number) => {
    at += passed;
    if (at > ms + 1800) at = 0;
    onHour(Math.min(1, at / ms) * axis);
  };
}

export function economyCard() {
  const canvas = element('card-economy-sim', HTMLCanvasElement);
  const road = createRoad(canvas, { pixel: () => 3, floor: 22, sunAt: 0.5 });
  const economy = { ...SAMPLE, goals: SAMPLE.goals.slice(0, 2) };
  road.show(tripOf(economy, 17, 8), calm.matches);
  show(
    canvas,
    road,
    walk(17, 6500, (hour) => {
      road.show(tripOf(economy, 17, hour), false);
    }),
  );
}

/** Move a shop and see what its price has to be. */
export function economyDemo() {
  const AXIS = 50;
  const canvas = element('road', HTMLCanvasElement);
  const slider = element('save-hour', HTMLInputElement);
  const signs = element('road-signs', HTMLElement);
  const pixel = (width: number) => (width < 700 ? 2 : width < 1100 ? 3 : 4);
  const road = createRoad(canvas, { pixel, floor: 38, sunAt: 0.94 });
  let economy: Economy = { ...SAMPLE, goals: SAMPLE.goals.slice(0, 3) };
  let chosen = 1;
  let hour = calm.matches ? 15 : 0;
  const labels = [...economy.goals.map(() => 'sign'), 'purse'].map((name) => {
    const label = document.createElement('span');
    label.className = name;
    signs.append(label);
    return label;
  });

  const place = (trip: Trip) => {
    const size = pixel(canvas.clientWidth);
    const width = canvas.clientWidth / size;
    const shops = shopsAt(trip, width);
    labels.forEach((label, i) => {
      const stop = trip.stops[i];
      if (stop) {
        label.textContent =
          stop.hour === null
            ? 'Never'
            : size === 2
              ? `${String(Math.round(stop.hour))}h`
              : text(stop.hour);
        label.style.left = `${String((shops[i] ?? 0) * size)}px`;
        label.style.bottom = `${String(84 * size)}px`;
      } else {
        const x = playerAt(trip, width) * size;
        label.textContent = `${Math.round(trip.money).toLocaleString('en-GB')} cash`;
        label.style.left = `${String(Math.max(60, Math.min(canvas.clientWidth - 60, x)))}px`;
        label.style.bottom = `${String(6 * size)}px`;
      }
    });
  };
  const update = (still = calm.matches) => {
    const trip = tripOf(economy, AXIS, hour);
    road.show(trip, still);
    place(trip);
    return trip;
  };
  const answer = () => {
    const { stops } = update();
    const [goal, stop] = [economy.goals[chosen], stops[chosen]];
    if (!goal || !stop) return;
    const end = stop.hour ?? AXIS;
    const wait = Math.round(end) - Math.round(stops[chosen - 1]?.hour ?? 0);
    slider.value = String(end);
    slider.setAttribute('aria-valuetext', text(end));
    element('save-name', HTMLElement).textContent = `${goal.name} after ${text(end)}`;
    element('save-wait', HTMLElement).textContent = String(wait);
    element('save-word', HTMLElement).textContent = wait === 1 ? 'hour' : 'hours';
    element('save-price', HTMLElement).textContent =
      `So the ${goal.name} costs ${goal.price.toLocaleString('en-GB')}`;
  };
  const move = (to: number) => {
    const price = priceAt(economy, PLAYER, chosen, to);
    if (price === null) return;
    economy = {
      ...economy,
      goals: economy.goals.map((goal, i) => (i === chosen ? { ...goal, price } : goal)),
    };
    answer();
  };
  slider.addEventListener('input', () => {
    move(slider.valueAsNumber);
  });

  let grabbed: number | null = null;
  const xOf = (event: PointerEvent) =>
    (event.clientX - canvas.getBoundingClientRect().left) / pixel(canvas.clientWidth);
  canvas.addEventListener('pointerdown', (event) => {
    const shops = shopsAt(
      tripOf(economy, AXIS, hour),
      canvas.clientWidth / pixel(canvas.clientWidth),
    );
    const x = xOf(event);
    const near = shops.findIndex((at) => Math.abs(at - x) < 19);
    if (near < 0) return;
    chosen = near;
    grabbed = x - (shops[near] ?? x);
    canvas.setPointerCapture(event.pointerId);
    canvas.classList.add('held');
    answer();
  });
  canvas.addEventListener('pointermove', (event) => {
    if (grabbed === null) return;
    const room = canvas.clientWidth / pixel(canvas.clientWidth) - 40;
    move(Math.max(1, Math.min(AXIS, ((xOf(event) - grabbed - 20) / room) * AXIS)));
  });
  for (const end of ['pointerup', 'pointercancel'] as const)
    canvas.addEventListener(end, () => {
      grabbed = null;
      canvas.classList.remove('held');
    });

  answer();
  // The opposite of the page, so it doesn't look like the crate above it
  const picture: Picture = {
    ...road,
    resize(theme) {
      road.resize(theme === 'dark' ? 'light' : 'dark');
      update();
    },
  };
  show(
    canvas,
    picture,
    walk(AXIS, 13000, (next) => {
      hour = next;
      update(false);
    }),
  );
}
