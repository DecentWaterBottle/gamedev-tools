import { rectOn, type Rect } from './draw.ts';

export type Theme = 'light' | 'dark';

export const PALETTES = {
  light: {
    sky: ['#ffbf2e', '#ffc93f', '#ffd35a', '#ffde7d', '#ffe9a6'],
    sun: '#fff8dc',
    cloud: '#fff1c4',
    far: '#f59a3e',
    near: '#d9622b',
    trees: '#a63f1f',
    ground: '#4a2519',
    lane: '#5a2f1f',
    edge: '#74412a',
    text: '#e8c9a8',
  },
  dark: {
    sky: ['#0b1030', '#10173f', '#182152', '#232d68', '#313c80'],
    sun: '#eef1ff',
    cloud: '#28336e',
    far: '#1d2660',
    near: '#141b49',
    trees: '#0d1236',
    ground: '#0a0d26',
    lane: '#11163a',
    edge: '#222a5e',
    text: '#9aa5da',
  },
} as const;

/** How far the nearest hills can slide, in pixels. */
export const SLIDE = 12;

const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function layer(width: number, height: number, paint: (rect: Rect) => void): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (context) paint(rectOn(context));
  return canvas;
}

export interface Scenery {
  sky: HTMLCanvasElement;
  far: HTMLCanvasElement;
  near: HTMLCanvasElement;
  stars: { x: number; y: number; phase: number }[];
}

interface SceneryOptions {
  /** Size of the hills and the sun. */
  scale?: number;
  /** Where the sun is, from 0 (left or top) to 1. */
  sunAt?: number;
  sunHeight?: number;
  /** Extra hills to the right, in pixels, for scenes that scroll along. */
  farRoom?: number;
  nearRoom?: number;
}

/** A number from 0 to 1 that looks random but is always the same for the same `i`. */
const scatter = (i: number) => Math.abs(Math.sin(i * 12.9898) * 43758.5453) % 1;

/** Paints everything that doesn't change from frame to frame. */
export function paintScenery(
  width: number,
  horizon: number,
  theme: Theme,
  { scale = 1, sunAt = 0.82, sunHeight = 0.62, farRoom = 0, nearRoom = 0 }: SceneryOptions = {},
): Scenery {
  const colors = PALETTES[theme];
  const wide = width + SLIDE * 2;

  const sky = layer(width, horizon, (rect) => {
    const bands = colors.sky.length - 1;
    for (let y = 0; y < horizon; y++) {
      const position = (y / horizon) * bands;
      const band = Math.floor(position);
      rect(0, y, width, 1, colors.sky[band] ?? colors.sky[0]);
      // Blends into the next band with a dot pattern, like old hardware did.
      const next = colors.sky[band + 1];
      if (!next) continue;
      for (let x = 0; x < width; x++) {
        const threshold = ((BAYER[y % 4]?.[x % 4] ?? 0) + 0.5) / 16;
        if (position - band > threshold) rect(x, y, 1, 1, next);
      }
    }
    // Sun or moon
    const narrow = width < 240;
    const r = Math.round((narrow ? 14 : 17) * scale);
    const cx = Math.round(width * sunAt);
    const cy = Math.round(horizon * (narrow ? 0.76 : sunHeight));
    for (let y = -r; y <= r; y++) {
      const half = Math.round(Math.sqrt(r * r - y * y));
      rect(cx - half, cy + y, half * 2, 1, colors.sun);
    }
    if (theme === 'dark' && r > 12) {
      rect(cx - 8, cy - 7, 6, 5, '#d3daf7');
      rect(cx + 3, cy + 1, 7, 6, '#d3daf7');
      rect(cx - 5, cy + 7, 4, 3, '#d3daf7');
    }
  });

  const farWide = wide + farRoom;
  const far = layer(farWide, horizon, (rect) => {
    for (let x = 0; x < farWide; x++) {
      const waves = Math.sin(x / 31) * 9 + Math.sin(x / 13 + 2) * 4 + Math.sin(x / 71) * 8;
      const height = (24 + waves) * scale;
      rect(x, horizon - height, 1, height, colors.far);
    }
  });

  const nearWide = wide + nearRoom;
  const near = layer(nearWide, horizon, (rect) => {
    const heightAt = (x: number) => (10 + Math.sin(x / 23 + 1) * 5 + Math.sin(x / 47) * 5) * scale;
    for (let x = 0; x < nearWide; x++) rect(x, horizon - heightAt(x), 1, heightAt(x), colors.near);
    for (let x = 4; x < nearWide; x += 5 + ((x * 7) % 11)) {
      const size = 7 + ((x * 5) % 7);
      const base = horizon - heightAt(x) + 2;
      for (let row = 0; row < size; row++) {
        const half = Math.floor(((row % 4) + row / 2) / 2);
        rect(x - half, base - size + row, half * 2 + 1, 1, colors.trees);
      }
      rect(x, base, 1, 2, colors.trees);
    }
  });

  const stars =
    theme === 'dark'
      ? Array.from({ length: Math.round(width / 5) }, (_, i) => ({
          x: Math.floor(scatter(i) * width),
          y: Math.floor(scatter(i + 500) * horizon * 0.75),
          phase: i * 1.7,
        }))
      : [];

  return { sky, far, near, stars };
}
