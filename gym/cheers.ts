// What the app says when a workout is done: a pat on the back, picked at random so it does not get old.

import './cheers.css';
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

// Two glass mugs of lager that swing in and clink (twice: «¡o dos!»). One mug is drawn; the right one is its mirror,
// so the same swing makes them meet in the middle. Ids are fixed: only one cheer is on screen at a time.
const MUG = `
  <path class="mug-handle" d="M44 60h-9a13 13 0 0 0-13 13v22a13 13 0 0 0 13 13h9"/>
  <path class="mug-handle-shine" d="M44 60h-9a13 13 0 0 0-13 13v22a13 13 0 0 0 13 13h9"/>
  <path class="mug-glass" d="M40 42h52v74a8 8 0 0 1-8 8H48a8 8 0 0 1-8-8z"/>
  <path class="mug-beer" d="M45 52h42v62a5 5 0 0 1-5 5H50a5 5 0 0 1-5-5z" fill="url(#beer-fill)"/>
  <g class="mug-bubbles">
    <circle cx="54" cy="108" r="1.6"/><circle cx="66" cy="112" r="1.2"/><circle cx="76" cy="104" r="1.8"/>
    <circle cx="60" cy="96" r="1.1"/><circle cx="81" cy="114" r="1.3"/>
  </g>
  <path class="mug-ridges" d="M53 58v54M66 58v56M79 58v54"/>
  <path class="mug-foam" d="M38 50c-6 0-7-9 0-10 0-8 9-10 13-5 4-7 15-6 17 0 4-5 14-4 15 3 7-1 10 8 4 11 3 6-3 11-8 8l-3 6c-1 4-6 4-7 0l-1-4H44c-3 3-7 0-6-3z"/>
  <path class="mug-shine" d="M49 58v50"/>
`;

const BEERS = `
  <svg class="cheer-beers" viewBox="0 0 200 140" aria-hidden="true">
    <defs>
      <linearGradient id="beer-fill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#ffd25a"/><stop offset=".55" stop-color="#f4a512"/><stop offset="1" stop-color="#c46a06"/>
      </linearGradient>
    </defs>
    <g class="mug mug-left">${MUG}</g>
    <g transform="translate(200 0) scale(-1 1)"><g class="mug mug-right">${MUG}</g></g>
    <g class="cheer-splash">
      <circle cx="96" cy="30" r="3"/><circle cx="104" cy="26" r="2.4"/><circle cx="100" cy="22" r="2"/>
      <circle cx="90" cy="24" r="1.6"/><circle cx="110" cy="32" r="1.8"/>
    </g>
  </svg>`;

const AUTO_CLOSE_MS = 7000;
let open: (() => void) | undefined;

// A big card in the middle of the screen, in the day's colour, under the fireworks. Tap anywhere, «¡Salud!» or
// Escape closes it; on its own it goes after a few seconds.
export function showCheer(cheer: Cheer, color: string): void {
  open?.();
  const paint = paintFor(color);
  const previousFocus = document.activeElement as HTMLElement | null;
  const overlay = document.createElement('div');
  overlay.className = 'cheer';
  overlay.style.setProperty('--cheer', color);
  overlay.style.setProperty('--cheer-on', paint.on);
  overlay.innerHTML = `
    <div class="cheer-card" role="alertdialog" aria-modal="true" aria-labelledby="cheer-title" aria-describedby="cheer-detail">
      ${BEERS}
      <h2 id="cheer-title"></h2>
      <p id="cheer-detail"></p>
      <button type="button" class="cheer-ok">¡Salud!</button>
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
  const onKey = (event: KeyboardEvent): void => { if (event.key === 'Escape' || event.key === 'Enter') { event.preventDefault(); close(); } };
  overlay.addEventListener('click', close);
  document.addEventListener('keydown', onKey);
  const timer = window.setTimeout(close, AUTO_CLOSE_MS);
  open = close;

  document.body.appendChild(overlay);
  overlay.querySelector<HTMLButtonElement>('.cheer-ok')!.focus({ preventScroll: true });
}
