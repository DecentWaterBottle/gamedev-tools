import { paintScenery, SLIDE, type Theme } from './scenery.ts';

const PIXEL = 3;

/** The landscape behind the bar at the top of a tool. */
export function drawBanner(canvas: HTMLCanvasElement, theme: Theme) {
  const context = canvas.getContext('2d');
  if (!context) return;
  const width = Math.max(1, Math.ceil(canvas.clientWidth / PIXEL));
  const height = Math.max(1, Math.ceil(canvas.clientHeight / PIXEL));
  canvas.width = width;
  canvas.height = height;
  const { sky, far, near, stars } = paintScenery(width, height, theme, {
    scale: Math.min(1, height / 80),
    sunAt: 0.5,
    sunHeight: 0.36,
  });
  context.drawImage(sky, 0, 0);
  context.fillStyle = '#c9d2ff';
  for (const { x, y } of stars) context.fillRect(x, y, 1, 1);
  context.drawImage(far, -SLIDE, 0);
  context.drawImage(near, -SLIDE, 0);
}
