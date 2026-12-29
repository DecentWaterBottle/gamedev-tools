import { rectOn } from './draw.ts';
import { PALETTES, paintScenery, type Scenery, type Theme } from './scenery.ts';

const SEA = {
  light: ['#2f9fc4', '#2488b0', '#1b7199'],
  dark: ['#1c3f86', '#153170', '#0f2459'],
} as const;
const FOAM = { light: '#d8f4fb', dark: '#7f9be0' } as const;
const DECK = 52;

export interface Cargo {
  id: string;
  hours: number;
  /** A colour that canvas understands. */
  color: string;
  kept: boolean;
}

interface Crate extends Cargo {
  width: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  state: 'loaded' | 'falling' | 'floating';
}

interface ShipOptions {
  /** Height of the sea, in pixels of the picture. */
  sea?: number;
  /** Where the sun is, from 0 (left) to 1. */
  sunAt?: number;
  /** Where the ship is when it is fully loaded and when it is empty, from 0 (left) to 1. */
  travel?: readonly [full: number, empty: number];
  /** Screen pixels for each pixel of the picture. */
  pixel?: (width: number) => number;
}

/** Packs crates into rows, with the widest row at the bottom so none of them hang in the air. */
export function stack(crates: readonly { id: string; width: number }[], deck = DECK) {
  const rows: { width: number; spots: { id: string; x: number }[] }[] = [];
  for (const { id, width } of crates) {
    let row = rows.at(-1);
    if (!row || row.width + 1 + width > deck) rows.push((row = { width: -1, spots: [] }));
    row.spots.push({ id, x: row.width + 1 });
    row.width += 1 + width;
  }
  rows.sort((a, b) => b.width - a.width);
  const spots = new Map(
    rows.flatMap((row, i) => row.spots.map(({ id, x }) => [id, { x, row: i }] as const)),
  );
  return { spots, rows: rows.length };
}

const usualPixel = (width: number) => (width < 440 ? 2 : width < 900 ? 3 : 4);

