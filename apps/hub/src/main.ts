import './page.css';
import './home.css';
import { startDemo } from './demo.ts';
import { createScene, drawHills, type Theme } from '@gamedev-tools/pixel';
import { attack, fightAt, FIGHTERS } from './duel.ts';
import { drawIcons } from './icons.ts';
import { startInside } from './inside.ts';
import { element } from './page.ts';
import { startTools } from './tools.ts';

const root = document.documentElement;
const theme = (): Theme => (root.dataset.theme === 'dark' ? 'dark' : 'light');

// The firing range

/** A different weapon wins at each of these. */
const TOUR = [50, 25, 75];
let stop = 0;
let chosen: number | null = null;

const slider = element('range', HTMLInputElement);
const canvas = element('scene', HTMLCanvasElement);
const pause = element('pause', HTMLButtonElement);
const rows = FIGHTERS.map((fighter) => element(`result-${fighter.id}`, HTMLElement));

function showRange(metres: number) {
  slider.value = String(metres);
  element('range-value', HTMLElement).textContent = `${String(metres)} m`;
  const results = FIGHTERS.map((fighter) => attack(fighter, metres).killMs);
  rows.forEach((row, i) => {
    row.classList.remove('down', 'first');
    const time = row.querySelector('b');
    if (time) time.textContent = `${String(Math.round(results[i] ?? 0))} ms`;
  });
}

function markFirst() {
  const times = FIGHTERS.map((fighter) => attack(fighter, slider.valueAsNumber).killMs);
  rows.forEach((row, i) => {
    row.classList.toggle('first', times[i] === Math.min(...times));
  });
}

const colors = () => {
  const styles = getComputedStyle(root);
  return ['--series-2', '--series-1', '--series-3'].map((name) => styles.getPropertyValue(name));
};

const scene = createScene({
  canvas,
  colors,
  onStart: () => {
    const metres = chosen ?? TOUR[stop++ % TOUR.length] ?? 50;
    showRange(metres);
    return fightAt(metres);
  },
  onKill: (lane) => {
    rows[lane]?.classList.add('down');
    markFirst();
  },
  onEnd: () => {
    scene.start();
  },
});

// People who ask for less motion get a still picture until they press Play.
let playing = !matchMedia('(prefers-reduced-motion: reduce)').matches;
let visible = true;
let last = 0;
let running = false;

function frame(now: number) {
  if (!playing || !visible) {
    running = false;
    return;
  }
  // After a pause, carry on from where it was.
  scene.step(Math.min(50, now - last));
  last = now;
  scene.draw();
  requestAnimationFrame(frame);
}

function run() {
  if (running || !playing || !visible) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

function showPlaying() {
  pause.textContent = playing ? 'Pause' : 'Play';
  if (!playing) markFirst();
}

pause.addEventListener('click', () => {
  playing = !playing;
  showPlaying();
  run();
});
slider.addEventListener('input', () => {
  chosen = slider.valueAsNumber;
  scene.start();
  if (!playing) {
    // Jump to where the targets now stand.
    scene.step(600);
    scene.draw();
    markFirst();
  }
});
element('hero', HTMLElement).addEventListener('pointermove', (event) => {
  scene.look((event.clientX / innerWidth) * 2 - 1);
});
new IntersectionObserver(([entry]) => {
  visible = entry?.isIntersecting ?? true;
  run();
}).observe(canvas);
const hills = element('hills', HTMLCanvasElement);
new ResizeObserver(() => {
  scene.resize(theme());
}).observe(canvas);
new ResizeObserver(() => {
  drawHills(hills, theme(), colors());
}).observe(hills);

// Theme

const themeButton = element('theme', HTMLButtonElement);
function showTheme() {
  themeButton.textContent = theme() === 'dark' ? 'Light theme' : 'Dark theme';
  scene.resize(theme());
  drawHills(hills, theme(), colors());
  drawIcons();
}
themeButton.addEventListener('click', () => {
  root.dataset.theme = theme() === 'dark' ? 'light' : 'dark';
  try {
    localStorage.setItem('theme', theme());
  } catch {
    // Storage is blocked, so it lasts until the page closes.
  }
  showTheme();
});

showTheme();
showPlaying();
run();
startDemo();
startInside();
startTools();
