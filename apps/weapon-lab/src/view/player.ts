import { createScene, type Fight, type Theme } from '@gamedev-tools/pixel';

export type PlayerStatus = 'ready' | 'playing' | 'paused' | 'done';

/** The size of the picture, in its own pixels. */
export const PIXEL = 2;
export const SKY = 46;
export const LANE = 34;

/** Dragging a slider makes many changes. The fight waits until they stop. */
const SETTLE_MS = 200;

interface PlayerOptions {
  canvas: HTMLCanvasElement;
  fight: Fight;
  onStatus: (status: PlayerStatus) => void;
  onKill: (lane: number) => void;
  onRestart: () => void;
}

/** Runs the firing range on a canvas. */
export function createPlayer({ canvas, fight, onStatus, onKill, onRestart }: PlayerOptions) {
  const root = document.documentElement;
  const theme = (): Theme => (root.dataset.theme === 'dark' ? 'dark' : 'light');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  let current = fight;
  let colors: readonly string[] = [];
  let slowdown = 1;
  let status: PlayerStatus = 'ready';
  let visible = true;
  let frameId = 0;
  let last = 0;
  let waiting = 0;

  const setStatus = (next: PlayerStatus) => {
    status = next;
    onStatus(next);
  };

  const scene = createScene({
    canvas,
    // Canvas can't read CSS variables, so they are looked up.
    colors: () => {
      const styles = getComputedStyle(root);
      return colors.map((color) => {
        const name = /^var\((.+)\)$/.exec(color)?.[1];
        return name === undefined ? color : styles.getPropertyValue(name);
      });
    },
    onStart: () => current,
    slowdown: () => slowdown,
    onKill,
    onEnd: () => {
      setStatus('done');
    },
    restMs: 700,
    pixel: PIXEL,
    ground: (height) => height - SKY,
    margin: (width) => (width < 250 ? 52 : 72),
  });

  function frame(now: number) {
    frameId = 0;
    if (status !== 'playing' || !visible) return;
    scene.step(Math.min(50, now - last));
    last = now;
    scene.draw();
    frameId = requestAnimationFrame(frame);
  }
  function run() {
    if (frameId !== 0) return;
    last = performance.now();
    frameId = requestAnimationFrame(frame);
  }
  function restart() {
    clearTimeout(waiting);
    onRestart();
    scene.start();
    setStatus('playing');
    run();
  }

  const resize = new ResizeObserver(() => {
    scene.resize(theme());
  });
  resize.observe(canvas);
  const themeChange = new MutationObserver(() => {
    scene.resize(theme());
  });
  themeChange.observe(root, { attributeFilter: ['data-theme'] });
  const seen = new IntersectionObserver(([entry]) => {
    visible = entry?.isIntersecting ?? true;
    if (visible) run();
  });
  seen.observe(canvas);

  return {
    /** Shows a new fight. It plays by itself if one has been played before. */
    load(next: Fight, nextColors: readonly string[]) {
      current = next;
      colors = nextColors;
      clearTimeout(waiting);
      if (status === 'playing' || (status === 'done' && !calm.matches)) {
        waiting = window.setTimeout(restart, SETTLE_MS);
      } else {
        setStatus('ready');
        scene.start(true);
        scene.draw();
      }
    },
    /** Takes effect straight away, without starting again. */
    setSlowdown(next: number) {
      slowdown = next;
    },
    restart,
    /** What the main button does. */
    toggle() {
      if (status === 'playing') {
        setStatus('paused');
      } else if (status === 'paused') {
        setStatus('playing');
        run();
      } else {
        restart();
      }
    },
    stop() {
      clearTimeout(waiting);
      cancelAnimationFrame(frameId);
      resize.disconnect();
      themeChange.disconnect();
      seen.disconnect();
    },
  };
}