/** A cargo ship with one crate for each feature. Cut features go overboard. */
export function createShip(canvas: HTMLCanvasElement, options: ShipOptions = {}) {
  const { sea: seaHeight = 38, sunAt = 0.2, travel = [0.48, 0.68], pixel = usualPixel } = options;
  const context = canvas.getContext('2d');
  let crates: Crate[] = [];
  let theme: Theme = 'light';
  let scenery: Scenery | null = null;
  let [width, height, horizon] = [0, 0, 0];
  let total = 0;
  let shipX = 0;
  let sink = 0;
  let drops: { x: number; y: number; vx: number; vy: number }[] = [];

  const waterline = () => horizon + seaHeight * 0.42;
  const shipY = () => waterline() - 9 + sink + Math.sin(total / 600);
  const share = () => {
    const sum = (list: readonly Crate[]) => list.reduce((n, { hours }) => n + hours, 0);
    return sum(crates.filter(({ kept }) => kept)) / Math.max(1, sum(crates));
  };
  const wantedX = () => width * (travel[1] - share() * (travel[1] - travel[0]));
  const wantedSink = () => share() * 4;

  /** Where each crate goes on the deck, and how tall they are. */
  function places() {
    const { spots, rows } = stack(crates.filter(({ kept }) => kept));
    // Thinner crates when there are many, so the pile stays in the picture
    const size = Math.max(3, Math.min(9, Math.floor((waterline() - 18) / Math.max(1, rows))));
    return { spots, size };
  }

  function splash(x: number) {
    for (let n = 0; n < 14; n++) {
      const [vx, vy] = [(Math.random() - 0.5) * 70, -30 - Math.random() * 60];
      drops.push({ x, y: waterline(), vx, vy });
    }
  }

  function step(ms: number) {
    total += ms;
    const ease = Math.min(1, ms / 500);
    shipX += (wantedX() - shipX) * ease;
    sink += (wantedSink() - sink) * ease;
    const { spots, size } = places();
    crates.forEach((crate, i) => {
      const spot = spots.get(crate.id);
      if (spot) {
        const quick = Math.min(1, ms / 90);
        crate.x += (shipX - 34 + spot.x - crate.x) * quick;
        crate.y += (shipY() - (spot.row + 1) * size - crate.y) * quick;
        return;
      }
      if (crate.state === 'loaded') return;
      crate.x += (crate.vx * ms) / 1000;
      if (crate.state === 'floating') {
        crate.y = waterline() - 5 + Math.sin(total / 400 + i) * 1.5;
        return;
      }
      crate.y += (crate.vy * ms) / 1000;
      crate.vy += (260 * ms) / 1000;
      if (crate.vy > 0 && crate.y > waterline() - 5) {
        crate.state = 'floating';
        crate.vx = -14;
        splash(crate.x + crate.width / 2);
      }
    });
    for (const drop of drops) {
      drop.x += (drop.vx * ms) / 1000;
      drop.y += (drop.vy * ms) / 1000;
      drop.vy += (200 * ms) / 1000;
    }
    drops = drops.filter((drop) => drop.y <= waterline() + 2);
  }

  function draw() {
    if (!context || !scenery) return;
    const rect = rectOn(context);
    const sea = SEA[theme];
    const { cloud } = PALETTES[theme];
    context.drawImage(scenery.sky, 0, 0);
    for (const { x, y } of scenery.stars) rect(x, y, 1, 1, '#c9d2ff');
    for (let i = 0; i < 3; i++) {
      const x = ((i * 91 + total / 400) % (width + 50)) - 40;
      const y = horizon * (0.12 + i * 0.13);
      rect(x, y, 30, 3, cloud);
      rect(x + 6, y - 3, 15, 3, cloud);
    }
    context.drawImage(scenery.far, 0, 0);
    rect(0, horizon, width, height - horizon, sea[0]);

    const [x, y] = [shipX, shipY()];
    // Cabin, funnel and smoke
    rect(x + 20, y - 15, 15, 15, '#f2efe6');
    rect(x + 20, y - 15, 15, 2, '#1c1d22');
    rect(x + 23, y - 11, 4, 4, '#7fd4ff');
    rect(x + 29, y - 11, 4, 4, '#7fd4ff');
    rect(x + 25, y - 23, 6, 8, '#ec4647');
    rect(x + 25, y - 21, 6, 2, '#f2efe6');
    for (let i = 0; i < 4; i++) {
      const age = (total / 1600 + i / 4) % 1;
      rect(x + 26 - age * 26, y - 26 - age * 16, 2 + age * 4, 2 + age * 3, cloud);
    }
    const { size } = places();
    for (const crate of crates) {
      if (!crate.kept && crate.state === 'loaded') continue;
      const tall = crate.kept ? size : 8;
      rect(crate.x, crate.y, crate.width, tall, 'rgba(0,0,0,.45)');
      rect(crate.x, crate.y, crate.width, tall - 1, crate.color);
      if (tall < 6) continue;
      rect(crate.x + 2, crate.y + 2, crate.width - 4, 1, 'rgba(255,255,255,.5)');
      rect(crate.x + 2, crate.y + tall - 4, crate.width - 4, 1, 'rgba(0,0,0,.25)');
    }
    // Hull
    for (let row = 0; row < 15; row++) {
      const inset = Math.floor(row / 2);
      const color = row < 2 ? '#f2efe6' : row < 9 ? '#8a3f22' : '#5a2413';
      rect(x - 38 + inset, y + row, 84 - inset * 2 - Math.floor(row / 2), 1, color);
    }

    // Water in front, darker towards the bottom, with waves that pass the ship on both sides
    const top = waterline();
    rect(0, top, width, height - top, sea[1]);
    rect(0, top + (height - top) * 0.5, width, height, sea[2]);
    for (let row = 0; row * 6 < height - horizon; row++) {
      const at = horizon + 3 + row * 6;
      const speed = (total / 1000) * (2 + row);
      const span = width + 26;
      for (let i = 0; i < width / 26 + 2; i++) {
        const wave = (((i * 26 + row * 11 - speed) % span) + span) % span;
        const hidden = crates.some(
          (crate) => at > crate.y - 2 && at < crate.y + 9 && Math.abs(wave - crate.x - 8) < 18,
        );
        if (at < top - 1 && (hidden || Math.abs(wave - x) < 46)) continue;
        rect(wave, at, 5 + ((i + row) % 3) * 2, 1, sea[at < top ? 1 : 0]);
      }
    }
    for (let i = -9; i < width; i += 9) {
      rect(i + 9 - ((total / 200) % 9), top - (Math.abs(i) % 2), 5, 1, FOAM[theme]);
    }
    for (const drop of drops) rect(drop.x, drop.y, 1, 2, FOAM[theme]);
  }

  return {
    step,
    draw,
    /** Puts everything where it will end up, without animating it. */
    settle() {
      [shipX, sink] = [wantedX(), wantedSink()];
      const { spots, size } = places();
      for (const crate of crates) {
        const spot = spots.get(crate.id);
        if (!spot) crate.state = 'loaded';
        else [crate.x, crate.y] = [shipX - 34 + spot.x, shipY() - (spot.row + 1) * size];
      }
      draw();
    },
    load(cargo: readonly Cargo[]) {
      const most = Math.max(1, ...cargo.map(({ hours }) => hours));
      crates = cargo.map((next) => {
        const size = { ...next, width: Math.round(9 + (next.hours / most) * 12) };
        const old = crates.find(({ id }) => id === next.id);
        if (!old) return { ...size, x: shipX, y: -60, vx: 0, vy: 0, state: 'loaded' };
        if (next.kept && !old.kept) return { ...old, ...size, y: -20, state: 'loaded' };
        if (old.kept && !next.kept) {
          const throwing = { vx: -45 - Math.random() * 25, vy: -110, state: 'falling' as const };
          return { ...old, ...size, ...throwing };
        }
        return { ...old, ...size };
      });
    },
    resize(next: Theme) {
      const size = pixel(canvas.clientWidth);
      theme = next;
      width = Math.max(1, Math.ceil(canvas.clientWidth / size));
      height = Math.max(1, Math.ceil(canvas.clientHeight / size));
      horizon = height - seaHeight;
      canvas.width = width;
      canvas.height = height;
      scenery = paintScenery(width, horizon, theme, { scale: 0.6, sunAt, sunHeight: 0.5 });
      draw();
    },
  };
}
