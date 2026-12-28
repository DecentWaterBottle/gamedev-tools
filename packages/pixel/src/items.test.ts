import { describe, expect, it } from 'vitest';
import { CONTAINERS, drawContainer } from './containers.ts';
import { drawItem, isItemIcon, ITEM_ICONS, itemWidth } from './items.ts';

type Pixel = readonly [x: number, y: number, w: number, h: number, color: string];

function drawn(draw: (rect: (...pixel: Pixel) => void) => void) {
  const pixels: Pixel[] = [];
  draw((...pixel) => {
    pixels.push(pixel);
  });
  return {
    left: Math.min(...pixels.map(([x]) => x)),
    right: Math.max(...pixels.map(([x, , w]) => x + w)),
    top: Math.min(...pixels.map(([, y]) => y)),
    bottom: Math.max(...pixels.map(([, y, , h]) => y + h)),
    colors: pixels.map(([, , , , color]) => color),
  };
}

const icons = ITEM_ICONS.flatMap((group) => group.icons);

describe('item drawings', () => {
  it('have their own IDs and names', () => {
    expect(new Set(icons.map(({ id }) => id)).size).toBe(icons.length);
    expect(new Set(icons.map(({ label }) => label)).size).toBe(icons.length);
  });

  it.each(icons.map(({ id }) => id))('%s fits its frame and stands on the ground', (id) => {
    const { left, right, top, bottom } = drawn((rect) => {
      drawItem(rect, id, 14, 13);
    });
    expect(isItemIcon(id)).toBe(true);
    expect(left).toBeGreaterThanOrEqual(0);
    expect(right).toBeLessThanOrEqual(28);
    expect(right - left).toBeLessThanOrEqual(itemWidth(id));
    expect(top).toBeGreaterThanOrEqual(0);
    expect(bottom).toBeLessThanOrEqual(13);
  });

  it('draws an unknown icon as a box', () => {
    const pixels = (icon: string) =>
      drawn((rect) => {
        drawItem(rect, icon, 0, 0);
      });
    expect(isItemIcon('made-up')).toBe(false);
    expect(pixels('made-up')).toEqual(pixels('box'));
  });
});

describe('containers', () => {
  it.each(CONTAINERS.map((container) => [container.id, container] as const))(
    '%s stands on the ground under its lid',
    (id, { tall, lidTall, half }) => {
      const { left, right, top, bottom } = drawn((rect) => {
        drawContainer(rect, id, 0, 0);
      });
      expect(bottom).toBe(0);
      expect(top).toBe(-tall - lidTall);
      expect(left).toBeGreaterThanOrEqual(-half - 3);
      expect(right).toBeLessThanOrEqual(half + 3);
    },
  );
});
