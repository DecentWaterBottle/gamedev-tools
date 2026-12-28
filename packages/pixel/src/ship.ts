import { rectOn } from './draw.ts';
import { PALETTES, paintScenery, type Scenery, type Theme } from './scenery.ts';

const SEA = {
  light: ['#2f9fc4', '#2488b0', '#1b7199'],
  dark: ['#1c3f86', '#153170', '#0f2459'],
} as const;
const FOAM = { light: '#d8f4fb', dark: '#7f9be0' } as const;
const DECK = 54;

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
}

/** A cargo ship with one crate for each feature. Cut features go overboard. */
export function createShip(canvas: HTMLCanvasElement, options: ShipOptions = {}) {
  const { sea: seaHeight = 38, sunAt = 0.2 } = options;
  const context = canvas.getContext('2d');
  let crates: Crate[] = [];
  let theme: Theme = 'light';
  let scenery: Scenery | null = null;
  let [width, height, horizon] = [0, 0, 0];
  let total = 0;
  let shipX = 0;
  let sink = 0;
  let drops: { x: number; y: number; vx: number; vy: number }[] = [];

  const waterline = () => horizon + Math.round(seaHeight * 0.37);
  const shipY = () => waterline() - 9 + sink + Math.sin(total / 600);
  const share = () => {
    const sum = (list: readonly Crate[]) => list.reduce((n, { hours }) => n + hours, 0);
    return sum(crates.filter(({ kept }) => kept)) / Math.max(1, sum(crates));
  };
  const wantedX = () => width * (0.66 - share() * 0.14);
  const wantedSink = () => share() * 6;

  /** Packs the crates onto the deck in rows, from the bottom. */
  function places() {
    let [x, row] = [0, 0];
    const spots = new Map<string, { x: number; row: number }>();
    for (const crate of crates) {
      if (!crate.kept) continue;
      if (x > 0 && x + crate.width > DECK) [x, row] = [0, row + 1];
      spots.set(crate.id, { x, row });
      x += crate.width + 1;
    }
    // Thinner crates when there are many, so the pile stays in the picture
    const size = Math.max(3, Math.min(9, Math.floor((waterline() - 18) / (row + 1))));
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
        crate.x += (shipX - 36 + spot.x - crate.x) * quick;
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
        crate.vx = -9;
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
      rect(x + 28 + age * 20, y - 26 - age * 16, 2 + age * 4, 2 + age * 3, cloud);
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
      rect(x - 40 + inset, y + row, 86 - inset * 2 - Math.floor(row / 2), 1, color);
    }

    // Water in front, with waves that move left as the ship sails right
    const top = waterline();
    rect(0, top, width, height - top, sea[1]);
    rect(0, top + (height - top) * 0.5, width, height, sea[2]);
    for (let row = 0; top + 3 + row * 6 < height; row++) {
      const span = width + 26;
      for (let i = 0; i * 26 < span; i++) {
        const at = (((i * 26 + row * 11 - (total / 1000) * (5 + row * 2)) % span) + span) % span;
        rect(at - 13, top + 3 + row * 6, 5 + ((i + row) % 3) * 2, 1, sea[0]);
      }
    }
    for (let i = -9; i < width; i += 9) {
      rect(i + 9 - ((total / 160) % 9), top, 5, 1, FOAM[theme]);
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
        else [crate.x, crate.y] = [shipX - 36 + spot.x, shipY() - (spot.row + 1) * size];
      }
      draw();
    },
    load(cargo: readonly Cargo[]) {
      const most = Math.max(1, ...cargo.map(({ hours }) => hours));
      crates = cargo.map((next) => {
        const size = { ...next, width: Math.round(8 + Math.sqrt(next.hours / most) * 13) };
        const old = crates.find(({ id }) => id === next.id);
        if (!old || (next.kept && !old.kept)) {
          return { ...size, x: shipX - 20, y: -12, vx: 0, vy: 0, state: 'loaded' };
        }
        if (old.kept && !next.kept) {
          const throwing = { vx: -40 - Math.random() * 25, vy: -90, state: 'falling' as const };
          return { ...old, ...size, ...throwing };
        }
        return { ...old, ...size };
      });
    },
    resize(next: Theme) {
      const pixel = canvas.clientWidth < 440 ? 2 : canvas.clientWidth < 900 ? 3 : 4;
      theme = next;
      width = Math.max(1, Math.ceil(canvas.clientWidth / pixel));
      height = Math.max(1, Math.ceil(canvas.clientHeight / pixel));
      horizon = height - seaHeight;
      canvas.width = width;
      canvas.height = height;
      scenery = paintScenery(width, horizon, theme, { scale: 0.5, sunAt, sunHeight: 0.5 });
      draw();
    },
  };
}
