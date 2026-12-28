import { drawNumber, rectOn } from './draw.ts';
import { CASELESS, FLASHLESS, MUZZLE, type GunId } from './guns.ts';
import { PALETTES, paintScenery, SLIDE, type Scenery, type Theme } from './scenery.ts';
import { drawFlash, drawHealth, drawSandbags, drawShooter, drawTarget } from './sprites.ts';

const FLIGHT_MS = 130;
const AIM_MS = 650;
/** With longer than this until the next shot, time runs at full speed. */
const LONG_GAP_MS = 150;
/** Time a shooter needs to recover before the next shot. */
const RECOIL_MS = 160;

export interface Attack {
  /** When each shot is fired, in ms. */
  shotTimes: readonly number[];
  /** Shown when a shot hits. */
  damage: number;
  /** Health lost for each time in `shotTimes`. */
  perHit: number;
  /** Whether the last shot takes the target down. */
  kills: boolean;
}

export interface Fight {
  metres: number;
  /** The range at the right-hand side. */
  maxMetres: number;
  /** Ranges to put a signpost at. */
  posts: readonly number[];
  health: number;
  /** When to stop if some targets are still standing, in ms. */
  endMs: number;
  lanes: readonly { gun: GunId; pellets: number; attack: Attack }[];
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  color: string;
}

interface Lane {
  gun: GunId;
  pellets: number;
  attack: Attack;
  fired: number;
  hits: number;
  sinceShot: number;
  /** 1, or less for a gun that fires again before the usual recoil would be over. */
  pace: number;
  sinceHit: number;
  /** ms since the target went down, or null while it stands. */
  down: number | null;
  tracers: number[];
}

interface Options {
  canvas: HTMLCanvasElement;
  /** Colours that canvas understands, one for each lane. */
  colors: () => readonly string[];
  /** Gives the next fight. */
  onStart: () => Fight;
  /** How many times slower than real time to run. It can change during a fight. */
  slowdown?: () => number;
  /** Called with the lane when a target goes down. */
  onKill?: (lane: number) => void;
  /** Called once, a little after the fight is over. */
  onEnd?: () => void;
  /** How long after the last kill `onEnd` is called. */
  restMs?: number;
  /** Screen pixels for each pixel of the picture. Depends on the width unless set. */
  pixel?: number;
  /** Height of the ground, in pixels of the picture. */
  ground?: (height: number) => number;
  /** Space to leave on the left, in pixels of the picture. */
  margin?: (width: number) => number;
}

const NO_FIGHT: Fight = {
  metres: 0,
  maxMetres: 1,
  posts: [],
  health: 1,
  endMs: 0,
  lanes: [],
};

const usualGround = (height: number) => Math.min(height * 0.49, 126);
const usualMargin = (width: number) => (width < 240 ? 11 : Math.round(width * 0.07));

export type Scene = ReturnType<typeof createScene>;

