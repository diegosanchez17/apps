// The «Minimi» view: the person's character at home, its name and level, its outfits and the last medals. Touching the
// Minimi opens its editor; the coins, which lead to «Tienda», and «Ajustes» stand over the house.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { homeFigure, saysClass } from './at-home';
import { coinMini } from './coin-art';
import { DEFAULT_CHARACTER } from './character';
import { characterSvg } from './character-art';
import type { GymData } from './data';
import { homeSvg } from './home-art';
import { isBedtime, meFrom } from './plaza';
import { minimiOf } from './held';
import { MAX_OUTFITS, wear, wornIndex } from './outfits';
import { homeOf } from './homes';
import { levelFor } from './level';
import { petSvg } from './pet-art';
import { petName, petOf } from './pets';
import { MEDAL_GROUPS, medalsFor, type Medal } from './achievements';
import { medalSvg } from './medal-art';
import { balance } from './shop';

// The top of the profile: its whole house with the Minimi in the middle and, under it, who it is.

// Beside the Minimi, by day: a touch and it jumps (main.ts).
function petButton(data: GymData, now: number): string {
  const pet = petOf(data);
  return pet && !isBedtime(now) ? `<button type="button" class="hm-pet pf-pet" data-action="pet" aria-label="Acariciar a tu mascota: ${petName(pet).toLowerCase()}">${petSvg(pet)}</button>` : '';
}

// What it says. With nothing to say, nothing hangs over the house: the phrase is written from the strip under it.
export function saysButton(data: GymData, now = Date.now()): string {
  const { status } = data;
  return status ? `<button type="button" class="${saysClass(now)}" data-action="status" aria-label="Tu frase: ${escapeHtml(status)}. Cambiarla">${escapeHtml(status)}</button>` : '';
}

export const sayLabel = (data: GymData): string => (data.status ? 'Cambiar tu frase' : 'Escribir tu frase');

export function profileHead(data: GymData, now = Date.now()): string {
  const name = data.characterName;
  const { level, rank, done, needed } = levelFor(data.sessions.length);
  const left = needed - done;
  const home = homeOf(data);
  const coins = balance(data);
  // With no workout yet there is nothing to be sad about, only a first day ahead.
  const special = data.sessions.length || isBedtime(now) ? homeFigure(meFrom(data, now), now, home, 'pf-guy') : undefined;
  const figure = special ?? characterSvg(minimiOf(data) ?? DEFAULT_CHARACTER, { view: '58 86 84 168', className: 'pf-guy hm-calm', stature: 0.5 });
  // Over the house, only what it says.
  return `
    <section class="pf-room" aria-label="Tu Minimi">
    <div class="pf-stage">
      ${homeSvg(home, isBedtime(now))}
      <button type="button" class="pf-me" data-character aria-label="${data.character || data.characterName ? 'Editar tu Minimi' : 'Crear tu Minimi'}">
        <span class="pf-shadow" aria-hidden="true"></span>
        ${figure}
      </button>
      ${petButton(data, now)}${saysButton(data, now)}
    </div>
      <button type="button" class="pill pf-coins" data-action="open" data-view="shop" aria-label="Tienda. Tienes ${coins} ${coins === 1 ? 'moneda' : 'monedas'}">${coinMini()}${coins}</button>
      <button type="button" class="ic pf-gear" data-action="open" data-view="settings" aria-label="Ajustes">${icon('gear')}</button>
    </section>
    <div class="pf-id blk">
      <p class="pf-plate" style="--digits:${String(level).length}"><small>Nivel</small> <b class="x">${level}</b></p>
      <div class="pf-who">
        <div class="pf-title">
          ${name ? `<h2 class="pf-name x" style="--len:${[...name].length}">${escapeHtml(name)}</h2>`
    : data.character ? '<button type="button" class="pf-call" data-character="name">Ponle nombre</button>' : ''}
          <span class="pf-rank">${rank}</span>
        </div>
        <div class="pf-bar" style="--done:${done / needed}" aria-hidden="true"><i></i></div>
        <p class="pf-next">${left} ${left === 1 ? 'entreno' : 'entrenos'} para el ${level + 1}</p>
      </div>
      ${data.character || data.characterName ? `<button type="button" class="ic pf-say" data-action="status" aria-label="${sayLabel(data)}">${icon('say')}</button>` : ''}
    </div>
    ${data.character || data.characterName ? '' : '<button type="button" class="go pf-create" data-character>Crea tu Minimi</button>'}`;
}

