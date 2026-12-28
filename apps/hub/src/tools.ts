import { createScene, createShip, type Cargo, type Theme } from '@gamedev-tools/pixel';
import { finishDate, type Importance } from '@gamedev-tools/scope-cutter/plan';
import { fightAt, FIGHTERS } from './duel.ts';
import { element } from './page.ts';

const root = document.documentElement;
const theme = (): Theme => (root.dataset.theme === 'dark' ? 'dark' : 'light');
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const cssColor = (name: string) => getComputedStyle(root).getPropertyValue(name);

interface Picture {
  step: (ms: number) => void;
  draw: () => void;
  resize: (theme: Theme) => void;
}

/** Draws a picture at the right size, and moves it while it is on screen. */
function show(canvas: HTMLCanvasElement, picture: Picture, every?: (ms: number) => void) {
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
  new IntersectionObserver(([entry]) => {
    const before = visible;
    visible = entry?.isIntersecting === true && !calm.matches;
    if (visible && !before) {
      last = performance.now();
      requestAnimationFrame(frame);
    }
  }).observe(canvas);
}

/** The Weapon Lab card shows each of the weapons in turn. */
function weaponLabCard() {
  const turns = [
    { fighter: 1, metres: 60, color: '--series-1' },
    { fighter: 0, metres: 35, color: '--series-2' },
    { fighter: 2, metres: 90, color: '--series-3' },
  ] as const;
  let turn = 0;
  const current = () => turns[turn % turns.length] ?? turns[0];
  const canvas = element('card-weapon-lab', HTMLCanvasElement);
  const range = createScene({
    canvas,
    colors: () => [cssColor(current().color)],
    onStart: () => {
      const { fighter, metres } = current();
      return fightAt(metres, FIGHTERS.slice(fighter, fighter + 1));
    },
    onEnd: () => {
      turn++;
      range.start();
    },
    restMs: 900,
    pixel: 3,
    ground: () => 36,
  });
  show(canvas, range);
}

const HOURS_A_WEEK = 15;
const COLORS: Record<Importance, string> = {
  must: '--series-1',
  should: '--series-3',
  could: '--series-4',
  wont: '--control-border',
};
const FEATURES: readonly { name: string; hours: number; importance: Importance }[] = [
  { name: 'Main levels', hours: 120, importance: 'must' },
  { name: 'Online co-op', hours: 160, importance: 'could' },
  { name: 'Boss fights', hours: 50, importance: 'should' },
  { name: 'Crafting', hours: 70, importance: 'could' },
  { name: 'Fishing', hours: 30, importance: 'could' },
  { name: 'Photo mode', hours: 20, importance: 'should' },
];

const cargo = (kept: readonly boolean[]): Cargo[] =>
  FEATURES.map(({ name, hours, importance }, i) => ({
    id: name,
    hours,
    color: cssColor(COLORS[importance]),
    kept: kept[i] ?? true,
  }));

type Ship = ReturnType<typeof createShip>;

/** A ship that looks up its colours again when the theme changes. */
function shipPicture(ship: Ship, kept: readonly boolean[]): Picture {
  let settled = false;
  return {
    ...ship,
    resize(next) {
      ship.resize(next);
      ship.load(cargo(kept));
      if (!settled || calm.matches) ship.settle();
      settled = true;
    },
  };
}

/** The Scope Cutter card throws the crates off one by one, then loads them again. */
function scopeCutterCard() {
  const canvas = element('card-scope-cutter', HTMLCanvasElement);
  const kept = FEATURES.map(() => true);
  const ship = createShip(canvas, { sea: 30 });
  let beat = 0;
  let waited = 0;
  show(canvas, shipPicture(ship, kept), (ms) => {
    waited += ms;
    if (waited < 1100) return;
    waited = 0;
    const last = kept.length - 1;
    // From the last crate to the first, but the first always stays
    const index = last - (beat % last);
    kept[index] = !(kept[index] ?? true);
    beat++;
    ship.load(cargo(kept));
  });
}

/** Tick and untick features to load and unload the big ship. */
function scopeCutterDemo() {
  const canvas = element('ship', HTMLCanvasElement);
  const kept = FEATURES.map(() => true);
  const ship = createShip(canvas, { sea: 62, sunAt: 0.92 });
  show(canvas, shipPicture(ship, kept));

  function update() {
    const hours = FEATURES.reduce((sum, feature, i) => sum + (kept[i] ? feature.hours : 0), 0);
    const weeks = Math.ceil(hours / HOURS_A_WEEK);
    element('weeks', HTMLElement).textContent = String(weeks);
    element('weeks-word', HTMLElement).textContent = weeks === 1 ? 'week' : 'weeks';
    element('ship-date', HTMLElement).textContent =
      hours === 0
        ? 'Nothing to ship'
        : finishDate(hours, HOURS_A_WEEK, new Date()).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          });
  }

  element('scope-features', HTMLElement).append(
    ...FEATURES.map(({ name, hours }, i) => {
      const row = document.createElement('li');
      const label = document.createElement('label');
      const box = document.createElement('input');
      box.type = 'checkbox';
      box.checked = true;
      box.autocomplete = 'off';
      box.addEventListener('change', () => {
        kept[i] = box.checked;
        ship.load(cargo(kept));
        if (calm.matches) ship.settle();
        update();
      });
      const title = document.createElement('span');
      title.textContent = name;
      const time = document.createElement('b');
      time.textContent = `${String(hours)} h`;
      label.append(box, title, time);
      row.append(label);
      return row;
    }),
  );
  update();
}

export function startTools() {
  weaponLabCard();
  scopeCutterCard();
  scopeCutterDemo();
}
