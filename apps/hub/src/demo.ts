import { attack, FIGHTERS } from './duel.ts';
import { element } from './page.ts';

const LOW = 15;
const HIGH = 60;
const RANGE = 50;
const TOP_MS = 700;

/** Changes the carbine's damage and shows what it does to the time to kill. */
export function startDemo() {
  const carbine = FIGHTERS.find((fighter) => fighter.id === 'carbine');
  if (!carbine) return;
  const slider = element('damage', HTMLInputElement);
  const line = element('demo-line', SVGPathElement);
  const dot = element('demo-dot', HTMLElement);
  const x = (damage: number) => ((damage - LOW) / (HIGH - LOW)) * 100;
  const y = (ms: number) => 100 - (ms / TOP_MS) * 100;

  let path = '';
  for (let damage = LOW; damage <= HIGH; damage += 0.25) {
    const top = String(y(attack(carbine, RANGE, damage).killMs));
    path += path === '' ? `M0 ${top}` : `H${String(x(damage))}V${top}`;
  }
  line.setAttribute('d', path);

  const show = () => {
    const damage = slider.valueAsNumber;
    const { killMs, shotTimes } = attack(carbine, RANGE, damage);
    element('damage-value', HTMLElement).textContent = String(damage);
    element('demo-ms', HTMLElement).textContent = String(Math.round(killMs));
    element('demo-shots', HTMLElement).textContent =
      shotTimes.length === 1 ? '1 shot' : `${String(shotTimes.length)} shots`;
    dot.style.left = `${String(x(damage))}%`;
    dot.style.top = `${String(y(killMs))}%`;

    const rounds = element('demo-rounds', HTMLElement);
    while (rounds.childElementCount > shotTimes.length) rounds.lastElementChild?.remove();
    while (rounds.childElementCount < shotTimes.length) {
      rounds.append(document.createElement('i'));
    }
  };
  slider.addEventListener('input', show);
  show();
}
