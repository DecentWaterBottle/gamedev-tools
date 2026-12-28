import { createShip, type Cargo } from '@gamedev-tools/pixel';
import { useEffect, useRef } from 'react';
import { IMPORTANCE, type Plan } from './plan.ts';

const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const theme = () => (root.dataset.theme === 'dark' ? 'dark' : 'light');

const cargoOf = ({ features, kept }: Plan) =>
  features.map(({ id, hours, importance }, i) => ({ id, hours, importance, kept: i < kept }));

/** Canvas can't use CSS variables, so this looks up what the colour is right now. */
function withColors(cargo: ReturnType<typeof cargoOf>): Cargo[] {
  const styles = getComputedStyle(root);
  return cargo.map(({ importance, ...crate }) => {
    const color = IMPORTANCE.find(({ id }) => id === importance)?.color ?? '';
    return { ...crate, color: styles.getPropertyValue(color.slice(4, -1)) };
  });
}

/** The features as crates on a ship. Purely for show, so it's hidden from screen readers. */
export function Ship({ plan }: { plan: Plan }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const player = useRef<{ load: (cargo: ReturnType<typeof cargoOf>) => void }>(null);

  useEffect(() => {
    if (!canvas.current) return;
    const ship = createShip(canvas.current);
    let cargo: ReturnType<typeof cargoOf> = [];
    let [frameId, last, visible, settled] = [0, 0, false, false];

    const frame = (now: number) => {
      ship.step(Math.min(50, now - last));
      last = now;
      ship.draw();
      frameId = requestAnimationFrame(frame);
    };
    const run = () => {
      cancelAnimationFrame(frameId);
      if (!visible || calm.matches) return;
      last = performance.now();
      frameId = requestAnimationFrame(frame);
    };
    const fit = () => {
      ship.resize(theme());
      ship.load(withColors(cargo));
      if (!settled || calm.matches) ship.settle();
      settled = true;
    };
    const resize = new ResizeObserver(fit);
    resize.observe(canvas.current);
    const themeChange = new MutationObserver(fit);
    themeChange.observe(root, { attributeFilter: ['data-theme'] });
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry?.isIntersecting ?? true;
      run();
    });
    seen.observe(canvas.current);
    player.current = {
      load(next) {
        cargo = next;
        ship.load(withColors(cargo));
        if (calm.matches) ship.settle();
      },
    };
    return () => {
      cancelAnimationFrame(frameId);
      resize.disconnect();
      themeChange.disconnect();
      seen.disconnect();
    };
  }, []);

  useEffect(() => {
    player.current?.load(cargoOf(plan));
  }, [plan]);

  return <canvas ref={canvas} className="ship" aria-hidden="true" />;
}
