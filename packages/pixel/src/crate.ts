import { containerOf } from './containers.ts';
import { drawNumber, rectOn } from './draw.ts';
import { drawItem, itemWidth } from './items.ts';
import { PALETTES, paintScenery, type Scenery, type Theme } from './scenery.ts';

export interface Drop {
  /** Name of an item drawing. */
  icon: string;
  amount: number;
  color: string;
  /** From 0, the most common, to 4. The rare ones get light and sparks. */
  rank: number;
}
interface Flying extends Drop {
  x: number;
  to: number;
  start: number;
  landed: boolean;
  high: number;
}
interface Bit {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  color: string;
}

export interface CrateOptions {
  /** Screen pixels to one drawn pixel, for a width in screen pixels. */
  pixel?: (width: number) => number;
  sunAt?: number;
}

const FLOOR = 37;
/** How far in front of the crate the loot lands. */
const FRONT = 17;
const FLIGHT = 720;
/** Room an item needs on the ground, with its amount and its light. */
const roomFor = (icon: string) => Math.max(23, itemWidth(icon) + 14);

/** A container that bursts open and throws out its loot. */
export function createCrate(
  canvas: HTMLCanvasElement,
  { pixel = (width) => (width < 340 ? 2 : 3), sunAt = 0.86 }: CrateOptions = {},
) {
  const context = canvas.getContext('2d');
  let scenery: Scenery | null = null;
  let theme: Theme = 'light';
  let [width, height, total, clock] = [0, 0, 0, 0];
  let look = containerOf(undefined);
  let phase: 'closed' | 'arriving' | 'shaking' | 'open' = 'closed';
  let loot: Flying[] = [];
  let bits: Bit[] = [];
  let queued: readonly Drop[] = [];
  const ground = () => height - FLOOR + 6;
  const middle = () => Math.round(width / 2);

  const burst = (x: number, y: number, count: number, colors: readonly string[], power: number) => {
    for (let n = 0; n < count; n++) {
      const angle = -Math.PI * (0.1 + Math.random() * 0.8);
      const speed = power * (0.4 + Math.random() * 0.8);
      bits.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 500 + Math.random() * 500,
        color: colors[n % colors.length] ?? '',
      });
    }
  };

  /** Where each item lands, side by side in front of the middle. */
  function placesFor(drops: readonly Drop[]): number[] {
    const rooms = drops.map(({ icon }) => roomFor(icon));
    const all = rooms.reduce((sum, room) => sum + room, 0);
    const squeeze = Math.min(1, (width - 6) / Math.max(1, all));
    let left = middle() - (all * squeeze) / 2;
    return rooms.map((room) => {
      left += room * squeeze;
      return Math.round(left - (room * squeeze) / 2);
    });
  }

  function spill(drops: readonly Drop[]) {
    const places = placesFor(drops);
    loot = drops.map((drop, i) => ({
      ...drop,
      x: middle(),
      to: places[i] ?? middle(),
      start: 60 + i * 110,
      landed: false,
      high: 46 + ((i * 37) % 20) + drop.rank * 5,
    }));
    [phase, clock] = ['open', 0];
    burst(middle(), ground() - look.tall, 26, ['#fff6c9', '#ffd23f', '#ff9d2e'], 95);
  }

  function step(ms: number) {
    total += ms;
    clock += ms;
    if (phase === 'arriving' && clock > 260) {
      burst(middle() - look.half, ground(), 5, ['#c9b28a'], 40);
      burst(middle() + look.half, ground(), 5, ['#c9b28a'], 40);
      [phase, clock] = ['shaking', 0];
    }
    if (phase === 'shaking' && clock > 300) spill(queued);
    for (const item of loot) {
      if (phase !== 'open' || item.landed || clock < item.start + FLIGHT) continue;
      item.landed = true;
      burst(
        item.to,
        ground() + FRONT,
        4 + item.rank * 5,
        item.rank > 1 ? [item.color, '#ffffff'] : ['#c9b28a'],
        30 + item.rank * 14,
      );
    }
    for (const bit of bits) {
      bit.x += (bit.vx * ms) / 1000;
      bit.y += (bit.vy * ms) / 1000;
      bit.vy += (210 * ms) / 1000;
      bit.life -= ms;
    }
    bits = bits.filter(({ life, y }) => life > 0 && y < height);
    for (const { landed, rank, to, color } of loot) {
      if (landed && rank >= 3 && Math.random() < ms / 130)
        bits.push({
          x: to - 6 + Math.random() * 12,
          y: ground() + FRONT - 4,
          vx: 0,
          vy: -34 - Math.random() * 20,
          life: 700,
          color,
        });
    }
  }

  function draw() {
    if (!context || !scenery) return;
    const rect = rectOn(context);
    const colors = PALETTES[theme];
    context.drawImage(scenery.sky, 0, 0);
    for (const { x, y } of scenery.stars) rect(x, y, 1, 1, '#c9d2ff');
    for (let i = 0; i < 3; i++) {
      const x = ((i * 83 + total / 420) % (width + 50)) - 40;
      const y = (height - FLOOR) * (0.14 + i * 0.12);
      rect(x, y, 26, 3, colors.cloud);
      rect(x + 6, y - 3, 12, 3, colors.cloud);
    }
    context.drawImage(scenery.far, 0, 0);
    context.drawImage(scenery.near, 0, 0);
    rect(0, height - FLOOR, width, FLOOR, colors.ground);
    rect(0, height - FLOOR, width, 1, colors.edge);
    for (let x = 3; x < width; x += 17)
      rect(x + ((x * 7) % 9), height - FLOOR + 5 + ((x * 5) % 27), 5, 1, colors.lane);

    // Light behind the best finds
    for (const { landed, rank, to, color, start } of loot) {
      if (!landed || rank < 2) continue;
      const age = Math.min(1, (clock - start - FLIGHT) / 260);
      const top = (rank === 2 ? 34 : height) * age;
      for (const [half, alpha] of [
        [7, 0.16],
        [4, 0.24],
        [2, 0.42],
      ] as const) {
        context.globalAlpha = alpha * (0.85 + Math.sin(total / 220) * 0.15);
        rect(to - half, ground() + FRONT - top, half * 2, top, color);
      }
      context.globalAlpha = 1;
    }

    const { half, tall } = look;
    const above = phase === 'arriving' ? (1 - Math.min(1, clock / 260)) * height : 0;
    const shake = phase === 'shaking' ? Math.round(Math.sin(clock / 16) * (1 + clock / 130)) : 0;
    const x = middle() + shake;
    const y = Math.round(ground() - above);
    rect(x - half - 1, ground() - 1, half * 2 + 2, 2, 'rgba(0,0,0,.35)');
    if (phase === 'open') {
      // The lid ends up on the ground behind
      const fly = Math.min(1, clock / 620);
      const up = Math.sin(fly * Math.PI) * 32;
      look.lid(rect, Math.round(x - fly * (half * 2 + 3)), Math.round(y - (1 - fly) * tall - up));
      const glow = Math.max(0, 1 - clock / 1500) * 0.75 + 0.2;
      for (let row = 0; row < 26; row++) {
        context.globalAlpha = glow * (1 - row / 26) * 0.8;
        rect(x - half - row / 2, y - tall - row, half * 2 + row, 1, '#ffe27a');
      }
      context.globalAlpha = 1;
      rect(x - half, y - tall - 2, half * 2, 3, '#1c1d22');
      rect(x - half + 2, y - tall - 1, half * 2 - 4, 1, '#fff6c9');
      look.body(rect, x, y);
    } else {
      look.body(rect, x, y);
      look.lid(rect, x, y - tall - Math.abs(shake));
    }

    for (const item of loot) {
      const time = (clock - item.start) / FLIGHT;
      if (time < 0) continue;
      const t = Math.min(1, time);
      item.x = middle() + (item.to - middle()) * t;
      const bounce = time > 1 && time < 1.35 ? Math.sin(((time - 1) / 0.35) * Math.PI) * 4 : 0;
      const base =
        ground() - look.tall + (look.tall + FRONT) * t - Math.sin(t * Math.PI) * item.high - bounce;
      if (t === 1) {
        rect(item.x - 8, base, 16, 2, 'rgba(0,0,0,.4)');
        rect(item.x - 6, base + 1, 12, 1, item.color);
      }
      drawItem(rect, item.icon, item.x, base);
      if (time > 1.1 && item.amount > 1)
        drawNumber(rect, item.amount, item.x, base + 5, colors.text);
    }
    for (const { x: bx, y: by, color, life } of bits)
      rect(bx, by, life > 450 ? 2 : 1, life > 450 ? 2 : 1, color);
  }

  return {
    step,
    draw,
    /** Opens it. If it's open already, a new one lands first. `calm` skips the animation. */
    open(drops: readonly Drop[], calm: boolean) {
      queued = drops;
      const again = phase === 'open';
      loot = [];
      if (calm) {
        spill(drops);
        bits = [];
        clock = 9999;
        for (const item of loot) item.landed = true;
        draw();
      } else [phase, clock] = [again ? 'arriving' : 'shaking', 0];
    },
    /** Puts a closed container there. */
    reset(container?: string) {
      look = containerOf(container);
      [phase, clock, loot, bits] = ['closed', 0, [], []];
      draw();
    },
    resize(next: Theme) {
      theme = next;
      const size = pixel(canvas.clientWidth);
      width = Math.max(1, Math.ceil(canvas.clientWidth / size));
      height = Math.max(1, Math.ceil(canvas.clientHeight / size));
      canvas.width = width;
      canvas.height = height;
      placesFor(loot).forEach((place, i) => {
        const item = loot[i];
        if (item) item.to = place;
      });
      scenery = paintScenery(width, height - FLOOR, theme, { scale: 0.7, sunAt, sunHeight: 0.4 });
      draw();
    },
  };
}
