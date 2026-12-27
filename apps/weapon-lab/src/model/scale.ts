/** The lowest and highest value shown on an axis. */
export type Span = readonly [low: number, high: number];

/** `fit` follows the lines. A span is a zoom chosen by hand. */
export type Zoom = 'whole' | 'fit' | Span;

export interface Scale {
  low: number;
  high: number;
  /** The highest value with no zoom. */
  top: number;
  /** Labelled values between low and high. */
  ticks: number[];
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** The smallest round number (1, 2, 2.5 or 5 times a power of ten) that is at least `value`. */
export function niceStep(value: number): number {
  const power = 10 ** Math.floor(Math.log10(value));
  return ([1, 2, 2.5, 5].find((k) => k * power >= value * 0.999) ?? 10) * power;
}

/** Multiples of `step` from low to high. */
export function ticksBetween(low: number, high: number, step: number): number[] {
  const first = Math.ceil(low / step - 1e-6);
  const count = Math.floor(high / step + 1e-6) - first + 1;
  return Array.from({ length: Math.max(0, count) }, (_, i) => (first + i) * step);
}

/** Works out the vertical axis. Values that aren't finite are ignored. */
export function chartScale(values: readonly number[], zoom: Zoom, wholeNumbers: boolean): Scale {
  const finite = values.filter(Number.isFinite);
  const highest = finite.reduce((a, b) => Math.max(a, b), 0);
  const lowest = finite.reduce((a, b) => Math.min(a, b), Infinity);
  const smallestStep = wholeNumbers ? 1 : 0;

  const step = Math.max(smallestStep, niceStep((highest || 100) / 4));
  const top = step * (Math.floor((highest || 100) / step) + 1);

  let [low, high]: Span = [0, top];
  if (zoom === 'fit' && finite.length > 0) {
    const padding = Math.max((highest - lowest) * 0.08, highest * 0.04, top / 80);
    [low, high] = [Math.max(0, lowest - padding), Math.min(top, highest + padding)];
  } else if (typeof zoom !== 'string' && zoom[1] <= top * 1.001) {
    [low, high] = zoom;
  }

  const tickStep = Math.max(smallestStep, niceStep((high - low) / 5));
  return { low, high, top, ticks: ticksBetween(low, high, tickStep) };
}

const smallestSpan = (scale: Scale) => scale.top / 40;
export const canZoomIn = (scale: Scale) => scale.high - scale.low > smallestSpan(scale) * 1.001;
export const canZoomOut = (scale: Scale) => scale.high - scale.low < scale.top * 0.999;

function spanFrom(scale: Scale, low: number, size: number): Zoom {
  const span = clamp(size, smallestSpan(scale), scale.top);
  if (span >= scale.top * 0.999) return 'whole';
  const start = clamp(low, 0, scale.top - span);
  return [start, start + span];
}

/** Zooms by a factor (below 1 is in), keeping the value at `anchor` (0 bottom, 1 top) in place. */
export function zoomBy(scale: Scale, factor: number, anchor = 0.5): Zoom {
  const size = scale.high - scale.low;
  const next = clamp(size * factor, smallestSpan(scale), scale.top);
  return spanFrom(scale, scale.low + (size - next) * anchor, next);
}

/** Moves the view so that its lowest value is `low`. */
export const panTo = (scale: Scale, low: number): Zoom =>
  spanFrom(scale, low, scale.high - scale.low);
