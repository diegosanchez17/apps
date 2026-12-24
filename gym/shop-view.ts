// The «Tienda» view, as a shop window: a pill per family and, under them, the things of the chosen one, with previews
// that look like the real thing. Tapping an item opens its sheet: a big preview, and buying or using it from there.
// The balance is in the top bar (main.ts), which says how coins are earned.

import { coinArt, coinMini } from './coin-art';
import { escapeHtml } from '../shared/html';
import { icon, type IconName } from '../shared/icons';
import { sample, type CelebrationStyle } from './celebrate';
import { DEFAULT_CHARACTER } from './character';
import { characterSvg } from './character-art';
import { itemSvg } from './character-items';
import type { GymData } from './data';
import { minimiOf } from './held';
import { homeThumb } from './home-art';
import { homeOf, type HomeId } from './homes';
import { MASCOTS } from './mascots';
import { petSvg } from './pet-art';
import type { PetId } from './pets';
import { closeSheet, openSheet } from './sheet';
import { balance, buy, COIN_RULES, MAX_COINS, owns, shopFamily, shopItem, type CoinReason, type ShopItem, type ShopKind } from './shop';

const FAMILIES: { kind: ShopKind; title: string; note: string }[] = [
  { kind: 'home', title: 'Casas', note: 'Donde vive tu Minimi' },
  { kind: 'pet', title: 'Mascotas', note: 'Viven con tu Minimi' },
  { kind: 'item', title: 'Objetos', note: 'Para la mano de tu Minimi' },
  { kind: 'theme', title: 'Temas', note: 'El fondo de toda la app' },
  { kind: 'celebration', title: 'Celebraciones', note: 'Lo que sale al terminar el entreno' },
  { kind: 'palette', title: 'Paletas', note: 'Colores nuevos para tus días' },
];
const KIND_NAME: Record<ShopKind, string> = { theme: 'Tema', celebration: 'Celebración', palette: 'Paleta', home: 'Casa', pet: 'Mascota', item: 'Objeto' };
// «Tuya» or «tuyo», as the name of its family asks.
export const yours = (kind: ShopKind): string => (kind === 'theme' || kind === 'item' ? 'tuyo' : 'tuya');

// What each theme looks like, for its preview (the real colours live in gym.css). `accent`: the colour its day card
// takes. `image`: the theme's own background tile (public/gym/mascots/), set inline so the relative URL resolves
// from the page in dev and in the build.
const THEME_PREVIEW: Record<string, { bg: string; surface: string; text: string; accent: string; image?: string }> = {
  sand: { bg: '#fbf5ea', surface: '#f1e6d2', text: '#2b2118', accent: '#cd3b3b' },
  forest: { bg: '#f3f8f2', surface: '#e3eee2', text: '#16261b', accent: '#2f855a' },
  midnight: { bg: '#0b1020', surface: '#151b30', text: '#e6e9f5', accent: '#6d7cf2' },
  lavender: { bg: '#f8f5fd', surface: '#ece5f8', text: '#221a33', accent: '#8b5cf6' },
  peach: { bg: '#fff6f0', surface: '#fbe5d8', text: '#2e1d14', accent: '#f97316' },
  carbon: { bg: '#000000', surface: '#161616', text: '#f2f2f2', accent: '#cd3b3b' },
  abyss: { bg: '#04161a', surface: '#0b252b', text: '#e3f4f4', accent: '#14b8a6' },
  vino: { bg: '#1c0a10', surface: '#2e121b', text: '#f7e6ea', accent: '#e11d48' },
  kawaii: { bg: '#fff2f8', surface: '#ffdcec', text: '#3a1426', accent: '#e8559a', image: 'hello-kitty-bg.png' },
  trainer: { bg: '#0f1d45', surface: '#1b2e66', text: '#f4f6ff', accent: '#ffcb05', image: 'pokemon-bg.png' },
};

const coins = (n: number): string => `${n} ${n === 1 ? 'moneda' : 'monedas'}`;
const price = (n: number): string => `<span class="sh-price">${coinMini()}${n}</span>`;

