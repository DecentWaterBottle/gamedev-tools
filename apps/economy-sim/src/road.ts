import {
  drawItem,
  drawNumber,
  itemWidth,
  PALETTES,
  paintScenery,
  rectOn,
  type Rect,
  type Scenery,
  type Theme,
} from '@gamedev-tools/pixel';

export interface Stop {
  id: string;
  icon: string;
  price: number;
  /** Null when players never get there. */
  hour: number | null;
}
export interface Trip {
  stops: readonly Stop[];
  /** The hour at the far end of the road. */
  axis: number;
  hour: number;
  money: number;
  owned: number;
  /** New ways to earn, and the hour each begins. */
  unlocks: readonly { id: string; icon: string; name: string; hour: number }[];
  /** Set when it scrolls with a timeline. Then every shop stands exactly at its hour. */
  view?: { zoom: number; shift: number };
}

/** The space before the first hour and after the last. */
export const EDGE = 20;
const GAP = 38;
const AWNINGS = ['#ec4647', '#3f70a8', '#6f9a4f', '#9887ef', '#c47f12'];
const SHIRTS = ['#3f70a8', '#a92c31', '#5f4fb8', '#476b35', '#274a78'];

/** The width a road is drawn at, in screen pixels for each drawn one. */
export const pixelFor = (width: number) => (width < 600 ? 2 : 3);

const looks = new Map<string, number>();
/** A number for each thing, so its shop and its bar have the same colour in any order. */
function lookOf(id: string) {
  const look = looks.get(id) ?? looks.size;
  looks.set(id, look);
  return look;
}
export const colorOf = (id: string) => AWNINGS[lookOf(id) % AWNINGS.length] ?? '';

/** How fast the hills and trees go past, next to the road. */
const FAR = 0.1;
const NEAR = 1 / 3;

/** Shops closer than this would cover each other's prices. */
const CLOSE = 33;

/** The shops with room to stand at their own hour. The dearest go first. */
export function fitting(trip: Trip, width: number): ReadonlySet<string> {
  const places = shopsAt(trip, width);
  const all = trip.stops.map(({ id, price }, i) => ({ id, price, at: places[i] ?? 0 }));
  const kept: typeof all = [];
  for (const one of all.sort((a, b) => b.price - a.price))
    if (kept.every(({ at }) => Math.abs(at - one.at) >= CLOSE)) kept.push(one);
  return new Set(kept.map(({ id }) => id));
}

/** The same trip with only some of the shops on the road. */
export function passing(trip: Trip, shown: ReadonlySet<string>): Trip {
  const seen = ({ id }: Stop) => shown.has(id);
  return {
    ...trip,
    stops: trip.stops.filter(seen),
    owned: trip.stops.slice(0, trip.owned).filter(seen).length,
  };
}

/** Where an hour is on a road that scrolls. */
function spotOf({ zoom, shift }: { zoom: number; shift: number }, part: number, width: number) {
  return EDGE + part * (width * zoom - EDGE * 2) - shift * width * zoom;
}

/** How far along a road that scrolls is. */
const scrolledBy = ({ view }: Trip, width: number) => (view ? view.shift * view.zoom * width : 0);

/** Where each shop stands. Shops that would overlap are moved apart, unless the road scrolls. */
export function shopsAt(
  { stops, axis, view }: Pick<Trip, 'stops' | 'axis' | 'view'>,
  width: number,
) {
  if (view) return stops.map(({ hour }) => spotOf(view, Math.min(1, (hour ?? axis) / axis), width));
  const room = width - EDGE * 2;
  const gap = Math.min(GAP, room / Math.max(1, stops.length));
  const places = stops.map(({ hour }) => EDGE + (Math.min(axis, hour ?? axis) / axis) * room);
  for (let i = 1; i < places.length; i++)
    places[i] = Math.max(places[i] ?? 0, (places[i - 1] ?? 0) + gap);
  let limit = width - EDGE;
  for (let i = places.length - 1; i >= 0; i--) {
    places[i] = Math.min(places[i] ?? 0, limit);
    limit = (places[i] ?? 0) - gap;
  }
  return places;
}

