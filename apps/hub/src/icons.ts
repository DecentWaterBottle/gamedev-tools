// Pixel icons. In each picture "#" is the main colour, "o" the accent and "." is empty.
const ICONS: Readonly<Record<string, string>> = {
  falloff: `
................
.#..............
.#..............
.#ooooo.........
.#.....o........
.#......o.......
.#.......o......
.#........o.....
.#.........oo...
.#...........oo.
.#..............
.#..............
.#..............
.##############.
................
................`,
  armour: `
................
..#####..#####..
..#ooo####ooo#..
..#oooooooooo#..
..#oooooooooo#..
..#ooo####ooo#..
..#ooo####ooo#..
..#oooooooooo#..
..#oooooooooo#..
...#oooooooo#...
...#oooooooo#...
....#oooooo#....
.....#oooo#.....
......#oo#......
.......##.......
................`,
  shots: `
................
...oo...oo...oo.
..oooo.oooo.oooo
..oooo.oooo.oooo
..oooo.oooo.oooo
..####.####.####
..####.####.####
..####.####.####
..####.####.####
..####.####.####
..####.####.####
..####.####.####
................
..####.####.####
................
................`,
  file: `
................
..#########.....
..#.......##....
..#.......###...
..#.......####..
..#..........#..
..#..o....o..#..
..#.o......o.#..
..#.o......o.#..
..#o........o#..
..#.o......o.#..
..#.o......o.#..
..#..o....o..#..
..#..........#..
..############..
................`,
  save: `
................
.#############..
.##oooooooo##.#.
.##oooooo.o##.#.
.##oooooo.o####.
.##oooooo.o####.
.##oooooooo####.
.##############.
.##############.
.###........###.
.###.oooooo.###.
.###........###.
.###.oooooo.###.
.###........###.
.##############.
................`,
  open: `
................
.....######.....
....##....##....
....#......#....
....#...........
....#...........
..############..
..#oooooooooo#..
..#oooo##oooo#..
..#oooo##oooo#..
..#ooooo#oooo#..
..#oooo##oooo#..
..#oooooooooo#..
..############..
................
................`,
};

/** Fills every `<span data-icon="...">` on the page. */
export function drawIcons() {
  for (const element of document.querySelectorAll<HTMLElement>('[data-icon]')) {
    const rows = ICONS[element.dataset.icon ?? '']?.trim().split('\n') ?? [];
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 16;
    const context = canvas.getContext('2d');
    if (!context) continue;
    const styles = getComputedStyle(element);
    rows.forEach((row, y) => {
      Array.from(row).forEach((cell, x) => {
        if (cell === '.') return;
        context.fillStyle = cell === 'o' ? styles.getPropertyValue('--accent') : styles.color;
        context.fillRect(x, y, 1, 1);
      });
    });
    element.replaceChildren(canvas);
  }
}
