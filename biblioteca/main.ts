// Mi biblioteca: opens the data, draws the menu and moves between screens.
import '@fontsource-variable/cormorant-garamond/wght.css';
import '@fontsource-variable/raleway/wght.css';
import './biblioteca.css';
import { registerServiceWorker } from '../shared/pwa';
import { prefersReducedMotion } from '../shared/motion';
import { keepStorage } from '../shared/storage';
import { showToast } from '../shared/toast';
import { thisYear } from './data/library';
import * as store from './data/store';
import { completeSynopses } from './data/synopses';
import { watchCovers } from './ui/cover';
import { closeEntrance } from './ui/entrance';
import { icon, type Glyph } from './ui/icons';
import { openBackup } from './views/backup';
import { bookPage, flushReview } from './views/book';
import { catalog } from './views/catalog';
import { favorites } from './views/favorites';
import { home } from './views/home';
import { read } from './views/read';
import { stats } from './views/stats';
import type { View } from './views/view';
import { wishlist } from './views/wishlist';

const root = document.getElementById('app')!;

const NAV: [route: string, label: string, glyph: Glyph, short?: string][] = [
  ['', 'Inicio', 'home'],
  ['biblioteca', 'Biblioteca', 'shelf'],
  ['leidos', 'Leídos', 'book'],
  ['quiero-leer', 'Quiero leer', 'bookmark'],
  ['favoritos', 'Mis favoritos', 'heart', 'Favoritos'],
  ['estadisticas', 'Estadísticas', 'chart'],
];

