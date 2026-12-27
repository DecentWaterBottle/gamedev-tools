import type { Curve } from '@gamedev-tools/format';
import { Button } from '@gamedev-tools/ui';
import { useRef } from 'react';
import { curveAt } from '../model/index.ts';
import { addPoint, movePoint, removeLastPoint, type CurveArea } from '../state/changes.ts';
import { percent } from '../text.ts';

interface CurveEditorProps {
  curve: Curve;
  onChange: (curve: Curve) => void;
  area: CurveArea;
  color: string;
  /** Formats a value on the horizontal axis. */
  label: (x: number) => string;
  /** Marks zero, for an axis that has negative values. */
  zeroLine?: boolean;
}

const KEYS: Readonly<Record<string, readonly [x: number, y: number]>> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, 0.05],
  ArrowDown: [0, -0.05],
};

export function CurveEditor({ curve, onChange, area, color, label, zeroLine }: CurveEditorProps) {
  const dragging = useRef<number | null>(null);
  const width = area.maxX - area.minX;
  const left = (x: number) => ((x - area.minX) / width) * 100;
  const top = (y: number) => Math.max(0, 100 - y * 100);

  const corners = curve.points.flatMap((point, i) => {
    const previous = curve.points[i - 1];
    const step = curve.interpolation === 'step' && previous;
    return step ? [{ x: point.x, y: previous.y }, point] : [point];
  });
  const line = [
    { x: Math.min(area.minX, curve.points[0]?.x ?? 0), y: curveAt(curve, -Infinity) },
    ...corners,
    { x: Math.max(area.maxX, curve.points.at(-1)?.x ?? 0), y: curveAt(curve, Infinity) },
  ];

  const more = addPoint(curve, area);
  const fewer = removeLastPoint(curve);
  const middle = (area.minX + area.maxX) / 2;

  return (
    <div>
      <div className="plot curve">
        <span className="tick side-top">100%</span>
        <span className="tick side-bottom">0%</span>
        {zeroLine && <div className="zero" style={{ left: `${String(left(0))}%` }} />}
        <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
          <polyline
            points={line.map(({ x, y }) => `${String(left(x))},${String(top(y))}`).join(' ')}
            stroke={color}
          />
        </svg>
        {curve.points.map(({ x, y }, i) =>
          x < area.minX || x > area.maxX ? null : (
            <button
              key={i}
              type="button"
              className="knob"
              aria-label={`Point ${String(i + 1)}: ${label(x)}, ${percent(y)}`}
              style={{ left: `${String(left(x))}%`, top: `${String(top(y))}%` }}
              onPointerDown={(event) => {
                event.currentTarget.setPointerCapture(event.pointerId);
                dragging.current = i;
              }}
              onPointerMove={(event) => {
                const box = event.currentTarget.parentElement?.getBoundingClientRect();
                if (dragging.current !== i || !box) return;
                const toX = area.minX + ((event.clientX - box.left) / box.width) * width;
                const toY = 1 - (event.clientY - box.top) / box.height;
                onChange(movePoint(curve, i, toX, toY, area));
              }}
              onPointerUp={() => {
                dragging.current = null;
              }}
              onPointerCancel={() => {
                dragging.current = null;
              }}
              onKeyDown={(event) => {
                const move = KEYS[event.key];
                if (!move) return;
                event.preventDefault();
                onChange(movePoint(curve, i, x + move[0], y + move[1], area));
              }}
            />
          ),
        )}
      </div>
      <div className="curve-axis ui-note">
        <span>{label(area.minX)}</span>
        <span>{label(middle)}</span>
        <span>{label(area.maxX)}</span>
      </div>
      <p className="curve-values">
        {curve.points.map(({ x, y }) => `${label(x)}: ${percent(y)}`).join(', ')}
      </p>
      <div className="row">
        <Button
          disabled={!more}
          onClick={() => {
            if (more) onChange(more);
          }}
        >
          Add point
        </Button>
        <Button
          disabled={!fewer}
          onClick={() => {
            if (fewer) onChange(fewer);
          }}
        >
          Remove last
        </Button>
      </div>
    </div>
  );
}
