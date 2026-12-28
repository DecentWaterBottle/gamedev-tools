import type { Theme } from '@gamedev-tools/pixel';

const root = document.documentElement;
const theme = (): Theme => (root.dataset.theme === 'dark' ? 'dark' : 'light');
export const calm = matchMedia('(prefers-reduced-motion: reduce)');
export const cssColor = (name: string) => getComputedStyle(root).getPropertyValue(name);

export interface Picture {
  step: (ms: number) => void;
  draw: () => void;
  resize: (theme: Theme) => void;
}

/** Draws a picture at the right size, and moves it while it is on screen. */
export function show(canvas: HTMLCanvasElement, picture: Picture, every?: (ms: number) => void) {
  const fit = () => {
    picture.resize(theme());
  };
  new ResizeObserver(fit).observe(canvas);
  new MutationObserver(fit).observe(root, { attributeFilter: ['data-theme'] });
  let visible = false;
  let last = 0;
  const frame = (now: number) => {
    if (!visible) return;
    const ms = Math.min(50, now - last);
    last = now;
    every?.(ms);
    picture.step(ms);
    picture.draw();
    requestAnimationFrame(frame);
  };
  new IntersectionObserver((entries) => {
    const entry = entries.at(-1);
    const before = visible;
    visible = entry?.isIntersecting === true && !calm.matches;
    if (visible && !before) {
      last = performance.now();
      requestAnimationFrame(frame);
    }
  }).observe(canvas);
}
