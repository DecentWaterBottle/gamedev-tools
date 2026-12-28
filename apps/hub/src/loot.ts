import {
  bestOf,
  chanceOf,
  iconOf,
  open,
  opensFor,
  rankOf,
  rarityOf,
} from '@gamedev-tools/loot-tables/loot';
import { SAMPLE_ITEMS, SAMPLE_TABLES } from '@gamedev-tools/loot-tables/sample';
import { createCrate, type Drop } from '@gamedev-tools/pixel';
import { element } from './page.ts';
import { calm, cssColor, show, type Picture } from './show.ts';

const CRATE = 'weapon-crate';
const WANTED = 'sniper';
const CHANCE = chanceOf(SAMPLE_TABLES, CRATE, WANTED);
/** Nobody waits for more than this. It's about 1 in 10,000,000. */
const MOST_OPENS = 500;

type Got = ReadonlyMap<string, number>;

const dropsFrom = (got: Got, most: number): Drop[] =>
  bestOf(SAMPLE_ITEMS, got, most).map((item) => ({
    icon: iconOf(item),
    amount: got.get(item.id) ?? 0,
    rank: rankOf(item),
    color: cssColor(rarityOf(item).color),
  }));

/** The card opens one container after another. */
export function lootTablesCard() {
  const crate = createCrate(element('card-loot-tables', HTMLCanvasElement), { pixel: () => 3 });
  let turn = 0;
  let waited = 1800;
  show(element('card-loot-tables', HTMLCanvasElement), crate, (ms) => {
    waited += ms;
    if (waited < 3800) return;
    waited = 0;
    const table = SAMPLE_TABLES[turn++ % SAMPLE_TABLES.length];
    if (!table) return;
    crate.reset(table.icon);
    crate.open(dropsFrom(open(SAMPLE_TABLES, table.id), 4), false);
  });
}

/** Open crates until the rifle drops, and compare that with everyone else. */
export function lootTablesDemo() {
  const canvas = element('crate', HTMLCanvasElement);
  const crate = createCrate(canvas, {
    pixel: (width) => (width < 700 ? 2 : width < 1100 ? 3 : 4),
    sunAt: 0.94,
  });
  const one = element('open-one', HTMLButtonElement);
  const until = element('open-until', HTMLButtonElement);
  let opened = 0;
  let found = false;

  const say = (count: number, text: string) => {
    element('opened', HTMLElement).textContent = count.toLocaleString('en-GB');
    element('opened-word', HTMLElement).textContent = count === 1 ? 'crate' : 'crates';
    element('loot-result', HTMLElement).textContent = text;
  };

  const finish = (got: Got) => {
    crate.open(dropsFrom(got, 6), calm.matches);
    found = got.has(WANTED);
    const luckier = Math.round((1 - CHANCE) ** opened * 100);
    say(
      opened,
      !found
        ? 'No sniper rifle yet'
        : luckier >= 50
          ? `Lucky! ${String(luckier)}% of players need more`
          : `${String(100 - luckier)}% of players find it sooner`,
    );
    until.disabled = false;
    one.disabled = false;
  };

  const start = () => {
    if (!found) return;
    [opened, found] = [0, false];
  };

  const openOne = () => {
    start();
    opened++;
    finish(open(SAMPLE_TABLES, CRATE));
  };
  one.addEventListener('click', openOne);

  // The first one opens by itself when the crate comes into view
  const arrival = new IntersectionObserver((entries) => {
    if (!entries.some(({ isIntersecting }) => isIntersecting)) return;
    arrival.disconnect();
    if (opened === 0 && !until.disabled && !calm.matches) openOne();
  });
  arrival.observe(element('crate-spot', HTMLElement));

  until.addEventListener('click', () => {
    start();
    const before = opened;
    let got: Got;
    do {
      got = open(SAMPLE_TABLES, CRATE);
      opened++;
    } while (!got.has(WANTED) && opened - before < MOST_OPENS);
    if (calm.matches) {
      finish(got);
      return;
    }
    // Count up to it
    const count = opened - before;
    const length = Math.min(1600, count * 70);
    const from = performance.now();
    until.disabled = true;
    one.disabled = true;
    const tick = (now: number) => {
      const share = Math.min(1, Math.max(0, now - from) / length);
      if (share === 1) {
        finish(got);
        return;
      }
      say(before + Math.floor(share * count), 'Opening…');
      requestAnimationFrame(tick);
    };
    crate.reset('army');
    requestAnimationFrame(tick);
  });

  element('loot-half', HTMLElement).textContent =
    `Half of players find it within ${String(opensFor(CHANCE, 0.5))}`;
  element('loot-chance', HTMLElement).textContent = `${(CHANCE * 100).toFixed(0)}%`;
  show(canvas, crate satisfies Picture);
}