export function createScene(options: Options) {
  const { canvas, colors, onStart, onKill, onEnd, restMs = 1900 } = options;
  const { slowdown = () => 6, ground = usualGround, margin = usualMargin } = options;
  const context = canvas.getContext('2d');
  let theme: Theme = 'light';
  let width = 0;
  let height = 0;
  let horizon = 0;
  let scenery: Scenery | null = null;
  let lanes: Lane[] = [];
  let sparks: Spark[] = [];
  let numbers: { x: number; y: number; value: number; age: number }[] = [];
  let fight = NO_FIGHT;
  // Where the targets are, from 0 to 1
  let place = 0.5;
  let ended = false;
  let clock = 0;
  let aiming = 0;
  let resting = 0;
  let total = 0;
  let lean = 0;
  let wantedLean = 0;

  const left = () => margin(width);
  const right = () => width - (width < 240 ? 13 : Math.round(width * 0.05));
  const xAt = (share: number) => {
    const start = left() + 34;
    return start + (right() - start) * share;
  };
  const yOf = (index: number) =>
    Math.round(horizon + ((height - horizon) * (index + 0.86)) / Math.max(1, lanes.length));

  /** Starts the next fight. The targets slide to their new range unless `jump` is set. */
  function start(jump = false) {
    fight = onStart();
    if (jump) place = fight.metres / fight.maxMetres;
    lanes = fight.lanes.map((lane) => ({
      ...lane,
      fired: 0,
      hits: 0,
      sinceShot: Infinity,
      pace: 1,
      sinceHit: Infinity,
      down: null,
      tracers: [],
    }));
    clock = 0;
    aiming = AIM_MS;
    resting = 0;
    ended = false;
  }

  function burst(x: number, y: number, count: number, color: string, speed: number) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const push = speed * (0.4 + Math.random() * 0.6);
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * push - speed * 0.3,
        vy: Math.sin(angle) * push - speed * 0.5,
        age: 0,
        life: 350 + Math.random() * 350,
        color,
      });
    }
  }

  function step(ms: number) {
    total += ms;
    lean += (wantedLean - lean) * Math.min(1, ms / 250);
    place += (fight.metres / fight.maxMetres - place) * Math.min(1, ms / 120);
    for (const spark of sparks) {
      spark.age += ms;
      spark.x += (spark.vx * ms) / 1000;
      spark.y += (spark.vy * ms) / 1000;
      spark.vy += (160 * ms) / 1000;
    }
    sparks = sparks.filter((spark) => spark.age < spark.life);
    for (const number of numbers) number.age += ms;
    numbers = numbers.filter((number) => number.age < 700);

    if (aiming > 0) {
      aiming -= ms;
      return;
    }
    const nextShot = Math.min(
      ...lanes.map(({ attack, fired }) => attack.shotTimes[fired] ?? Infinity),
    );
    const waiting = nextShot < Infinity && nextShot - clock > LONG_GAP_MS;
    const settled = lanes.every(({ sinceShot }) => sinceShot > RECOIL_MS);
    clock += waiting && settled ? ms : ms / slowdown();
    lanes.forEach((lane, index) => {
      const y = yOf(index) - 14;
      lane.sinceShot += ms;
      lane.sinceHit += ms;
      if (lane.down !== null) lane.down += ms;

      const { shotTimes, damage, kills } = lane.attack;
      const before = lane.fired;
      while (clock >= (shotTimes[lane.fired] ?? Infinity)) {
        lane.fired++;
        lane.sinceShot = 0;
        lane.tracers.push(0);
      }
      if (lane.fired > before) {
        const gap = (shotTimes[lane.fired] ?? Infinity) - (shotTimes[lane.fired - 1] ?? 0);
        lane.pace = Math.min(1, (gap * slowdown()) / RECOIL_MS);
        if (!CASELESS.has(lane.gun))
          sparks.push({
            x: left() + 6,
            y: y - 1,
            vx: -25 - Math.random() * 15,
            vy: -55 - Math.random() * 20,
            age: 0,
            life: 600,
            color: '#ffcf4a',
          });
      }

      lane.tracers = lane.tracers.map((age) => age + ms);
      while ((lane.tracers[0] ?? 0) >= FLIGHT_MS) {
        lane.tracers.shift();
        lane.hits++;
        lane.sinceHit = 0;
        const x = xAt(place);
        burst(x - 5, y, 5, '#ffe08a', 50);
        numbers.push({ x, y: y + 2, value: damage, age: 0 });
        if (kills && lane.hits === shotTimes.length) {
          lane.down = 0;
          burst(x, y, 16, colors()[index] ?? '#fff', 80);
          onKill?.(index);
        }
      }
    });

    if (lanes.every(({ attack, down }) => (attack.kills ? down !== null : clock >= fight.endMs))) {
      resting += ms;
      if (resting > restMs && !ended) {
        ended = true;
        onEnd?.();
      }
    }
  }

  function draw() {
    if (!context || !scenery) return;
    const rect = rectOn(context);
    const palette = PALETTES[theme];
    context.drawImage(scenery.sky, 0, 0);

    for (const { x, y, phase } of scenery.stars) {
      if (Math.sin(total / 700 + phase) > -0.5) rect(x, y, 1, 1, '#c9d2ff');
    }
    for (let i = 0; i < 4; i++) {
      const size = 26 + ((i * 13) % 17);
      const span = width + 100;
      const x = ((i * 127 + (total / 1000) * (2 + (i % 3))) % span) - 60;
      const y = Math.round(horizon * (0.2 + ((i * 31) % 45) / 100));
      rect(x, y, size, 3, palette.cloud);
      rect(x + 5, y - 3, size * 0.55, 3, palette.cloud);
      rect(x - 4, y + 3, size * 0.8, 2, palette.cloud);
    }

    context.drawImage(scenery.far, Math.round(-SLIDE - lean * SLIDE * 0.4), 0);
    context.drawImage(scenery.near, Math.round(-SLIDE - lean * SLIDE), 0);

    // Ground, with a line at each post
    rect(0, horizon, width, height - horizon, palette.ground);
    rect(0, horizon, width, 1, palette.edge);
    lanes.forEach((_, index) => {
      rect(0, yOf(index) - 4, width, 8, palette.lane);
      rect(0, yOf(index) + 4, width, 1, palette.edge);
    });
    // Stones and tufts, always in the same places
    for (let i = 0; i < width / 4; i++) {
      const x = (i * 73) % width;
      const y = horizon + 4 + ((i * 41) % Math.max(1, height - horizon - 6));
      rect(x, y, 1 + (i % 3), 1, i % 4 ? palette.lane : palette.edge);
    }
    for (const post of fight.posts) {
      const x = xAt(post / fight.maxMetres);
      const sign = String(post).length * 4 + 5;
      rect(x, horizon - 7, 1, 7, palette.text);
      rect(x - sign / 2, horizon - 14, sign, 7, palette.trees);
      drawNumber(rect, post, x, horizon - 13, palette.text);
      for (let y = horizon + 3; y < height; y += 6) rect(x, y, 1, 2, palette.edge);
    }

    const shades = colors();
    lanes.forEach((lane, index) => {
      const color = shades[index] ?? '#ffffff';
      const y = yOf(index);
      const x = xAt(place);
      const muzzle = left() + MUZZLE[lane.gun];

      const standing = lane.down === null ? 1 : Math.max(0.12, 1 - Math.max(0, lane.down) / 160);
      const shaken = lane.sinceHit < 60 ? 1 : 0;
      drawTarget(rect, x + shaken, y, standing, lane.sinceHit < 60, color);
      if (lane.down === null) {
        drawHealth(
          rect,
          x,
          y - 31,
          Math.max(0, 1 - (lane.hits * lane.attack.perHit) / fight.health),
          color,
        );
      }

      const sinceShot = lane.sinceShot / lane.pace;
      const recoil = sinceShot < 70 ? 2 : sinceShot < 140 ? 1 : 0;
      drawShooter(rect, left(), y, lane.gun, color, recoil);
      drawSandbags(rect, left() + 6, y + 2);
      if (sinceShot < 90 && !FLASHLESS.has(lane.gun)) {
        drawFlash(rect, muzzle, y - 14, Math.floor(sinceShot / 30));
      }
      for (const age of lane.tracers) {
        const front = muzzle + ((x - 5 - muzzle) * age) / FLIGHT_MS;
        const length = Math.min(16, front - muzzle);
        const spread = lane.pellets > 1 ? [-1, 0, 1] : [0];
        for (const side of spread) {
          const at = y - 14 + side * (1 + (age / FLIGHT_MS) * 3);
          rect(front - length, at, length, 1, color);
          rect(front - length / 2, at, length / 2, 1, '#ffffff');
        }
      }
    });

    for (const spark of sparks) rect(spark.x, spark.y, 1, 1, spark.color);
    for (const { x, y, value, age } of numbers) {
      const rise = y - (age / 700) * 14;
      drawNumber(rect, value, x + 16, rise + 1, '#1c1d22');
      drawNumber(rect, value, x + 16, rise, '#ffffff');
    }
  }

  start(true);

  return {
    start,
    step,
    draw,
    /** Fits the picture to the space it has. */
    resize(nextTheme: Theme) {
      const box = canvas.getBoundingClientRect();
      const usual = box.width < 700 ? 2 : box.width < 1100 ? 3 : box.width < 1800 ? 4 : 5;
      const pixel = options.pixel ?? usual;
      theme = nextTheme;
      width = Math.max(1, Math.ceil(box.width / pixel));
      height = Math.max(1, Math.ceil(box.height / pixel));
      horizon = Math.round(height - ground(height));
      canvas.width = width;
      canvas.height = height;
      scenery = paintScenery(width, horizon, theme);
      draw();
    },
    /** Slides the hills, from -1 to 1. */
    look(amount: number) {
      wantedLean = amount;
    },
  };
}