// The outfits: a touch puts one on, the dashed box saves the one it wears. `isEditing`: a touch deletes them instead.
export function renderOutfits(data: GymData, isEditing = false): string {
  const { character, outfits = [] } = data;
  if (!character) return '';
  const worn = wornIndex(outfits, character);
  const items = outfits.map((outfit, i) => {
    const figure = characterSvg(wear(character, outfit), { view: '58 80 84 176', season: false });
    return `
        <li>${isEditing
    ? `<button type="button" class="of-item" data-action="outfit-delete" data-i="${i}" aria-label="Borrar el conjunto ${i + 1}">${figure}<i>${icon('trash')}</i></button>`
    : `<button type="button" class="of-item" data-action="outfit" data-i="${i}" aria-pressed="${i === worn}" aria-label="Conjunto ${i + 1}">${figure}</button>`}</li>`;
  }).join('');
  const add = isEditing || outfits.length >= MAX_OUTFITS ? '' : `
        <li><button type="button" class="of-item of-add" data-action="outfit-save" aria-label="Guardar lo que lleva como conjunto">${icon('plus')}</button></li>`;
  return `
    <section class="outfits blk" aria-labelledby="of-title">
      <div class="of-head"><h2 id="of-title">Conjuntos</h2>${outfits.length
    ? `<button type="button" class="ic" data-action="outfit-edit" aria-label="${isEditing ? 'Terminar de borrar' : 'Borrar conjuntos'}">${icon(isEditing ? 'check' : 'trash')}</button>` : ''}</div>
      <ul class="of-list">${items}${add}${outfits.length ? '' : `
        <li class="of-hint">Guarda la ropa que lleva puesta y cámbiasela con un toque.</li>`}
      </ul>
    </section>`;
}

const ONE_DECIMAL = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
const LONG_DATE = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

// «23/50», «7,2/10 t»: how far a locked medal is.
export function medalProgress(medal: Medal): string {
  const have = medal.unit === 't' ? ONE_DECIMAL.format(Math.floor(medal.have * 10) / 10) : String(Math.floor(medal.have));
  return `${have}/${medal.need}${medal.unit ? ` ${medal.unit}` : ''}`;
}

// The medal grid cell: the drawing (with a dot while not looked at), the title and, when locked, how far along.
function medalItem(medal: Medal, seen: ReadonlySet<string>, i: number): string {
  return `
      <button type="button" class="md-item${medal.unlocked ? '' : ' is-locked'}" data-medal="${medal.id}" style="--i:${i}"
              aria-label="${escapeHtml(medal.title)}${medal.unlocked ? '' : `, bloqueada, ${medalProgress(medal)}`}">
        <span class="md-art">${medalSvg(medal)}${medal.unlocked && !seen.has(medal.id) ? '<i class="md-new" aria-hidden="true"></i>' : ''}</span>
        <span class="md-title">${escapeHtml(medal.title)}</span>
        ${medal.unlocked ? '' : `<span class="md-progress">${medalProgress(medal)}</span>`}
      </button>`;
}

// What the profile shows: the last three earned (dated ones newest first, then the undated ones) and the locked
// one closest to done (the smaller goal on a tie).
export function medalPreview(medals: readonly Medal[]): { recent: Medal[]; next?: Medal } {
  const stamp = (medal: Medal): number => (medal.at ? Date.parse(medal.at) : -Infinity);
  const recent = medals.filter((medal) => medal.unlocked).sort((a, b) => stamp(b) - stamp(a)).slice(0, 3);
  const share = (medal: Medal): number => medal.have / medal.need;
  const next = medals.filter((medal) => !medal.unlocked)
    .sort((a, b) => share(b) - share(a) || a.need - b.need)[0];
  return { recent, next };
}

