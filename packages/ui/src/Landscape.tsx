import { drawBanner } from '@gamedev-tools/pixel';
import { useEffect, useRef } from 'react';
import type { Theme } from './theme.ts';

/** The pixel hills behind the `AppBar`. */
export function Landscape({ theme }: { theme: Theme }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const { current } = canvas;
    if (!current) return;
    const observer = new ResizeObserver(() => {
      drawBanner(current, theme);
    });
    observer.observe(current);
    return () => {
      observer.disconnect();
    };
  }, [theme]);
  return <canvas ref={canvas} className="ui-landscape" aria-hidden="true" />;
}