// A phone in miniature for a theme, the day's colours as chips for a palette, the animation's still for a celebration,
// the room itself for a home, the animal for a pet, the object alone.
function preview(item: ShopItem): string {
  switch (item.kind) {
    case 'palette':
      return `<span class="sh-days">${item.colors!.map((color) => `<i style="--c:${color}"></i>`).join('')}</span>`;
    case 'theme': {
      const t = THEME_PREVIEW[item.id];
      const image = t.image ? `;background-image:url(mascots/${t.image});background-size:160px 208px;background-position:center` : '';
      return `<span class="sh-phone" style="--t-bg:${t.bg};--t-surface:${t.surface};--t-text:${t.text};--t-accent:${t.accent}${image}">
        <i class="sh-phone-bar"></i><i class="sh-phone-hero"></i><i></i><i></i><i class="sh-phone-short"></i></span>`;
    }
    case 'celebration':
      return `<img class="sh-sample" src="${sample(item.id as CelebrationStyle)}" alt="" width="88" height="56">`;
    case 'home':
      return homeThumb(item.id as HomeId);
    case 'pet':
      return petSvg(item.id as PetId);
    case 'item':
      return itemSvg(item.id);
  }
}

// Under the name: «Tuya» (or «Tuyo») once owned, else its price and how far away it is while it cannot be paid yet.
function tag(data: GymData, item: ShopItem): string {
  if (owns(data, item.id)) return `<span class="sh-own">${icon('check')}${yours(item.kind) === 'tuyo' ? 'Tuyo' : 'Tuya'}</span>`;
  const missing = item.price - balance(data);
  return `<span class="sh-cost">${price(item.price)}${missing > 0 ? ` <span class="sh-missing">te ${missing === 1 ? 'falta' : 'faltan'} ${missing}</span>` : ''}</span>`;
}

function card(data: GymData, item: ShopItem): string {
  const state = owns(data, item.id) ? 'is-owned' : balance(data) >= item.price ? 'is-ready' : 'is-short';
  return `
    <li><button type="button" class="sh-card ${state} sh-kind-${item.kind}" data-action="shop-item" data-id="${item.id}"
        aria-label="${escapeHtml(item.name)}, ${owns(data, item.id) ? yours(item.kind) : coins(item.price) + (balance(data) < item.price ? `, te faltan ${item.price - balance(data)}` : '')}">
      <span class="sh-preview">${preview(item)}</span>
      <span class="sh-name">${escapeHtml(item.name)}</span>
      ${tag(data, item)}
    </button></li>`;
}

export function renderShop(data: GymData, family: ShopKind): string {
  const pills = FAMILIES.map(({ kind, title }) =>
    `<button type="button" class="day-tab ${kind === family ? 'active' : ''}" data-shop-family="${kind}" aria-pressed="${kind === family}">${title}</button>`).join('');
  return `
    <div class="shop">
      <div class="days rt-days sh-families" role="group" aria-label="Qué quieres ver">${pills}</div>
      <div class="sh-lead"><p class="sh-note">${FAMILIES.find(({ kind }) => kind === family)!.note}</p>${MASCOTS}</div>
      <ul class="sh-grid">${shopFamily(family).map((item) => card(data, item)).join('')}</ul>
    </div>`;
}

// «¿Cómo se ganan?»: the coin rules, each with its icon and what it pays.
const RULE_ICON: Record<CoinReason, IconName> = { workout: 'dumbbell', block: 'ball', record: 'trophy', week: 'calendar' };

export function openEarnSheet(): void {
  openSheet(`
    <div class="sheet-grab" aria-hidden="true"></div>
    <button type="button" class="md-sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
    <div class="sh-earn-sheet">
      <span class="sh-earn-hero" aria-hidden="true">${coinArt()}</span>
      <h2 id="sheet-title" class="sh-earn-title">Cómo se ganan</h2>
      <p class="sh-earn-sub">Hasta ${MAX_COINS} monedas por entreno</p>
      <ul class="sh-earn">
        ${COIN_RULES.map((rule) => `
          <li>
            <span class="sh-earn-icon">${icon(RULE_ICON[rule.reason])}</span>
            <span class="sh-earn-label">${rule.label}</span>
            <b class="sh-earn-coins">+${rule.coins}${coinMini()}</b>
          </li>`).join('')}
      </ul>
    </div>`);
}

