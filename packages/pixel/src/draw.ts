/** Fills a rectangle on whole pixels. */
export type Rect = (x: number, y: number, w: number, h: number, color: string) => void;

export const rectOn =
  (context: CanvasRenderingContext2D): Rect =>
  (x, y, w, h, color) => {
    context.fillStyle = color;
    context.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  };

/** Digits 3 wide and 5 tall. Each number is a row of pixels, in binary. */
const DIGITS: readonly (readonly number[])[] = [
  [7, 5, 5, 5, 7],
  [2, 6, 2, 2, 7],
  [7, 1, 7, 4, 7],
  [7, 1, 3, 1, 7],
  [5, 5, 7, 1, 1],
  [7, 4, 7, 1, 7],
  [7, 4, 7, 5, 7],
  [7, 1, 1, 2, 2],
  [7, 5, 7, 5, 7],
  [7, 5, 7, 1, 7],
];

/** Draws a whole number in tiny digits, centred on x. */
export function drawNumber(rect: Rect, value: number, x: number, y: number, color: string) {
  const digits = Array.from(String(Math.round(value)), Number);
  const left = Math.round(x - (digits.length * 4 - 1) / 2);
  digits.forEach((digit, i) => {
    DIGITS[digit]?.forEach((bits, row) => {
      for (let column = 0; column < 3; column++) {
        if (bits & (4 >> column)) rect(left + i * 4 + column, y + row, 1, 1, color);
      }
    });
  });
}
