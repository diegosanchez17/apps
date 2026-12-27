// What the app says when a workout is done: a pat on the back, picked at random so it does not get old.

import './cheers.css';
import { beersArt } from './beer-art';
import { paintFor } from '../shared/color';
import { prefersReducedMotion } from '../shared/motion';

export interface Cheer { title: string; detail: string }

export const CHEERS: readonly Cheer[] = [
  { title: '¡Enhorabuena, máquina!', detail: 'Tómate una cervecita, que te la mereces… ¡o dos!' },
  { title: '¡Entreno hecho!', detail: 'Hoy la cerveza sabe mejor. Palabra.' },
  { title: '¡Qué bestia!', detail: 'Una caña fresquita y a presumir.' },
  { title: '¡Lo has petado!', detail: 'Ahora toca cervecita. Te la has ganado a pulso.' },
  { title: '¡Bravo!', detail: 'Hidrátate… con lúpulo, que también cuenta.' },
  { title: '¡Cumplido!', detail: 'Ni una excusa hoy. Brinda con una cerveza… ¡o con dos!' },
  { title: '¡Así se hace!', detail: 'El bar y una cerveza te esperan. Disfruta.' },
];

export function pickCheer(random: () => number = Math.random): Cheer {
  return CHEERS[Math.min(CHEERS.length - 1, Math.floor(random() * CHEERS.length))];
}

// ---------- On screen ----------

const AUTO_CLOSE_MS = 7000;
let open: (() => void) | undefined;

// A big card in the middle of the screen, in the day's colour, under the fireworks. Tap anywhere, «¡Salud!» or
// Escape closes it; on its own it goes after a few seconds. `extra`: a second button, for what can come next; with it the
// card waits to be closed, so that it does not go just as the button is about to be tapped.
export function showCheer(cheer: Cheer, color: string, extra?: { label: string; run: () => void }): void {
  open?.();
  const paint = paintFor(color);
  const previousFocus = document.activeElement as HTMLElement | null;
  const overlay = document.createElement('div');
  overlay.className = 'cheer';
  overlay.style.setProperty('--cheer', color);
  overlay.style.setProperty('--cheer-on', paint.on);
  overlay.innerHTML = `
    <div class="cheer-card" role="alertdialog" aria-modal="true" aria-labelledby="cheer-title" aria-describedby="cheer-detail">
      ${beersArt()}
      <h2 id="cheer-title"></h2>
      <p id="cheer-detail"></p>
      ${extra ? '<button type="button" class="cheer-ok cheer-extra"></button>' : ''}
      <button type="button" class="cheer-ok${extra ? ' is-second' : ''}" data-cheer-ok>¡Salud!</button>
    </div>`;
  overlay.querySelector('h2')!.textContent = cheer.title;
  overlay.querySelector('p')!.textContent = cheer.detail;

  const close = (): void => {
    if (overlay.classList.contains('leaving')) return;
    open = undefined;
    window.clearTimeout(timer);
    document.removeEventListener('keydown', onKey);
    overlay.classList.add('leaving');
    const done = () => overlay.remove();
    if (prefersReducedMotion()) done();
    else overlay.addEventListener('animationend', done, { once: true });
    if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
  };
  const more = overlay.querySelector<HTMLButtonElement>('.cheer-extra');
  if (more) more.textContent = extra!.label;
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === 'Enter' && more && document.activeElement === more) return;
    if (event.key === 'Escape' || event.key === 'Enter') { event.preventDefault(); close(); }
  };
  overlay.addEventListener('click', (event) => {
    if (overlay.classList.contains('leaving')) return;
    close();
    if (more && event.target === more) extra!.run();
  });
  document.addEventListener('keydown', onKey);
  const timer = extra ? undefined : window.setTimeout(close, AUTO_CLOSE_MS);
  open = close;

  document.body.appendChild(overlay);
  overlay.querySelector<HTMLButtonElement>('[data-cheer-ok]')!.focus({ preventScroll: true });
}
