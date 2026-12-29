import { createScene, createShip, type Cargo } from '@gamedev-tools/pixel';
import { finishDate } from '@gamedev-tools/scope-cutter/plan';
import { fightAt, FIGHTERS } from './duel.ts';
import { lootTablesCard, lootTablesDemo } from './loot.ts';
import { economyCard, economyDemo } from './economy.ts';
import { element } from './page.ts';
import { calm, cssColor, show, type Picture } from './show.ts';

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
// Each has its own colour, so it's clear which crate belongs to which feature.
const FEATURES = [
  { name: 'Main levels', hours: 120, color: '--series-1' },
  { name: 'Online co-op', hours: 160, color: '--series-2' },
  { name: 'Boss fights', hours: 50, color: '--series-3' },
  { name: 'Crafting', hours: 70, color: '--series-4' },
  { name: 'Fishing', hours: 30, color: '--series-5' },
  { name: 'Photo mode', hours: 20, color: '--series-7' },
] as const;

const cargo = (kept: readonly boolean[]): Cargo[] =>
  FEATURES.map(({ name, hours, color }, i) => ({
    id: name,
    hours,
    color: cssColor(color),
    kept: kept[i] ?? true,
  }));

const LOOK = {
  sunAt: 0.92,
  travel: [0.38, 0.68],
  pixel: (width: number) => (width < 700 ? 2 : width < 1100 ? 3 : 4),
} as const;

type Ship = ReturnType<typeof createShip>;

/** Looks up the colours again when the theme changes. The ship sails in when it is first seen. */
function shipPicture(ship: Ship, kept: readonly boolean[]): Picture {
  return {
    ...ship,
    resize(next) {
      ship.resize(next);
      ship.load(cargo(kept));
      if (calm.matches) ship.settle();
    },
  };
}

/** The Scope Cutter card throws the crates off one by one, then loads them again. */
function scopeCutterCard() {
  const canvas = element('card-scope-cutter', HTMLCanvasElement);
  const kept = FEATURES.map(() => true);
  const ship = createShip(canvas, { ...LOOK, sea: 30 });
  let beat = 0;
  let waited = 0;
  show(canvas, shipPicture(ship, kept), (ms) => {
    waited += ms;
    if (waited < 1100) return;
    waited = 0;
    const index = beat % kept.length;
    kept[index] = !(kept[index] ?? true);
    beat++;
    ship.load(cargo(kept));
  });
}

/** Drop features and bring them back to unload and load the big ship. */
function scopeCutterDemo() {
  const canvas = element('ship', HTMLCanvasElement);
  const kept = FEATURES.map(() => true);
  const ship = createShip(canvas, { ...LOOK, sea: 62 });
  show(canvas, shipPicture(ship, kept));

  function update() {
    const hours = FEATURES.reduce((sum, feature, i) => sum + (kept[i] ? feature.hours : 0), 0);
    const weeks = Math.ceil(hours / HOURS_A_WEEK);
    element('weeks', HTMLElement).textContent = String(weeks);
    element('weeks-word', HTMLElement).textContent = weeks === 1 ? 'week' : 'weeks';
    element('ship-date', HTMLElement).textContent =
      hours === 0
        ? 'Nothing to ship'
        : finishDate(weeks, 1, new Date()).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          });
  }

  element('scope-features', HTMLElement).append(
    ...FEATURES.map(({ name, hours, color }, i) => {
      const row = document.createElement('li');
      const button = document.createElement('button');
      button.type = 'button';
      // The same colour as its crate on the ship
      const crate = document.createElement('i');
      crate.style.background = `var(${color})`;
      const title = document.createElement('span');
      title.textContent = name;
      const time = document.createElement('b');
      time.textContent = `${String(hours)} h`;
      const sign = document.createElement('em');
      button.append(crate, title, time, sign);
      const label = () => {
        const aboard = kept[i] ?? true;
        button.className = aboard ? '' : 'dropped';
        sign.textContent = aboard ? '×' : '+';
        button.ariaLabel = `${aboard ? 'Drop' : 'Bring back'} ${name}, ${String(hours)} hours`;
      };
      button.addEventListener('click', () => {
        kept[i] = !(kept[i] ?? true);
        label();
        ship.load(cargo(kept));
        if (calm.matches) ship.settle();
        update();
      });
      label();
      row.append(button);
      return row;
    }),
  );
  update();
}

export function startTools() {
  weaponLabCard();
  scopeCutterCard();
  scopeCutterDemo();
  lootTablesCard();
  lootTablesDemo();
  economyCard();
  economyDemo();
}
