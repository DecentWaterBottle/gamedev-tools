import { attack, FIGHTERS, HEALTH, type Attack, type Fighter } from '../duel.ts';
import { drawNumber, rectOn } from './draw.ts';
import { PALETTES, paintScenery, SLIDE, type Scenery, type Theme } from './scenery.ts';
import { drawFlash, drawHealth, drawSandbags, drawShooter, drawTarget, MUZZLE } from './sprites.ts';

/** The fight runs this many times slower than real time, or it would be over in a blink. */
export const SLOWDOWN = 6;
const FLIGHT_MS = 130;
const REST_MS = 1900;
const AIM_MS = 650;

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
  fighter: Fighter;
  attack: Attack;
  fired: number;
  hits: number;
  sinceShot: number;
  sinceHit: number;
  /** ms since the target went down, or null while it stands. */
  down: number | null;
  tracers: number[];
}

interface Options {
  canvas: HTMLCanvasElement;
  /** Series colours, one for each fighter. */
  colors: () => readonly string[];
  /** Called when a target goes down. */
  onKill: (fighter: Fighter) => void;
  /** Called at the start of each fight, and gives its range. */
  onStart: () => number;
}

export function createScene({ canvas, colors, onKill, onStart }: Options) {
  const context = canvas.getContext('2d');
  let theme: Theme = 'light';
  let width = 0;
  let height = 0;
  let horizon = 0;
  let scenery: Scenery | null = null;
  let lanes: Lane[] = [];
  let sparks: Spark[] = [];
  let numbers: { x: number; y: number; value: number; age: number }[] = [];
  let metres = 50;
  let targetMetres = 50;
  let clock = 0;
  let aiming = 0;
  let resting = 0;
  let total = 0;
  let lean = 0;
  let wantedLean = 0;

  const left = () => (width < 240 ? 11 : Math.round(width * 0.07));
  const right = () => width - (width < 240 ? 13 : Math.round(width * 0.05));
  const xAt = (at: number) => {
    const start = left() + 34;
    return start + ((right() - start) * at) / 100;
  };
  const yOf = (index: number) =>
    Math.round(horizon + ((height - horizon) * (index + 0.86)) / FIGHTERS.length);

  function start() {
    targetMetres = onStart();
    lanes = FIGHTERS.map((fighter) => ({
      fighter,
      attack: attack(fighter, targetMetres),
      fired: 0,
      hits: 0,
      sinceShot: Infinity,
      sinceHit: Infinity,
      down: null,
      tracers: [],
    }));
    clock = 0;
    aiming = AIM_MS;
    resting = 0;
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
    metres += (targetMetres - metres) * Math.min(1, ms / 120);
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
    clock += ms / SLOWDOWN;
    lanes.forEach((lane, index) => {
      const y = yOf(index) - 14;
      lane.sinceShot += ms;
      lane.sinceHit += ms;
      if (lane.down !== null) lane.down += ms;

      const next = lane.attack.shotTimes[lane.fired];
      if (next !== undefined && clock >= next) {
        lane.fired++;
        lane.sinceShot = 0;
        lane.tracers.push(0);
        // A spent case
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
        const x = xAt(metres);
        burst(x - 5, y, 5, '#ffe08a', 50);
        numbers.push({ x, y: y + 2, value: lane.attack.damage, age: 0 });
        if (lane.hits === lane.attack.shotTimes.length) {
          lane.down = 0;
          burst(x, y, 16, colors()[index] ?? '#fff', 80);
          onKill(lane.fighter);
        }
      }
    });

    if (lanes.every((lane) => lane.down !== null)) {
      resting += ms;
      if (resting > REST_MS) start();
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

    // Ground, with a line for every 25 metres
    rect(0, horizon, width, height - horizon, palette.ground);
    rect(0, horizon, width, 1, palette.edge);
    FIGHTERS.forEach((_, index) => {
      rect(0, yOf(index) - 4, width, 8, palette.lane);
      rect(0, yOf(index) + 4, width, 1, palette.edge);
    });
    // Stones and tufts, always in the same places
    for (let i = 0; i < width / 4; i++) {
      const x = (i * 73) % width;
      const y = horizon + 4 + ((i * 41) % Math.max(1, height - horizon - 6));
      rect(x, y, 1 + (i % 3), 1, i % 4 ? palette.lane : palette.edge);
    }
    for (const post of [25, 50, 75, 100]) {
      const x = xAt(post);
      rect(x, horizon - 7, 1, 7, palette.text);
      rect(x - 6, horizon - 14, 13, 7, palette.trees);
      drawNumber(rect, post, x, horizon - 13, palette.text);
      for (let y = horizon + 3; y < height; y += 6) rect(x, y, 1, 2, palette.edge);
    }

    const shades = colors();
    lanes.forEach((lane, index) => {
      const color = shades[index] ?? '#ffffff';
      const y = yOf(index);
      const x = xAt(metres);
      const { id } = lane.fighter;
      const muzzle = left() + (MUZZLE[id] ?? 18);

      const standing = lane.down === null ? 1 : Math.max(0.12, 1 - Math.max(0, lane.down) / 160);
      const shaken = lane.sinceHit < 60 ? 1 : 0;
      drawTarget(rect, x + shaken, y, standing, lane.sinceHit < 60, color);
      if (lane.down === null) {
        drawHealth(
          rect,
          x,
          y - 31,
          Math.max(0, 1 - (lane.hits * lane.attack.damage) / HEALTH),
          color,
        );
      }

      const recoil = lane.sinceShot < 70 ? 2 : lane.sinceShot < 140 ? 1 : 0;
      drawShooter(rect, left(), y, id, color, recoil);
      drawSandbags(rect, left() + 6, y + 2);
      if (lane.sinceShot < 90) {
        drawFlash(rect, muzzle, y - 14, Math.floor(lane.sinceShot / 30));
      }
      for (const age of lane.tracers) {
        const front = muzzle + ((x - 5 - muzzle) * age) / FLIGHT_MS;
        const length = Math.min(16, front - muzzle);
        rect(front - length, y - 14, length, 1, color);
        rect(front - length / 2, y - 14, length / 2, 1, '#ffffff');
      }
    });

    for (const spark of sparks) rect(spark.x, spark.y, 1, 1, spark.color);
    for (const { x, y, value, age } of numbers) {
      const rise = y - (age / 700) * 14;
      drawNumber(rect, value, x + 16, rise + 1, '#1c1d22');
      drawNumber(rect, value, x + 16, rise, '#ffffff');
    }
  }

  return {
    start,
    step,
    draw,
    /** Fits the picture to the space it has. */
    resize(nextTheme: Theme) {
      const box = canvas.getBoundingClientRect();
      const pixel = box.width < 700 ? 2 : box.width < 1100 ? 3 : box.width < 1800 ? 4 : 5;
      theme = nextTheme;
      width = Math.max(1, Math.ceil(box.width / pixel));
      height = Math.max(1, Math.ceil(box.height / pixel));
      horizon = Math.round(height - Math.min(height * 0.49, 126));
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
