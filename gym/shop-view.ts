// The «Tienda» view: the balance, then each family of items with a preview and its price.
// Buying asks first in the bottom sheet; what you own shows «Tuyo» and a way to use it.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { sample, type CelebrationStyle } from './celebrate';
import type { GymData } from './data';
import { MASCOTS } from './mascots';
import { closeSheet, openSheet } from './sheet';
import { balance, buy, COIN_RULES, owns, shopFamily, shopItem, type ShopItem, type ShopKind } from './shop';

const FAMILIES: { kind: ShopKind; title: string; note: string }[] = [
  { kind: 'palette', title: 'Paletas', note: 'Colores nuevos para tus días en Rutinas' },
  { kind: 'celebration', title: 'Celebraciones', note: 'Lo que sale al terminar el entreno' },
  { kind: 'theme', title: 'Temas', note: 'El fondo de toda la app' },
];

// What each theme looks like, for its preview card (the real colours live in gym.css).
// `image`: the theme's own background tile (public/gym/mascots/), shown behind the preview. Set inline, not through
// a custom property, so the relative URL resolves from the page in dev and in the build.
const THEME_PREVIEW: Record<string, { bg: string; surface: string; text: string; image?: string }> = {
  sand: { bg: '#fbf5ea', surface: '#f1e6d2', text: '#2b2118' },
  forest: { bg: '#f3f8f2', surface: '#e3eee2', text: '#16261b' },
  midnight: { bg: '#0b1020', surface: '#151b30', text: '#e6e9f5' },
  lavender: { bg: '#f8f5fd', surface: '#ece5f8', text: '#221a33' },
  peach: { bg: '#fff6f0', surface: '#fbe5d8', text: '#2e1d14' },
  carbon: { bg: '#000000', surface: '#161616', text: '#f2f2f2' },
  abyss: { bg: '#04161a', surface: '#0b252b', text: '#e3f4f4' },
  vino: { bg: '#1c0a10', surface: '#2e121b', text: '#f7e6ea' },
  kawaii: { bg: '#fff2f8', surface: '#ffdcec', text: '#3a1426', image: 'hello-kitty-bg.png' },
  trainer: { bg: '#0f1d45', surface: '#1b2e66', text: '#ffcb05', image: 'pokemon-bg.png' },
};

const coins = (n: number): string => `${n} ${n === 1 ? 'moneda' : 'monedas'}`;

function preview(item: ShopItem): string {
  switch (item.kind) {
    case 'palette':
      return `<span class="sh-swatches">${item.colors!.map((color) => `<i style="--c:${color}"></i>`).join('')}</span>`;
    case 'theme': {
      const t = THEME_PREVIEW[item.id];
      const image = t.image ? `;background-image:url(mascots/${t.image});background-size:200px 260px;background-position:center` : '';
      return `<span class="sh-theme" style="--t-bg:${t.bg};--t-surface:${t.surface};--t-text:${t.text}${image}"><i></i><i></i><i></i></span>`;
    }
    case 'celebration':
      return `<button type="button" class="sh-try" data-action="shop-try" data-id="${item.id}" aria-label="Probar ${escapeHtml(item.name)}">
        <img class="sh-sample" src="${sample(item.id as CelebrationStyle)}" alt="" width="88" height="56"><span>Probar</span></button>`;
  }
}

function action(data: GymData, item: ShopItem): string {
  if (owns(data, item.id)) {
    return `<span class="sh-owned">${icon('check')} Tuyo</span>
      <button type="button" class="btn sh-use" data-action="shop-use" data-id="${item.id}">Usar</button>`;
  }
  const have = balance(data);
  const missing = item.price - have;
  // Not enough yet: reddish, with how far you are («3 / 10») filling the button from the left.
  if (missing > 0) {
    return `<button type="button" class="btn sh-buy is-short" disabled style="--have:${Math.round((have / item.price) * 100)}%"
      aria-label="Te faltan ${coins(missing)}: tienes ${have} de ${item.price}">
      <span>Te faltan ${missing}</span><small>${have} / ${item.price}</small></button>`;
  }
  return `<button type="button" class="btn sh-buy is-ready" data-action="shop-buy" data-id="${item.id}">${icon('coin')} Comprar · ${item.price}</button>`;
}

export function renderShop(data: GymData): string {
  const families = FAMILIES.map((family) => `
    <section class="st-section" aria-labelledby="sh-${family.kind}">
      <h2 class="st-title" id="sh-${family.kind}">${family.title}</h2>
      <p class="sh-note">${family.note}</p>
      <div class="sh-grid">
        ${shopFamily(family.kind).map((item) => `
          <article class="sh-card ${owns(data, item.id) ? 'is-owned' : ''}">
            <div class="sh-preview">${preview(item)}</div>
            <h3 class="sh-name">${escapeHtml(item.name)}</h3>
            <div class="sh-action">${action(data, item)}</div>
          </article>`).join('')}
      </div>
    </section>`).join('');

  const total = balance(data);
  return `
    <div class="shop">
      <section class="sh-wallet" aria-label="Tu saldo">
        <span class="sh-coin">${icon('coin')}</span>
        <div>
          <strong class="sh-balance">${total}</strong>
          <span class="sh-balance-label">${total === 1 ? 'moneda' : 'monedas'}</span>
        </div>
        ${MASCOTS}
      </section>
      <section class="st-section" aria-labelledby="sh-earn">
        <h2 class="st-title" id="sh-earn">Cómo se ganan</h2>
        <ul class="sh-earn">
          ${COIN_RULES.map((rule) => `<li><b>+${rule.coins}</b><span>${rule.label}</span></li>`).join('')}
        </ul>
      </section>
      ${families}
    </div>`;
}

// «¿Comprar Neón por 15?» in the sheet; `onBought` persists and re-renders.
export function openBuySheet(data: GymData, id: string, onBought: (item: ShopItem) => void): void {
  const item = shopItem(id);
  if (!item) return;
  openSheet(`
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head"><h2 id="sheet-title">¿Comprar ${escapeHtml(item.name)}?</h2></div>
    <p class="sh-confirm">Cuesta ${coins(item.price)}. Te quedarán ${coins(balance(data) - item.price)}.</p>
    <div class="sh-confirm-actions">
      <button type="button" class="btn" data-sheet-action="cancel">Cancelar</button>
      <button type="button" class="btn btn-primary" data-sheet-action="buy">${icon('coin')} Comprar · ${item.price}</button>
    </div>`, {
    setup(body) {
      body.addEventListener('click', (event) => {
        const button = (event.target as HTMLElement).closest<HTMLElement>('[data-sheet-action]');
        if (!button) return;
        if (button.dataset.sheetAction === 'buy' && buy(data, id)) onBought(item);
        closeSheet();
      });
    },
    initialFocus: (body) => body.querySelector<HTMLElement>('[data-sheet-action="buy"]'),
    // After buying, the card's «Comprar» is gone: focus goes to its new «Usar», else back to the price button.
    returnFocus: () => document.querySelector<HTMLElement>(`[data-action="shop-use"][data-id="${id}"], [data-action="shop-buy"][data-id="${id}"]`),
  });
}
