import type { Rect } from './draw.ts';

type Draw = (rect: Rect, x: number, y: number) => void;

export interface Container {
  id: string;
  label: string;
  /** Half its width. */
  half: number;
  /** Height without the lid. */
  tall: number;
  lidTall: number;
  /** Standing on y, with x in the middle. */
  body: Draw;
  /** With its bottom edge at y. */
  lid: Draw;
}

/** [front, dark, light] */
type Shades = readonly [string, string, string];

const box = (rect: Rect, x: number, y: number, half: number, tall: number, shades: Shades) => {
  const [front, dark, light] = shades;
  rect(x - half, y - tall, half * 2, tall, front);
  rect(x - half, y - tall, half * 2, 1, light);
  rect(x - half, y - 2, half * 2, 2, dark);
};
const posts = (
  rect: Rect,
  x: number,
  y: number,
  tall: number,
  at: readonly number[],
  color: string,
) => {
  for (const left of at) rect(x + left, y - tall, 2, tall, color);
};
const flatLid = (rect: Rect, x: number, y: number, half: number, tall: number, shades: Shades) => {
  const [front, dark, light] = shades;
  rect(x - half, y - tall, half * 2, tall, front);
  rect(x - half, y - tall, half * 2, 1, light);
  rect(x - half, y - 1, half * 2, 1, dark);
};
/** Rows of a rounded shape, from the top down. Each number is half that row's width. */
const rows = (rect: Rect, x: number, y: number, halves: readonly number[], shades: Shades) => {
  const [front, dark, light] = shades;
  halves.forEach((half, i) => {
    const top = y - halves.length + i;
    rect(x - half, top, half * 2, 1, front);
    rect(x - half, top, 2, 1, light);
    rect(x + half - 3, top, 3, 1, dark);
  });
};

const ARMY: Shades = ['#6d7f4c', '#46552f', '#8da065'];
const WOOD: Shades = ['#a8713a', '#6b4320', '#cf9a5c'];
const WHITE: Shades = ['#d8d3c6', '#a19c8e', '#f6f2e7'];
const STEEL: Shades = ['#5c6672', '#3a424c', '#86919d'];
const OAK: Shades = ['#8a4f24', '#54300f', '#b06f3a'];
const RED: Shades = ['#d13c3d', '#8c2226', '#f27571'];
const CARD: Shades = ['#c99f68', '#97713f', '#e6c594'];
const PINK: Shades = ['#e2559a', '#a03069', '#f78fc0'];
const BLUE: Shades = ['#3b6ea8', '#254a75', '#6a9bd1'];
const LEATHER: Shades = ['#7a4a2a', '#4c2b15', '#a06a42'];
const SPACE: Shades = ['#39405a', '#232840', '#5d6788'];
const SACK: Shades = ['#c4a56c', '#8f7340', '#e2c991'];
const SLIME: Shades = ['#5fbf4a', '#378a2c', '#a4ee7e'];
const TIN: Shades = ['#8f98a3', '#626b77', '#c3cad2'];
const MAGIC: Shades = ['#6a4ce2', '#432d9c', '#9c86ff'];
const GOLD = '#ffc633';
const DARK = '#1c1d22';