interface Route { name: string; param: string }
const parse = (hash: string): Route => {
  const [name = '', param = ''] = hash.replace(/^#\/?/, '').split('/');
  try { return { name, param: decodeURIComponent(param) }; } catch { return { name, param: '' }; }
};

function viewOf({ name, param }: Route): View {
  switch (name) {
    case 'biblioteca': return catalog();
    case 'leidos': return read(param);
    case 'quiero-leer': return wishlist();
    case 'favoritos': return favorites();
    case 'estadisticas': return stats();
    case 'libro': return bookPage(param);
    default: return home();
  }
}

let view: View;
let route: Route;
let main: HTMLElement;
const scrolls = new Map<string, number>();
let shownHash = '';
let stale = false;

function drawShell(): void {
  root.innerHTML = `<a class="skip" href="#contenido">Saltar al contenido</a>
    <div class="shell"><nav class="menu" aria-label="Secciones">
      <a class="brand" href="#/" aria-label="Mi biblioteca, inicio"><span>Mi</span><span>biblioteca</span></a>
      <ul>${NAV.map(([name, label, glyph, short]) => `<li><a href="#/${name}" data-route="${name}">${icon(glyph)}<span class="long">${label}</span><span class="short">${short ?? label}</span></a></li>`).join('')}</ul>
      <button type="button" class="menu-backup">${icon('download')}<span><strong>Copia de seguridad</strong><small>Solo en este navegador</small></span></button>
    </nav><main id="contenido" tabindex="-1"></main></div>`;
  main = root.querySelector('main')!;
  root.querySelector('.skip')!.addEventListener('click', (event) => { event.preventDefault(); main.focus(); });
  root.querySelector('.menu-backup')!.addEventListener('click', openBackup);
  main.addEventListener('click', (event) => {
    const target = (event.target as Element).closest<HTMLElement>('[data-action]');
    if (!target) return;
    if (target.dataset.action === 'backup') openBackup();
    else if (target.dataset.action === 'clear-search') clearSearch(target);
    else view.actions?.[target.dataset.action!]?.(target);
  });
}

function clearSearch(button: HTMLElement): void {
  const field = button.closest('label')!.querySelector('input')!;
  field.value = '';
  field.dispatchEvent(new Event('input', { bubbles: true }));
  field.focus();
}

// Draws the screen again keeping what the person has in hand: focus, text being written and loaded covers.
let drawnYear = thisYear();
function render(): void {
  drawnYear = thisYear();
  flushReview();
  stale = false;
  const active = document.activeElement as HTMLInputElement | null;
  const focusKey = active && main.contains(active) ? active.dataset.focus : undefined;
  let caret: [number | null, number | null] | undefined;
  try { caret = active && 'selectionStart' in active ? [active.selectionStart, active.selectionEnd] : undefined; } catch { caret = undefined; }
  const kept = new Map([...main.querySelectorAll<HTMLInputElement>('[data-keep]')].map((field) => [field.dataset.keep!, field.value]));
  const covers = new Map([...main.querySelectorAll<HTMLImageElement>('img.cover')].filter((image) => image.complete).map((image) => [image.src, image]));
  const next = document.createElement('template');
  next.innerHTML = view.html();
  // The same picture already on screen moves over instead of loading (and blinking) again.
  for (const image of next.content.querySelectorAll<HTMLImageElement>('img.cover')) {
    const old = covers.get(new URL(image.getAttribute('src')!, location.href).href);
    if (old) { covers.delete(old.src); image.replaceWith(old); }
  }
  main.replaceChildren(next.content);
  for (const field of main.querySelectorAll<HTMLInputElement>('[data-keep]')) if (kept.has(field.dataset.keep!)) field.value = kept.get(field.dataset.keep!)!;
  if (focusKey) {
    const field = [...main.querySelectorAll<HTMLInputElement>('[data-focus]')].find((element) => element.dataset.focus === focusKey);
    field?.focus({ preventScroll: true });
    try { if (caret && field) field.setSelectionRange(caret[0], caret[1]); } catch { /* Not a text field. */ }
  }
  view.mount?.(main);
  document.title = route.name ? `${view.title} · Mi biblioteca` : 'Mi biblioteca';
}

const writing = (): boolean => document.activeElement instanceof HTMLTextAreaElement && main.contains(document.activeElement);

// ---- Moving between screens ----

let pointerAt = -Infinity;
document.addEventListener('pointerup', () => { pointerAt = performance.now(); }, true);
const coverIn = (id: string): HTMLElement | null => [...main.querySelectorAll<HTMLElement>(`[data-id="${CSS.escape(id)}"] :is(.cover, .spine)`)].find((element) => {
  const box = element.getBoundingClientRect();
  return box.bottom > 0 && box.top < innerHeight;
}) ?? null;

let moves = 0;

function go(): void {
  const move = moves += 1;
  const before = route;
  const next = parse(location.hash);
  scrolls.set(shownHash, scrollY);
  flushReview();
  const change = (): void => {
    route = next;
    shownHash = location.hash;
    view = viewOf(route);
    render();
    for (const link of root.querySelectorAll<HTMLElement>('[data-route]')) {
      if (link.dataset.route === route.name) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    }
    // Leaving a book goes back to the same place of the list; anywhere else starts at the top.
    const sameList = before?.name === route.name && route.name === 'leidos';
    if (!sameList) scrollTo({ top: before?.name === 'libro' ? scrolls.get(location.hash) ?? 0 : 0, behavior: 'instant' });
    if (before && !sameList && !main.contains(document.activeElement)) main.querySelector<HTMLElement>('h1')?.focus({ preventScroll: true });
  };

  // The cover travels between its shelf and its page; only with a click, never with the keyboard.
  const opening = next.name === 'libro';
  const closing = before?.name === 'libro';
  const clicked = performance.now() - pointerAt < 600;
  if (!document.startViewTransition || prefersReducedMotion() || !clicked || opening === closing) { change(); return; }
  const from = opening ? coverIn(next.param) : main.querySelector<HTMLElement>('.niche-cover .cover');
  if (!from) { change(); return; }
  from.style.viewTransitionName = 'portada';
  let to: HTMLElement | null = null;
  const transition = document.startViewTransition(() => {
    from.style.viewTransitionName = '';
    if (move !== moves) return;  // Gone somewhere else in the meantime.
    change();
    to = opening ? main.querySelector<HTMLElement>('.niche-cover .cover') : coverIn(before!.param);
    if (to) to.style.viewTransitionName = 'portada';
  });
  void transition.finished.finally(() => { if (to) to.style.viewTransitionName = ''; });
}

function openApp(): void {
  drawShell();
  history.scrollRestoration = 'manual';
  go();
}

store.onChange((what) => {
  if (what === 'save-failed') { showToast('No se ha podido guardar aquí', 'El navegador no deja guardar datos o está lleno'); return; }
  if (!main) return;
  renderSoon();
});

// Changes from another tab wait while a text is being written.
function renderSoon(): void {
  if (writing()) stale = true;
  else render();
}

document.addEventListener('focusout', () => setTimeout(() => { if (stale && !writing()) render(); }));
document.addEventListener('biblioteca:redraw', render);
window.addEventListener('hashchange', () => {
  if (!main) return;
  // Marks that there is a screen of this app behind, for «Volver».
  if (!history.state?.inside) history.replaceState({ inside: true }, '');
  go();
});
window.addEventListener('pagehide', flushReview);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') flushReview();
  // An app left open since last year: Inicio changes to the new one.
  else if (main && drawnYear !== thisYear()) renderSoon();
});

async function start(): Promise<void> {
  watchCovers();
  // Only when the app opens on Inicio, not on a link to a book or a list.
  const openEntrance = parse(location.hash).name ? () => {} : closeEntrance();
  try {
    await store.open();
    openApp();
  } finally { openEntrance(); }
  void keepStorage();
  setTimeout(() => void completeSynopses(), 1500);
}
window.addEventListener('online', () => void completeSynopses());

registerServiceWorker();
void start();
