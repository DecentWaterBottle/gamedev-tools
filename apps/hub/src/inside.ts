import { element } from './page.ts';

/** Buttons that switch between screenshots of the tools. */
export function startInside() {
  const buttons = [...document.querySelectorAll<HTMLButtonElement>('[data-shot]')];
  const link = element('shot-link', HTMLAnchorElement);
  for (const button of buttons) {
    button.addEventListener('click', () => {
      for (const other of buttons) {
        const tool = other.dataset.shot ?? '';
        const chosen = other === button;
        other.setAttribute('aria-pressed', String(chosen));
        element(`shot-${tool}`, HTMLElement).hidden = !chosen;
        if (!chosen) continue;
        link.href = `/${tool}/`;
        link.textContent = `Open ${other.querySelector('b')?.textContent ?? ''}`;
      }
    });
  }
}