/** Things loot can come out of, in the order to offer them. */
export const CONTAINERS: readonly Container[] = [
  {
    id: 'army',
    label: 'Army crate',
    half: 23,
    tall: 18,
    lidTall: 6,
    body(rect, x, y) {
      box(rect, x, y, 23, 18, ARMY);
      posts(rect, x, y, 18, [-23, -10, 8, 21], ARMY[1]);
      rect(x - 6, y - 11, 12, 1, ARMY[2]);
      rect(x - 6, y - 9, 8, 1, ARMY[2]);
    },
    lid(rect, x, y) {
      flatLid(rect, x, y, 24, 6, ARMY);
      rect(x - 3, y - 4, 6, 4, '#2c3320');
    },
  },
  {
    id: 'wooden',
    label: 'Wooden crate',
    half: 21,
    tall: 21,
    lidTall: 5,
    body(rect, x, y) {
      box(rect, x, y, 21, 21, WOOD);
      for (const up of [16, 11, 6]) rect(x - 21, y - up, 42, 1, WOOD[1]);
      for (let i = 0; i < 15; i++) rect(x - 17 + i * 2.2, y - 3 - i, 4, 2, WOOD[2]);
      posts(rect, x, y, 21, [-21, -19, 17, 19], '#8c5a2b');
      for (const at of [-20, 18]) for (const up of [19, 4]) rect(x + at, y - up, 1, 1, DARK);
    },
    lid(rect, x, y) {
      flatLid(rect, x, y, 22, 5, WOOD);
      for (const at of [-19, 0, 18]) rect(x + at, y - 3, 1, 1, DARK);
    },
  },
  {
    id: 'medical',
    label: 'Medical box',
    half: 23,
    tall: 18,
    lidTall: 6,
    body(rect, x, y) {
      box(rect, x, y, 23, 18, WHITE);
      posts(rect, x, y, 18, [-23, 21], WHITE[1]);
      rect(x - 2, y - 14, 4, 11, '#c23a3c');
      rect(x - 6, y - 10, 12, 4, '#c23a3c');
    },
    lid(rect, x, y) {
      flatLid(rect, x, y, 24, 6, WHITE);
      rect(x - 3, y - 4, 6, 4, '#c23a3c');
    },
  },
  {
    id: 'safe',
    label: 'Safe',
    half: 20,
    tall: 24,
    lidTall: 4,
    body(rect, x, y) {
      box(rect, x, y, 20, 24, STEEL);
      rect(x - 16, y - 20, 32, 16, STEEL[1]);
      rect(x - 15, y - 19, 30, 14, STEEL[0]);
      rect(x - 9, y - 16, 8, 8, DARK);
      rect(x - 8, y - 15, 6, 6, GOLD);
      rect(x - 6, y - 15, 1, 3, DARK);
      rect(x + 6, y - 16, 2, 8, STEEL[2]);
      rect(x + 4, y - 13, 6, 2, STEEL[2]);
    },
    lid: (rect, x, y) => {
      flatLid(rect, x, y, 21, 4, STEEL);
    },
  },
  {
    id: 'chest',
    label: 'Treasure chest',
    half: 23,
    tall: 16,
    lidTall: 10,
    body(rect, x, y) {
      box(rect, x, y, 23, 16, OAK);
      rect(x - 23, y - 9, 46, 1, OAK[1]);
      posts(rect, x, y, 16, [-23, -21, 19, 21], GOLD);
      rect(x - 23, y - 16, 46, 2, GOLD);
      rect(x - 4, y - 16, 8, 8, GOLD);
      rect(x - 1, y - 13, 2, 4, DARK);
    },
    lid(rect, x, y) {
      rows(rect, x, y, [17, 20, 22, 23, 23, 24, 24, 24, 24, 24], OAK);
      rect(x - 22, y - 5, 44, 1, OAK[1]);
      rect(x - 24, y - 2, 48, 2, GOLD);
      for (const at of [-19, 16]) rect(x + at, y - 9, 3, 9, GOLD);
    },
  },
  {
    id: 'toolbox',
    label: 'Toolbox',
    half: 22,
    tall: 15,
    lidTall: 10,
    body(rect, x, y) {
      box(rect, x, y, 22, 15, RED);
      rect(x - 22, y - 8, 44, 1, RED[1]);
      for (const at of [-15, 11]) rect(x + at, y - 15, 4, 5, '#c3cad2');
    },
    lid(rect, x, y) {
      rect(x - 9, y - 10, 18, 2, DARK);
      rect(x - 9, y - 10, 2, 5, DARK);
      rect(x + 7, y - 10, 2, 5, DARK);
      flatLid(rect, x, y, 23, 5, RED);
    },
  },
  {
    id: 'cardboard',
    label: 'Cardboard box',
    half: 20,
    tall: 20,
    lidTall: 4,
    body(rect, x, y) {
      box(rect, x, y, 20, 20, CARD);
      rect(x - 3, y - 20, 6, 7, '#efe0bd');
      rect(x + 8, y - 9, 8, 5, WHITE[2]);
      rect(x + 9, y - 8, 5, 1, DARK);
      rect(x + 9, y - 6, 3, 1, DARK);
    },
    lid(rect, x, y) {
      flatLid(rect, x, y, 21, 4, CARD);
      rect(x - 3, y - 4, 6, 4, '#efe0bd');
    },
  },
  {
    id: 'briefcase',
    label: 'Briefcase',
    half: 23,
    tall: 14,
    lidTall: 12,
    body(rect, x, y) {
      box(rect, x, y, 23, 14, LEATHER);
      for (const at of [-23, 20]) rect(x + at, y - 4, 3, 4, GOLD);
      for (const at of [-14, 10]) rect(x + at, y - 14, 4, 4, GOLD);
    },
    lid(rect, x, y) {
      rect(x - 7, y - 12, 14, 2, DARK);
      rect(x - 7, y - 12, 2, 4, DARK);
      rect(x + 5, y - 12, 2, 4, DARK);
      flatLid(rect, x, y, 23, 8, LEATHER);
      for (const at of [-23, 20]) rect(x + at, y - 8, 3, 3, GOLD);
    },
  },
  {
    id: 'backpack',
    label: 'Backpack',
    half: 16,
    tall: 20,
    lidTall: 9,
    body(rect, x, y) {
      rect(x - 19, y - 14, 3, 12, BLUE[1]);
      rect(x + 16, y - 14, 3, 12, BLUE[1]);
      box(rect, x, y, 16, 20, BLUE);
      rect(x - 11, y - 11, 22, 9, BLUE[1]);
      rect(x - 10, y - 10, 20, 7, BLUE[0]);
      rect(x - 10, y - 10, 20, 2, BLUE[2]);
      rect(x - 1, y - 9, 2, 3, GOLD);
    },
    lid(rect, x, y) {
      rect(x - 4, y - 9, 8, 1, DARK);
      rect(x - 5, y - 8, 2, 2, DARK);
      rect(x + 3, y - 8, 2, 2, DARK);
      rows(rect, x, y, [12, 15, 16, 17, 17, 17, 17], BLUE);
      for (const at of [-9, 7]) rect(x + at, y - 5, 2, 5, LEATHER[2]);
    },
  },
  {
    id: 'sack',
    label: 'Sack',
    half: 15,
    tall: 19,
    lidTall: 7,
    body(rect, x, y) {
      rows(
        rect,
        x,
        y,
        [9, 11, 13, 14, 15, 15, 16, 16, 17, 17, 17, 17, 17, 17, 17, 17, 16, 15, 13],
        SACK,
      );
      rect(x - 1, y - 14, 2, 10, SACK[1]);
      rect(x - 4, y - 13, 8, 2, SACK[1]);
      rect(x - 4, y - 9, 8, 2, SACK[1]);
      rect(x - 4, y - 5, 8, 2, SACK[1]);
      rect(x - 4, y - 11, 2, 2, SACK[1]);
      rect(x + 2, y - 7, 2, 2, SACK[1]);
    },
    lid(rect, x, y) {
      rows(rect, x, y, [9, 8, 7, 5, 5, 7, 9], SACK);
      rect(x - 6, y - 4, 12, 2, LEATHER[0]);
    },
  },
  {
    id: 'barrel',
    label: 'Barrel',
    half: 15,
    tall: 25,
    lidTall: 3,
    body(rect, x, y) {
      rows(
        rect,
        x,
        y,
        [
          14, 14, 15, 15, 15, 16, 16, 16, 16, 17, 17, 17, 17, 17, 17, 17, 16, 16, 16, 16, 15, 15,
          15, 14, 14,
        ],
        WOOD,
      );
      for (const at of [-8, -1, 6]) rect(x + at, y - 25, 1, 25, WOOD[1]);
      for (const up of [22, 5]) rect(x - 15, y - up, 30, 2, STEEL[1]);
    },
    lid: (rect, x, y) => {
      flatLid(rect, x, y, 15, 3, WOOD);
    },
  },
  {
    id: 'bin',
    label: 'Bin',
    half: 14,
    tall: 23,
    lidTall: 6,
    body(rect, x, y) {
      box(rect, x, y, 14, 23, TIN);
      for (const at of [-9, -3, 3, 9]) rect(x + at - 1, y - 20, 2, 16, TIN[1]);
      rect(x - 14, y - 21, 28, 1, TIN[1]);
    },
    lid(rect, x, y) {
      rect(x - 4, y - 6, 8, 1, DARK);
      rect(x - 4, y - 5, 1, 2, DARK);
      rect(x + 3, y - 5, 1, 2, DARK);
      flatLid(rect, x, y, 16, 3, TIN);
    },
  },
  {
    id: 'gift',
    label: 'Gift',
    half: 19,
    tall: 19,
    lidTall: 12,
    body(rect, x, y) {
      box(rect, x, y, 19, 19, PINK);
      rect(x - 3, y - 19, 6, 19, GOLD);
    },
    lid(rect, x, y) {
      for (const side of [-1, 1]) {
        const left = side < 0 ? x - 10 : x + 2;
        rect(left, y - 12, 8, 6, GOLD);
        rect(left + 2, y - 10, 4, 2, PINK[1]);
      }
      rect(x - 2, y - 10, 4, 5, '#c47f12');
      flatLid(rect, x, y, 21, 6, PINK);
      rect(x - 3, y - 6, 6, 6, GOLD);
    },
  },
  {
    id: 'mystery',
    label: 'Mystery box',
    half: 19,
    tall: 21,
    lidTall: 5,
    body(rect, x, y) {
      box(rect, x, y, 19, 21, MAGIC);
      posts(rect, x, y, 21, [-19, 17], MAGIC[1]);
      rect(x - 5, y - 18, 10, 3, GOLD);
      rect(x + 3, y - 16, 3, 5, GOLD);
      rect(x - 1, y - 12, 5, 3, GOLD);
      rect(x - 1, y - 10, 3, 3, GOLD);
      rect(x - 1, y - 5, 3, 3, GOLD);
    },
    lid: (rect, x, y) => {
      flatLid(rect, x, y, 20, 5, MAGIC);
    },
  },
  {
    id: 'space',
    label: 'Space crate',
    half: 23,
    tall: 18,
    lidTall: 6,
    body(rect, x, y) {
      box(rect, x, y, 23, 18, SPACE);
      rect(x - 18, y - 13, 36, 8, SPACE[1]);
      rect(x - 16, y - 10, 32, 2, '#7fd4ff');
      rect(x - 4, y - 12, 8, 6, '#7fd4ff');
      rect(x - 2, y - 11, 4, 4, '#e9f8ff');
    },
    lid(rect, x, y) {
      flatLid(rect, x, y, 24, 6, SPACE);
      for (const at of [-19, 13]) rect(x + at, y - 4, 6, 2, '#7fd4ff');
    },
  },
  {
    id: 'slime',
    label: 'Slime',
    half: 19,
    tall: 15,
    lidTall: 10,
    body(rect, x, y) {
      rows(rect, x, y, [18, 18, 19, 19, 19, 20, 20, 20, 21, 21, 21, 22, 22, 22, 21], SLIME);
      for (const at of [-10, 5]) {
        rect(x + at, y - 13, 5, 6, DARK);
        rect(x + at + 1, y - 12, 2, 2, '#ffffff');
      }
      rect(x - 3, y - 6, 6, 1, DARK);
      rect(x - 4, y - 7, 1, 1, DARK);
      rect(x + 3, y - 7, 1, 1, DARK);
    },
    lid(rect, x, y) {
      rows(rect, x, y, [6, 9, 11, 13, 14, 15, 16, 17, 17, 18], SLIME);
      rect(x - 9, y - 7, 5, 2, '#e4ffd4');
      rect(x - 11, y - 5, 2, 2, '#e4ffd4');
    },
  },
];

const FIRST = CONTAINERS[0] as Container;

/** The container with this ID, or the army crate. */
export const containerOf = (id: string | undefined): Container =>
  CONTAINERS.find((container) => container.id === id) ?? FIRST;

/** Draws a closed container standing on y. */
export function drawContainer(rect: Rect, id: string | undefined, x: number, y: number) {
  const { tall, body, lid } = containerOf(id);
  body(rect, x, y);
  lid(rect, x, y - tall);
}
