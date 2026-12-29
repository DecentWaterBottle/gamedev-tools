import { drawItem, itemWidth, rectOn, type Rect } from '@gamedev-tools/pixel';
import { useEffect, useRef } from 'react';

interface DrawingProps {
  /** Both must stay the same function while the drawing does. */
  draw: (rect: Rect, id: string, x: number, y: number) => void;
  id: string;
  className: string;
  width: number;
  height: number;
}

/** Always shown beside a name. */
function Drawing({ draw, id, className, width, height }: DrawingProps) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (!context) return;
    context.clearRect(0, 0, width, height);
    draw(rectOn(context), id, width / 2, height - 1);
  }, [draw, id, width, height]);
  return <canvas ref={canvas} {...{ className, width, height }} aria-hidden="true" />;
}

export const ItemIcon = ({ icon }: { icon: string }) => (
  <Drawing
    draw={drawItem}
    id={icon}
    className="icon"
    width={itemWidth(icon) > 14 ? 28 : 14}
    height={14}
  />
);

/** An item's drawing, which opens the icon chooser. */
export const IconButton = ({
  icon,
  name,
  onClick,
}: {
  icon: string;
  name: string;
  onClick: () => void;
}) => (
  <button
    type="button"
    className="chip"
    title="Change icon"
    aria-label={`Change the icon of ${name}`}
    onClick={onClick}
  >
    <ItemIcon icon={icon} />
  </button>
);
