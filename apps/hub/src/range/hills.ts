import { rectOn } from './draw.ts';
import { PALETTES, paintScenery, type Theme } from './scenery.ts';
import { drawShooter, drawTarget } from './sprites.ts';

const GROUND = 34;

/** A still strip of the same landscape, after the shooting is over. */
export function drawHills(canvas: HTMLCanvasElement, theme: Theme, colors: readonly string[]) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const pixel = canvas.clientWidth < 700 ? 3 : 4;
  const width = Math.max(1, Math.ceil(canvas.clientWidth / pixel));
  const height = Math.max(GROUND + 1, Math.ceil(canvas.clientHeight / pixel));
  canvas.width = width;
  canvas.height = height;

  const horizon = height - GROUND;
  const { far, near } = paintScenery(width, horizon, theme);
  const rect = rectOn(context);
  context.drawImage(far, -5, 0);
  context.drawImage(near, -5, 0);
  rect(0, horizon, width, GROUND, PALETTES[theme].ground);
  rect(0, horizon, width, 1, PALETTES[theme].edge);

  const guns = ['compact-smg', 'carbine', 'marksman'];
  guns.forEach((gun, i) => {
    const color = colors[i] ?? '#ffffff';
    drawShooter(rect, width * 0.1 + i * 26, height - 6, gun, color, 0);
    if (width > 200) drawTarget(rect, width * 0.95 - i * 24, height - 6, 0.12, false, color);
  });
}