// In its sheet, a home comes with one's own Minimi already in it, a pet is at home with it, and an object is in its hand.
function largePreview(data: GymData, item: ShopItem): string {
  if (item.kind !== 'home' && item.kind !== 'pet' && item.kind !== 'item') return preview(item);
  const minimi = minimiOf(data) ?? DEFAULT_CHARACTER;
  // Closer, from the waist up: the object is what is being bought.
  if (item.kind === 'item') return homeThumb(homeOf(data)) + characterSvg({ ...minimi, item: item.id }, { view: '46 76 108 94', className: 'sh-holder' });
  const tenant = characterSvg(minimi, { view: '40 82 120 174', className: 'sh-tenant', shake: false });
  return item.kind === 'home' ? preview(item) + tenant : homeThumb(homeOf(data)) + tenant + petSvg(item.id as PetId, 'hm-pet');
}

export interface ItemSheetActions {
  bought(item: ShopItem): void;      // Persist, re-render, say so.
  use(item: ShopItem): void;         // Put it on (a palette: off to Rutinas, where its colours are).
  tryIt(item: ShopItem): void;       // Play a celebration as it would really run.
  inUse(item: ShopItem): boolean;    // The theme or celebration on right now.
}

// An item's sheet: the big preview, what it is, and what can be done with it now.
export function openItemSheet(data: GymData, id: string, actions: ItemSheetActions): void {
  const item = shopItem(id);
  if (!item) return;
  const have = balance(data);
  const owned = owns(data, item.id);

  let main: string;
  if (owned) {
    main = actions.inUse(item)
      ? `<button type="button" class="btn sh-main" disabled>${icon('check')} ${item.kind === 'pet' ? 'En casa' : item.kind === 'item' ? 'En la mano' : 'En uso'}</button>`
      : `<button type="button" class="btn btn-primary sh-main" data-sheet-action="use">${item.kind === 'palette' ? 'Usar en Rutinas' : item.kind === 'pet' ? 'Llevar a casa' : item.kind === 'item' ? 'Coger' : 'Usar'}</button>`;
  } else if (have >= item.price) {
    main = `<button type="button" class="btn btn-primary sh-main is-buy" data-sheet-action="buy">Comprar ${price(item.price)}</button>`;
  } else {
    main = `<button type="button" class="btn sh-main is-short" disabled style="--have:${Math.round((have / item.price) * 100)}%">Te faltan ${coins(item.price - have)}</button>`;
  }
  const note = owned ? `Es ${yours(item.kind)}.` : have >= item.price ? `Te quedarán ${coins(have - item.price)}.` : `Tienes ${coins(have)}.`;

  openSheet(`
    <div class="sheet-grab" aria-hidden="true"></div>
    <button type="button" class="md-sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
    <div class="sh-sheet sh-kind-${item.kind}">
      ${item.kind === 'celebration'
        // A celebration plays when its picture is tapped.
        ? `<button type="button" class="sh-preview sh-preview-lg sh-try" data-sheet-action="try" aria-label="Probar ${escapeHtml(item.name)}">${preview(item)}<span class="sh-try-hint">Toca para verla</span></button>`
        : `<div class="sh-preview sh-preview-lg">${largePreview(data, item)}</div>`}
      <p class="sh-sheet-kind">${KIND_NAME[item.kind]}</p>
      <h2 id="sheet-title" class="sh-sheet-title">${escapeHtml(item.name)}</h2>
      <p class="sh-sheet-note">${FAMILIES.find((family) => family.kind === item.kind)!.note} · ${note}</p>
      ${main}
    </div>`, {
    setup(body) {
      body.addEventListener('click', (event) => {
        const button = (event.target as HTMLElement).closest<HTMLElement>('[data-sheet-action]');
        if (!button) return;
        const what = button.dataset.sheetAction;
        if (what === 'try') { actions.tryIt(item); return; }
        closeSheet();
        if (what === 'buy' && buy(data, item.id)) actions.bought(item);
        else if (what === 'use') actions.use(item);
      });
    },
    initialFocus: (body) => body.querySelector<HTMLElement>('.sh-main:not(:disabled)'),
    returnFocus: () => document.querySelector<HTMLElement>(`[data-action="shop-item"][data-id="${id}"]`),
  });
}