/** Where on the road an hour is, so they reach each shop just as they can pay. */
export function placeOf(trip: Trip, width: number, at: number) {
  if (trip.view) return spotOf(trip.view, Math.min(1, at / trip.axis), width);
  const places = shopsAt(trip, width);
  let [fromHour, fromX] = [0, 6];
  const legs = trip.stops.flatMap(({ hour }, i) =>
    hour === null ? [] : [{ hour, x: places[i] ?? 0 }],
  );
  // A shop they never reach is a place to stop short of
  const end = trip.stops.findIndex(({ hour }) => hour === null);
  legs.push({ hour: trip.axis, x: end < 0 ? width - 7 : (places[end] ?? width) - 24 });
  for (const { hour, x } of legs) {
    if (at <= hour) {
      const part = hour === fromHour ? 1 : (at - fromHour) / (hour - fromHour);
      return fromX + (x - fromX) * part;
    }
    [fromHour, fromX] = [hour, x];
  }
  return fromX;
}

export const playerAt = (trip: Trip, width: number) => placeOf(trip, width, trip.hour);

function drawShop(
  rect: Rect,
  x: number,
  y: number,
  i: number,
  stop: Stop,
  sold: boolean,
  bob: number,
  priced: boolean,
  faded: boolean,
) {
  const awning = faded ? '#7f8894' : (AWNINGS[i % AWNINGS.length] ?? '');
  rect(x - 17, y - 1, 34, 2, 'rgba(0,0,0,.35)');
  rect(x - 15, y - 38, 2, 38, '#5d3a1c');
  rect(x + 13, y - 38, 2, 38, '#5d3a1c');
  if (!sold) {
    rect(x - 4, y - 33 + bob, 8, 7, '#f2b48a');
    rect(x - 5, y - 35 + bob, 10, 3, '#5d3a1c');
    rect(x - 2, y - 30 + bob, 1, 2, '#1c1d22');
    rect(x + 1, y - 30 + bob, 1, 2, '#1c1d22');
    rect(x - 6, y - 26 + bob, 12, 14, SHIRTS[i % SHIRTS.length] ?? '');
  }
  for (let part = 0; part < 6; part++) {
    const color = part % 2 ? '#f2efe6' : awning;
    rect(x - 18 + part * 6, y - 46, 6, 8, color);
    rect(x - 17 + part * 6, y - 38, 4, 2, color);
  }
  rect(x - 18, y - 47, 36, 1, 'rgba(0,0,0,.35)');
  rect(x - 17, y - 14, 34, 3, '#b07a3f');
  rect(x - 15, y - 11, 30, 11, '#8a5a2b');
  if (sold) {
    // A tick
    for (const [dx, dy] of [
      [-3, -6],
      [-2, -5],
      [-1, -4],
      [0, -5],
      [1, -6],
      [2, -7],
      [3, -8],
    ] as const)
      rect(x + dx, y - 11 + dy, 1, 2, '#a6d36b');
  } else {
    rect(x - itemWidth(stop.icon) / 2, y - 15, itemWidth(stop.icon), 1, '#1c1d22');
    drawItem(rect, stop.icon, x, y - 14);
  }
  if (priced) drawNumber(rect, stop.price, x, y - 8, '#fff1c4');
}

/** Someone walking right with a sack of money that fills as they save. */
function drawPlayer(rect: Rect, x: number, y: number, stride: number, full: number, hop: number) {
  const swing = Math.round(Math.sin(stride) * 3);
  const lift = Math.abs(Math.cos(stride)) > 0.7 ? 1 : 0;
  rect(x - 7, y - 1, 14, 2, 'rgba(0,0,0,.35)');
  rect(x - 2 + swing, y - 6 - hop, 3, 6, '#274a78');
  rect(x - 2 + swing, y - 1 - hop, 4, 1, '#1c1d22');
  rect(x - 1 - swing, y - 6 - hop, 3, 6, '#3f70a8');
  rect(x - 1 - swing, y - 1 - hop, 4, 1, '#1c1d22');
  const top = y - lift - hop;
  const size = Math.round(4 + full * 8);
  rect(x - 3 - size, top - 9 - size / 2, size, size, '#b89a68');
  rect(x - 2 - size, top - 10 - size / 2, size - 2, size + 2, '#b89a68');
  rect(x - 2 - size, top - 9 + size / 2, size - 1, 1, '#8a5a2b');
  if (full > 0.15) rect(x - 1 - size, top - 11 - size / 2, size - 3, 2, '#ffd94a');
  rect(x - 4, top - 15, 8, 9, '#ec4647');
  rect(x - 4, top - 7, 8, 1, '#5d3a1c');
  rect(x - 3, top - 22, 7, 7, '#e9b48c');
  rect(x + 2, top - 19, 1, 2, '#1c1d22');
  rect(x - 4, top - 24, 8, 3, '#476b35');
  rect(x + 2, top - 22, 4, 1, '#476b35');
  rect(x - 1, top - 13, 3, 5, '#a92c31');
}

interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  color: string;
}

/** A road through the game, with a shop wherever players can first afford the next thing. */
interface RoadOptions {
  /** How many screen pixels each drawn pixel takes up. */
  pixel?: (width: number) => number;
  /** How much ground there is. */
  floor?: number;
  sunAt?: number;
}

export function createRoad(
  canvas: HTMLCanvasElement,
  { pixel = pixelFor, floor: FLOOR = 52, sunAt = 0.7 }: RoadOptions = {},
) {
  const context = canvas.getContext('2d');
  let scenery: Scenery | null = null;
  let theme: Theme = 'light';
  let [width, height, total, stride, moving, hop] = [0, 0, 0, 0, 0, 0];
  let trip: Trip = { stops: [], axis: 1, hour: 0, money: 0, owned: 0, unlocks: [] };
  let shops: number[] = [];
  let x = 0;
  let bits: Bit[] = [];
  let still = false;
  /** How far along the road the painted hills reach. */
  let painted = 0;
  /** The thing just bought, on its way into the sack. */
  let prize: { icon: string; x: number; y: number; age: number } | null = null;

  const burst = (at: number, count: number, colors: readonly string[]) => {
    for (let i = 0; i < count; i++)
      bits.push({
        x: at,
        y: height - FLOOR - 14,
        vx: (Math.random() - 0.5) * 90,
        vy: -50 - Math.random() * 60,
        color: colors[i % colors.length] ?? '',
      });
  };

  const paint = () => {
    scenery = paintScenery(width, height - FLOOR, theme, {
      scale: 0.8,
      sunAt,
      sunHeight: 0.45,
      farRoom: Math.ceil(painted * FAR),
      nearRoom: Math.ceil(painted * NEAR),
    });
  };
  /** Paints more hills when the road gets longer. */
  const reach = () => {
    const long = trip.view ? (trip.view.zoom - 1) * width : 0;
    if (long <= painted) return false;
    painted = Math.ceil(long * 1.25);
    return true;
  };

  function step(ms: number) {
    total += ms;
    const ease = Math.min(1, ms / 90);
    const targets = shopsAt(trip, width);
    shops = targets.map((target, i) => {
      const from = shops[i] ?? target;
      return from + (target - from) * ease;
    });
    const to = playerAt(trip, width);
    // Right above the chart's own line, when there is one
    const by = (to - x) * (trip.view ? 1 : ease);
    x += by;
    moving = Math.abs(by) > 0.04 ? 160 : Math.max(0, moving - ms);
    // The legs keep up with the ground, so a slow walk looks slow
    stride = moving > 0 ? stride + Math.min(ms / 75, Math.abs(by) / 2) : 0;
    hop = Math.max(0, hop - ms);
    for (const bit of bits) {
      bit.vy += ms * 0.2;
      bit.x += (bit.vx * ms) / 1000;
      bit.y += (bit.vy * ms) / 1000;
    }
    bits = bits.filter(({ y }) => y < height);
    if (prize && (prize.age += ms) > 700) prize = null;
  }

  function draw() {
    if (!context || !scenery) return;
    const rect = rectOn(context);
    const colors = PALETTES[theme];
    const floor = height - FLOOR;
    context.drawImage(scenery.sky, 0, 0);
    for (const star of scenery.stars)
      if (Math.sin(total / 700 + star.phase) > -0.7) rect(star.x, star.y, 1, 1, '#c9d2ff');
    for (let i = 0; i < 4; i++) {
      const at = ((i * 131 + total / (260 + i * 60)) % (width + 60)) - 40;
      rect(at, 7 + ((i * 7) % 16), 26, 3, colors.cloud);
      rect(at + 6, 4 + ((i * 7) % 16), 12, 3, colors.cloud);
    }
    const along = scrolledBy(trip, width);
    const passed = still ? 0 : along;
    context.drawImage(scenery.far, -Math.round(passed * FAR), 0);
    context.drawImage(scenery.near, -Math.round(passed * NEAR), 0);
    rect(0, floor, width, FLOOR, colors.ground);
    rect(0, floor, width, 1, colors.edge);
    rect(0, floor + 7, width, 9, colors.lane);
    for (let at = 4 - Math.round(along % 14); at < width; at += 14)
      rect(at, floor + 11, 6, 1, colors.edge);

    // Prices would cover each other when there's no room between the shops
    const priced = shopsAt(trip, width).every(
      (at, i, all) => i === 0 || at - (all[i - 1] ?? 0) > 32,
    );
    trip.stops.forEach((stop, i) => {
      const bob = Math.sin(total / 500 + i * 2) > 0 ? 1 : 0;
      drawShop(
        rect,
        // Rounded together, or they'd shake as they scroll
        Math.round((shops[i] ?? 0) + along) - Math.round(along),
        floor + 5,
        lookOf(stop.id),
        stop,
        i < trip.owned,
        bob,
        priced,
        // Beside a chart it keeps its colour, to match its bar
        i < trip.owned && !trip.view,
      );
    });
    for (const { icon, hour } of trip.unlocks) {
      const at = Math.round(placeOf(trip, width, hour) + along) - Math.round(along);
      const found = trip.hour >= hour;
      // A dotted line up to the road, so it's clear where they come across it
      for (let y = floor + 17; y < height - 19; y += 3)
        rect(at, y, 1, 1, found ? '#a6d36b' : colors.edge);
      const half = Math.ceil(itemWidth(icon) / 2) + 2;
      rect(at - half - 1, height - 19, half * 2 + 2, 18, found ? '#a6d36b' : colors.edge);
      rect(at - half, height - 18, half * 2, 16, '#2b2d35');
      drawItem(rect, icon, at, height - 3);
    }
    const next = trip.stops[trip.owned];
    const full = next ? Math.min(1, trip.money / Math.max(1, next.price)) : 1;
    const jump = hop > 0 ? Math.abs(Math.sin((hop / 600) * Math.PI * 2)) * 6 : 0;
    drawPlayer(rect, Math.round(x), floor + 14, stride, full, Math.round(jump));
    if (prize) {
      const part = prize.age / 700;
      drawItem(
        rect,
        prize.icon,
        prize.x + (x - prize.x) * part,
        prize.y + (floor - 4 - prize.y) * part - Math.sin(part * Math.PI) * 26,
      );
    }
    for (const bit of bits) rect(bit.x, bit.y, 2, 2, bit.color);
  }

  return {
    step,
    draw,
    show(next: Trip, calm: boolean) {
      const bought = next.owned === trip.owned + 1 && next.hour > trip.hour;
      const found = next.unlocks.find(
        ({ hour }) =>
          trip.hour < hour && hour <= next.hour && next.hour - trip.hour < next.axis / 20,
      );
      const icon = next.stops[trip.owned]?.icon;
      const resized = trip.view?.zoom !== next.view?.zoom;
      const by = resized ? 0 : scrolledBy(next, width) - scrolledBy(trip, width);
      // Everything on the road moves with the timeline
      shops = shops.map((from) => from - by);
      bits = bits.map((bit) => ({ ...bit, x: bit.x - by }));
      if (prize) prize = { ...prize, x: prize.x - by };
      x -= by;
      const at = shops[trip.owned];
      const old = new Map(trip.stops.map(({ id }, i) => [id, shops[i]]));
      trip = next;
      still = calm;
      if (scenery && reach()) paint();
      const targets = shopsAt(trip, width);
      shops = trip.stops.map(({ id }, i) => old.get(id) ?? targets[i] ?? 0);
      if (resized) shops = targets;
      if (resized || (trip.view && trip.hour === 0)) {
        x = playerAt(trip, width);
        bits = [];
        prize = null;
      }
      if (calm) {
        shops = shopsAt(trip, width);
        x = playerAt(trip, width);
        draw();
      } else if (bought && icon !== undefined && at !== undefined) {
        prize = { icon, x: at, y: height - FLOOR - 10, age: 0 };
        hop = 600;
        const all = next.owned === next.stops.length;
        burst(at, all ? 60 : 12, all ? [...AWNINGS, '#ffd94a', '#f2efe6'] : ['#ffd94a', '#ffc02e']);
      } else if (found) {
        prize = { icon: found.icon, x: placeOf(trip, width, found.hour), y: height - 4, age: 0 };
        hop = 600;
      }
    },
    resize(next: Theme) {
      theme = next;
      const size = pixel(canvas.clientWidth);
      width = canvas.width = Math.max(1, Math.round(canvas.clientWidth / size));
      height = canvas.height = Math.max(1, Math.round(canvas.clientHeight / size));
      painted = 0;
      reach();
      paint();
      shops = shopsAt(trip, width);
      x = playerAt(trip, width);
      draw();
    },
  };
}