const counter = (earned: number, total: number): string => `
      <div class="trophies-bar" aria-hidden="true"><i style="--done:${earned / total}"></i></div>`;

export function renderProfile(data: GymData, seen: ReadonlySet<string>, now = Date.now(), isEditingOutfits = false): string {
  const medals = medalsFor(data);
  const earned = medals.filter((medal) => medal.unlocked).length;
  const unseen = medals.some((medal) => medal.unlocked && !seen.has(medal.id));
  const { recent, next } = medalPreview(medals);
  const shown = [...recent, ...(next ? [next] : [])];
  return `
    ${profileHead(data, now)}
    ${renderOutfits(data, isEditingOutfits)}
    <button type="button" class="trophies-card blk" data-action="open" data-view="medals" aria-label="Logros: ${earned} de ${medals.length}${unseen ? ', hay nuevos' : ''}">
      <span class="trophies-head"><b>Logros</b><span>${earned} de ${medals.length}${icon('chevron')}</span></span>
      <span class="trophies-peek" aria-hidden="true">
        ${shown.map((medal) => `
        <span class="md-peek${medal.unlocked ? '' : ' is-locked'}">
          <span class="md-art">${medalSvg(medal)}${medal.unlocked && !seen.has(medal.id) ? '<i class="md-new"></i>' : ''}</span>
          <span class="md-title">${escapeHtml(medal.title)}</span>
          ${medal.unlocked ? '' : `<span class="md-progress">${medalProgress(medal)}</span>`}
        </span>`).join('')}
      </span>
    </button>`;
}

// «Logros», a level below the profile: every medal by group.
export function renderMedals(data: GymData, seen: ReadonlySet<string>): string {
  const medals = medalsFor(data);
  const earned = medals.filter((medal) => medal.unlocked).length;
  const groups = MEDAL_GROUPS.map((group, g) => {
    const items = medals.filter((medal) => medal.group === group.id).map((medal, i) => medalItem(medal, seen, g * 3 + i)).join('');
    return `<h3 class="md-group">${group.label}</h3><div class="md-grid blk">${items}</div>`;
  }).join('');
  return `
    <section class="trophies" aria-label="Logros">
      <div class="trophies-head"><span>${earned} de ${medals.length} conseguidas</span></div>
      ${counter(earned, medals.length)}
      ${groups}
    </section>`;
}

// The sheet a medal opens: big, with what it means and when it was earned, or what is left.
export function medalSheet(medal: Medal): string {
  const when = medal.unlocked
    ? medal.at ? `Conseguida el ${LONG_DATE.format(new Date(medal.at))}` : 'Conseguida'
    : `Llevas ${medalProgress(medal)}`;
  const tier = ['Bronce', 'Plata', 'Oro'][medal.tier - 1];
  return `
    <div class="sheet-grab" aria-hidden="true"></div>
    <button type="button" class="md-sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
    <div class="md-sheet${medal.unlocked ? '' : ' is-locked'}">
      <div class="md-sheet-art">${medalSvg(medal, { size: 'lg', fresh: medal.unlocked })}</div>
      <p class="md-sheet-tier">${medal.unlocked ? tier : 'Bloqueada'}</p>
      <h2 id="sheet-title" class="md-sheet-title">${escapeHtml(medal.title)}</h2>
      <p class="md-sheet-detail">${escapeHtml(medal.detail)}</p>
      <p class="md-sheet-when">${when}</p>
    </div>`;
}

// The face of the character, the icon of «Minimi» in the tab bar.
export function navAvatar(data: GymData): string {
  return characterSvg(data.character ?? DEFAULT_CHARACTER, { view: '71 88 58 58', shake: false, print: false, className: 'nav-face' });
}
