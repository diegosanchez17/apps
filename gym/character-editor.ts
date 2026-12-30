// «Tu personaje»: a full-screen layer to make one's own character. The character stays on top; below, one tab per part
// with every option drawn on the person's own character, so each one shows how it would look before choosing it.

import './character.css';
import { icon } from '../shared/icons';
import { animate } from '../shared/motion';
import { DEFAULT_CHARACTER, fixName, isChristmas, isGrapeTime, isNewYear, NAME_LENGTH, ODD_EYE, OPTIONS, TRAITS, type Character, type Option, type Trait } from './character';
import { characterSvg } from './character-art';
import { coversShoes, isDress } from './character-clothes';
import { hasHeadColor } from './character-extras';
import { isSkinHidden, undressed } from './character-skin';
import { hidesEyes, opensEyes } from './character-mood';
import { editorExit } from './editor-exit';
import { homeSvg, homeThumb } from './home-art';
import { HOMES, type HomeId } from './homes';
import { outfitOf, sameOutfit, wear, wornIndex, type Outfit } from './outfits';
import { outfitsHtml } from './outfits-view';
import { petSvg } from './pet-art';
import { PETS, type PetId } from './pets';

export interface CharacterEditorOptions {
  character: Character | undefined;
  name: string | undefined;
  // The room it lives in and the ones it can move to.
  home: HomeId;
  homes: readonly HomeId[];
  // The objects it can hold (held.ts).
  items: readonly string[];
  // The pet at home and the ones it could be.
  pet: PetId | undefined;
  pets: readonly PetId[];
  // Opens with the cursor in the name.
  naming?: boolean;
  outfits: readonly Outfit[];
  // Touching the Minimi, who it is and where it lives; from its clothes at home, what it wears. Without it, everything but
  // the outfits, to make one from nothing.
  part?: 'me' | 'clothes';
  // Without `part`, opens on its clothes.
  tab?: 'ropa';
  // Called by «Listo» when something changed; undefined, still without a character of their own.
  onSave(character: Character | undefined, name: string | undefined, home: HomeId, pet: PetId | undefined, outfits: readonly Outfit[]): void;
  onClose?(): void;
}

// `view` is the part of the drawing each option shows; traits without it are colours, shown as swatches.
const TRAIT: Record<Trait, { label: string; view?: string }> = {
  skin: { label: 'Tono de piel' }, mood: { label: 'Expresión', view: '82 106 36 32' }, eyes: { label: 'Ojos', view: '82 106 36 32' }, eyeColor: { label: 'Color de ojos' },
  brows: { label: 'Cejas', view: '85 106 30 30' }, freckles: { label: 'Pecas', view: '82 108 36 32' }, build: { label: 'Complexión', view: '52 128 96 96' }, figure: { label: 'Figura', view: '46 132 108 108' },
  height: { label: 'Altura', view: '40 80 120 176' }, armInk: { label: 'Tatuaje en el brazo', view: '60 150 36 40' }, bodyInk: { label: 'Tatuaje en el torso', view: '71 137 58 58' },
  legInk: { label: 'Tatuaje en la pierna', view: '75 206 30 30' }, marks: { label: 'Marcas de la piel', view: '70 104 60 60' },
  hair: { label: 'Peinado', view: '65 80 70 78' }, hairColor: { label: 'Color de pelo' }, beard: { label: 'Barba', view: '74 110 52 52' },
  glasses: { label: 'Gafas', view: '80 102 40 38' }, earrings: { label: 'Pendientes', view: '71 109 30 30' }, head: { label: 'En la cabeza', view: '70 82 60 60' },
  headColor: { label: 'Color del accesorio' }, top: { label: 'Arriba', view: '60 134 80 70' }, topColor: { label: 'Color de arriba' }, item: { label: 'En la mano', view: '92 112 48 48' },
  bottom: { label: 'Abajo', view: '68 190 64 64' }, bottomColor: { label: 'Color de abajo' },
  shoes: { label: 'Calzado', view: '74 204 52 52' }, shoesColor: { label: 'Color del calzado' },
};

interface Tab { id: string; label: string; traits: Trait[] }
const TABS: Tab[] = [
  { id: 'cara', label: 'Cara', traits: ['skin', 'mood', 'eyes', 'eyeColor', 'brows', 'beard', 'freckles'] },
  { id: 'pelo', label: 'Pelo', traits: ['hairColor', 'hair'] },
  { id: 'cuerpo', label: 'Cuerpo', traits: ['figure', 'build', 'height', 'marks', 'armInk', 'bodyInk', 'legInk'] },
  { id: 'extras', label: 'Accesorios', traits: ['glasses', 'earrings', 'head', 'headColor', 'item'] },
  { id: 'ropa', label: 'Ropa', traits: ['topColor', 'top', 'bottomColor', 'bottom', 'shoesColor', 'shoes'] },
  { id: 'casa', label: 'Casa', traits: [] },
  { id: 'conjuntos', label: 'Conjuntos', traits: [] },
];
const CLOTHES = ['ropa', 'extras', 'conjuntos'];

// What would change nothing right now.
const isIdle = (trait: Trait, c: Character): boolean =>
  (trait === 'eyes' && hidesEyes(c.mood)) || (trait === 'eyeColor' && (hidesEyes(c.mood) || (c.eyes === 'felices' && !opensEyes(c.mood)))) || (trait === 'headColor' && !hasHeadColor(c.head)) || (trait === 'topColor' && c.top === 'estampada') || (trait === 'bottomColor' && isDress(c.top));

let layer: HTMLElement | undefined;
let options: CharacterEditorOptions | undefined;
let current: Character = { ...DEFAULT_CHARACTER };
let isOwn = false;
// As it was when the editor opened, to know whether leaving would lose something.
let start: Character | undefined;
let home: HomeId = HOMES[0].id;
let homes: readonly HomeId[] = [];
let holdable: readonly string[] = [];
let pet: PetId | undefined;
let pets: readonly PetId[] = [];
// Only while choosing what to hold: the rest of the time it would cover the face.
let isHolding = false;
// What there was before each change since the editor opened; without a look, the original character.
let past: { look: Character | undefined; home: HomeId; pet: PetId | undefined; outfits: readonly Outfit[] }[] = [];
let outfits: readonly Outfit[] = [];
let isDeleting = false;
let tab = TABS[0];
// The ones there are this time, in order: from its clothes, those come first.
let tabs: readonly Tab[] = TABS;
const tabsFor = (part: CharacterEditorOptions['part']): Tab[] =>
  (part === 'clothes' ? CLOTHES.map((id) => TABS.find((one) => one.id === id)!) : TABS.filter(({ id }) => (part ? !CLOTHES.includes(id) : id !== 'conjuntos')));
// What the person asked to see with the zoom button, until they go to another tab; otherwise each part frames itself.
let zoom: 'face' | 'body' | undefined;

const $ = <T extends HTMLElement>(selector: string): T => layer!.querySelector<T>(selector)!;

const nameInput = (): HTMLInputElement => $<HTMLInputElement>('.ce-called');

export const isCharacterEditorOpen = (): boolean => !!layer?.classList.contains('open');

function ensureLayer(): HTMLElement {
  if (layer) return layer;
  layer = document.createElement('div');
  layer.className = 'ce';
  layer.inert = true;
  layer.tabIndex = -1;
  layer.setAttribute('role', 'dialog');
  layer.setAttribute('aria-modal', 'true');
  layer.setAttribute('aria-labelledby', 'ce-title');
  layer.innerHTML = `
    <header class="ce-top">
      <div class="ce-bar">
        <button type="button" class="ce-icon" data-ce="close" aria-label="Salir sin guardar">${icon('close')}</button>
        <h2 id="ce-title"></h2>
        <input class="ce-called" type="text" maxlength="${NAME_LENGTH}" placeholder="Ponle nombre" aria-label="Nombre de tu Minimi"
               autocomplete="off" autocapitalize="words" spellcheck="false" enterkeyhint="done">
        <button type="button" class="ce-done" data-ce="done">Listo</button>
      </div>
      <div class="ce-stage"><div class="ce-home" aria-hidden="true"></div><div class="ce-figure"></div><div class="ce-pet" aria-hidden="true"></div></div>
      <button type="button" class="ce-undo" data-ce="undo" aria-label="Deshacer" title="Deshacer">${icon('undo')}</button>
      <button type="button" class="ce-zoom" data-ce="zoom"></button>
    </header>
    <div class="ce-tabs" role="tablist" aria-label="Partes del Minimi"></div>
    <div class="ce-panel" id="ce-panel" role="tabpanel"></div>`;
  document.body.appendChild(layer);
  layer.addEventListener('click', onClick);
  layer.addEventListener('keydown', onKeyDown);
  return layer;
}

// ---------- Drawing ----------

const optionArt = (trait: Trait, id: string): string => {
  const { view } = TRAIT[trait];
  const look = undressed(trait, { ...current, [trait]: id });
  // A scarf or a cap would hide the very hair or earrings being chosen, and sunglasses the eyes.
  if (trait === 'hair' || trait === 'earrings') look.head = 'nada';
  if (trait === 'mood' || trait === 'eyes' || trait === 'brows') look.glasses = 'ninguna';
  // Nothing over the forehead, or a fringe would hide the eyebrows.
  if (trait === 'brows') { look.hair = 'rapado'; look.head = 'nada'; }
  // A jacket or wide trousers would hide the very shape being chosen.
  if (trait === 'figure') { look.top = 'tirantes'; look.bottom = 'mallas'; }
  // The marks go on down the arms.
  if (trait === 'marks') look.top = 'tirantes';
  // Long trousers leave little of a shoe in sight.
  if (trait === 'shoes' && coversShoes(look.top, look.bottom)) { look.bottom = 'corto'; if (isDress(look.top)) look.top = 'camiseta'; }
  // Some expressions bring their own eyes or eyebrows: each option is seen as it is.
  if (trait === 'eyes' || trait === 'brows') look.mood = 'sonrisa';
  return characterSvg(look, { view, shake: trait === 'item', print: trait === 'top', stature: ['height', 'build', 'figure'].includes(trait) ? 1 : 0, season: false });
};

function groupHtml(trait: Trait): string {
  const { label, view } = TRAIT[trait];
  const all = OPTIONS[trait] as readonly Option[];
  const mine = trait === 'item' ? all.filter(({ id }) => holdable.includes(id)) : all;
  const left = all.length - mine.length;
  const buttons = mine.map((option) => {
    const attrs = `type="button" role="radio" data-trait="${trait}" data-id="${option.id}"`;
    return view ? `<button ${attrs} class="ce-option"><span class="ce-art"></span><span class="ce-name">${option.label}</span></button>`
      : `<button ${attrs} class="ce-swatch" style="--c:${option.color}${option.id === 'dispares' ? `;--c2:${ODD_EYE}` : ''}" aria-label="${option.label}" title="${option.label}"></button>`;
  }).join('');
  return `<section class="ce-group" data-group="${trait}"><h3 id="ce-${trait}">${label}</h3>
    <p class="ce-note" role="status" hidden>${trait === 'bottom' ? 'El vestido ya lleva su falda. Para ponerte otra cosa, cambia la parte de arriba.' : 'Ahora te lo tapa la ropa.'}</p>${trait === 'head' && isChristmas(new Date()) ? `
    <p class="ce-note">${isNewYear(new Date()) ? 'En Nochevieja y Año Nuevo todos llevan gorro de fiesta, y después el de Navidad hasta el 6 de enero,' : 'Hasta el 6 de enero todos llevan gorro de Navidad,'} salvo con pañuelo o turbante. Después vuelve lo que elijas aquí.</p>` : ''}${trait === 'item' && isGrapeTime(new Date()) ? `
    <p class="ce-note">En Nochevieja todos llevan las doce uvas. Mañana vuelve lo que elijas aquí.</p>` : ''}
    <div class="${view ? 'ce-options' : trait === 'eyeColor' || OPTIONS[trait].length > 16 ? 'ce-swatches is-strip is-double' : OPTIONS[trait].length > 10 ? 'ce-swatches is-strip' : 'ce-swatches'}" role="radiogroup" aria-labelledby="ce-${trait}">${buttons}</div>${left ? `
    <p class="ce-more">Hay ${left} más en la Tienda.</p>` : ''}</section>`;
}

function homesHtml(): string {
  const left = HOMES.length - homes.length;
  const items = HOMES.filter(({ id }) => homes.includes(id)).map(({ id, name }) =>
    `<button type="button" role="radio" data-pick-home="${id}" class="ce-option"><span class="ce-art">${homeThumb(id)}</span><span class="ce-name">${name}</span></button>`).join('');
  return `<section class="ce-group"><h3 id="ce-home">Donde vive</h3>
    <div class="ce-options ce-homes" role="radiogroup" aria-labelledby="ce-home">${items}</div>
    ${left ? `<p class="ce-more">Hay ${left} más en la Tienda.</p>` : ''}</section>`;
}

function petsHtml(): string {
  const left = PETS.length - pets.length;
  const option = (id: string, name: string, art: string): string =>
    `<button type="button" role="radio" data-pick-pet="${id}" class="ce-option"><span class="ce-art">${art}</span><span class="ce-name">${name}</span></button>`;
  return `<section class="ce-group"><h3 id="ce-pets">Mascota</h3>
    <div class="ce-options ce-pets" role="radiogroup" aria-labelledby="ce-pets">${option('', 'Ninguna', icon('close'))}${PETS.filter(({ id }) => pets.includes(id)).map(({ id, name }) => option(id, name, petSvg(id))).join('')}</div>
    ${left ? `<p class="ce-more">Hay ${left} más en la Tienda.</p>` : ''}</section>`;
}

// In place too, with the focus on what was touched or near it.
function drawOutfits(): void {
  const block = $('.outfits');
  const held = document.activeElement as HTMLElement | null;
  const had = !!held && block.contains(held);
  block.outerHTML = outfitsHtml(current, outfits, isDeleting);
  if (!had) return;
  const { outfit, ce } = held.dataset;
  const near = ce === 'outfit-save' ? outfits.length - 1 : Math.min(Number(outfit), outfits.length - 1);
  (layer!.querySelector<HTMLElement>(ce === 'outfit-edit' ? '[data-ce="outfit-edit"]' : `[data-outfit="${near}"]`) ?? layer!.querySelector<HTMLElement>('.of-add') ?? $('.ce-tab[aria-selected="true"]')).focus({ preventScroll: true });
}

function renderTab(): void {
  layer!.querySelectorAll<HTMLElement>('.ce-tab').forEach((button) => {
    const isOn = button.dataset.tab === tab.id;
    button.setAttribute('aria-selected', String(isOn));
    button.tabIndex = isOn ? 0 : -1;
    if (isOn) button.scrollIntoView({ block: 'nearest', inline: 'center' });
  });
  const panel = $('.ce-panel');
  panel.setAttribute('aria-labelledby', `ce-tab-${tab.id}`);
  panel.innerHTML = tab.id === 'casa' ? homesHtml() + petsHtml() : tab.id === 'conjuntos' ? outfitsHtml(current, outfits, isDeleting = false) : tab.traits.map(groupHtml).join('');
  panel.scrollTop = 0;
  zoom = undefined;
  frame(tab.traits[0]);
  refresh();
  watchOptions(panel);
  // Only sideways: scrollIntoView would also move the panel.
  panel.querySelectorAll<HTMLElement>('.is-strip').forEach((strip) => {
    const swatch = strip.querySelector<HTMLElement>('[aria-checked="true"]');
    if (swatch) strip.scrollLeft += swatch.getBoundingClientRect().left - strip.getBoundingClientRect().left - (strip.clientWidth - swatch.offsetWidth) / 2;
  });
}

// Clothes and build are seen whole; everything else, from the waist up. The zoom button overrules both.
const WHOLE: Trait[] = ['figure', 'height', 'build', 'marks', 'armInk', 'bodyInk', 'legInk', 'top', 'topColor', 'bottom', 'bottomColor', 'shoes', 'shoesColor'];
// Without a trait (its home), whole.
function frame(trait?: Trait): void {
  isHolding = trait === 'item';
  setFrame(zoom ? zoom === 'body' : !trait || WHOLE.includes(trait));
}
function setFrame(isWhole: boolean): void {
  const isFace = zoom === 'face';
  layer!.classList.toggle('is-whole', isWhole);
  layer!.classList.toggle('is-face', isFace);
  layer!.classList.toggle('is-home', tab.id === 'casa' && !isFace);
  const button = $('.ce-zoom');
  button.innerHTML = icon(isFace ? 'zoomOut' : 'zoomIn');
  button.title = isFace ? 'Ver el cuerpo entero' : 'Acercar a la cara';
  button.setAttribute('aria-label', button.title);
  drawFigure();
}
function toggleZoom(): void {
  zoom = zoom === 'face' ? 'body' : 'face';
  setFrame(zoom === 'body');
}
function drawFigure(): void { $('.ce-figure').innerHTML = characterSvg(current, { shake: isHolding, stature: layer!.classList.contains('is-whole') ? 1 : 0, season: false }); }

function drawHome(): void {
  const stage = $('.ce-home');
  if (stage.querySelector<SVGElement>('.home')?.dataset.home !== home) stage.innerHTML = homeSvg(home);
  $('.ce-pet').innerHTML = pet ? petSvg(pet) : '';
  layer!.querySelectorAll<HTMLElement>('[data-pick-home], [data-pick-pet]').forEach((button) => {
    const isOn = button.dataset.pickPet === undefined ? button.dataset.pickHome === home : button.dataset.pickPet === (pet ?? '');
    button.setAttribute('aria-checked', String(isOn));
    button.tabIndex = isOn ? 0 : -1;
  });
}

// The option pictures are many: only the ones in sight are drawn at each change, and the rest when they come near.
const NEAR = 200;
const stale = new WeakSet<Element>();
// What each picture was drawn with, its own trait aside: choosing some glasses changes none of the pictures of glasses.
const drawnWith = new WeakMap<Element, string>();
let sight: IntersectionObserver | undefined;

function drawOption(button: HTMLElement): void {
  stale.delete(button);
  const trait = button.dataset.trait as Trait;
  const rest = JSON.stringify({ ...current, [trait]: undefined });
  if (drawnWith.get(button) === rest) return;
  drawnWith.set(button, rest);
  button.querySelector('.ce-art')!.innerHTML = optionArt(trait, button.dataset.id!);
}
function watchOptions(panel: HTMLElement): void {
  sight?.disconnect();
  sight = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) if (isIntersecting && stale.has(target)) drawOption(target as HTMLElement);
  }, { root: panel, rootMargin: `${NEAR}px 0px` });
  panel.querySelectorAll('.ce-option[data-trait]').forEach((button) => sight!.observe(button));
}
function redrawOptions(): void {
  const panel = $('.ce-panel');
  const { top, bottom } = panel.getBoundingClientRect();
  const options = [...panel.querySelectorAll<HTMLElement>('.ce-option[data-trait]')];
  options.forEach((button) => stale.add(button));
  // A little further than the observer looks, so that none is left between the two.
  options.filter((button) => { const at = button.getBoundingClientRect(); return at.height > 0 && at.bottom > top - NEAR * 1.5 && at.top < bottom + NEAR * 1.5; }).forEach(drawOption);
}

// Redraws in place, so focus and scroll stay where they were.
function refresh(): void {
  // Not `disabled`: undoing the last change would drop the focus.
  $('.ce-undo').setAttribute('aria-disabled', String(!past.length));
  drawFigure();
  drawHome();
  for (const trait of tab.traits) {
    const group = $(`[data-group="${trait}"]`);
    group.hidden = isIdle(trait, current);
    const isCovered = trait === 'bottom' && isDress(current.top);
    group.classList.toggle('is-covered', isCovered);
    group.querySelector<HTMLElement>('.ce-note')!.hidden = !isCovered && !isSkinHidden(trait, current);
    group.querySelectorAll<HTMLElement>('[role="radio"]').forEach((button) => {
      const isOn = button.dataset.id === current[trait];
      button.setAttribute('aria-checked', String(isOn));
      button.tabIndex = isOn ? 0 : -1;
    });
  }
  if (tab.id === 'conjuntos') drawOutfits();
  redrawOptions();
}

// ---------- Changes ----------

function apply(next: Character | undefined): void {
  isOwn = next !== undefined;
  current = { ...(next ?? DEFAULT_CHARACTER) };
  refresh();
  animate($('.ce-figure .chr'), [{ transform: 'scale(1.03, .97)' }, { transform: 'scale(.99, 1.015)', offset: 0.45 }, { transform: 'none' }], { duration: 320 });
}

function choose(button: HTMLElement): void {
  const trait = button.dataset.trait as Trait;
  frame(trait);
  if (current[trait] === button.dataset.id) return;
  change({ ...current, [trait]: button.dataset.id! });
}

const remember = (): void => void past.push({ look: isOwn ? current : undefined, home, pet, outfits });

// Every change made by the person goes through here, so it can be undone.
function change(next: Character): void {
  remember();
  apply(next);
}

function moveTo(next: HomeId): void {
  if (next === home) return;
  remember();
  home = next;
  refresh();
}

function adopt(next: PetId | undefined): void {
  if (next === pet) return;
  remember();
  pet = next;
  refresh();
  animate($('.ce-pet .pet'), [{ transform: 'translateY(-14%)' }, { transform: 'none' }], { duration: 320 });
}

function keepOutfits(next: readonly Outfit[]): void {
  remember();
  outfits = next;
  if (!outfits.length) isDeleting = false;
  refresh();
}

function touchOutfit(index: number): void {
  if (isDeleting) keepOutfits(outfits.filter((_, i) => i !== index));
  else if (index !== wornIndex(outfits, current)) change(wear(current, outfits[index]));
}

function undo(): void {
  if (!past.length) return;
  const { look: before, home: from, pet: had, outfits: saved } = past.pop()!;
  if (saved !== outfits) {
    outfits = saved;
    if (tab.id !== 'conjuntos') {
      tab = tabs.find(({ id }) => id === 'conjuntos')!;
      renderTab();
    } else refresh();
    return;
  }
  if (from !== home || had !== pet) {
    home = from;
    pet = had;
    if (tab.id !== 'casa') {
      tab = tabs.find(({ id }) => id === 'casa')!;
      renderTab();
    } else refresh();
    return;
  }
  const after = current;
  // A single thing changed, in another tab: go there, so it is seen coming back.
  const changed = TRAITS.filter((trait) => after[trait] !== (before ?? DEFAULT_CHARACTER)[trait]);
  apply(before);
  if (changed.length === 1 && tab.id !== 'conjuntos' && !tab.traits.includes(changed[0])) {
    tab = tabs.find(({ traits }) => traits.includes(changed[0])) ?? tab;
    renderTab();
  }
  if (tab.traits.includes(changed[0]) && changed.length === 1) frame(changed[0]);
}

function onClick(event: MouseEvent): void {
  const target = event.target as HTMLElement;
  const action = target.closest<HTMLElement>('[data-ce]')?.dataset.ce;
  if (action === 'close') { closeCharacterEditor(); return; }
  if (action === 'done') { save(); return; }
  if (action === 'zoom') { toggleZoom(); return; }
  if (action === 'undo') { undo(); return; }
  if (action === 'outfit-save') { keepOutfits([...outfits, outfitOf(current)]); return; }
  if (action === 'outfit-edit') { isDeleting = !isDeleting; drawOutfits(); return; }
  const outfit = target.closest<HTMLElement>('[data-outfit]')?.dataset.outfit;
  if (outfit) { touchOutfit(Number(outfit)); return; }
  const tabButton = target.closest<HTMLElement>('[data-tab]');
  if (tabButton) {
    tab = tabs.find(({ id }) => id === tabButton.dataset.tab) ?? tab;
    renderTab();
    return;
  }
  const room = target.closest<HTMLElement>('[data-pick-home]')?.dataset.pickHome;
  if (room) { moveTo(room as HomeId); return; }
  const animal = target.closest<HTMLElement>('[data-pick-pet]')?.dataset.pickPet;
  if (animal !== undefined) { adopt((animal || undefined) as PetId | undefined); return; }
  const option = target.closest<HTMLElement>('[data-trait]');
  if (option) choose(option);
}

// Arrows move inside the tabs and inside each group of options, choosing as they go.
function onKeyDown(event: KeyboardEvent): void {
  // Writing the name has its own undo.
  if (event.target === nameInput()) {
    if (event.key === 'Enter') nameInput().blur();
    return;
  }
  if ((event.ctrlKey || event.metaKey) && !event.shiftKey && event.key.toLowerCase() === 'z') {
    event.preventDefault();
    undo();
    return;
  }
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
  const item = (event.target as HTMLElement).closest<HTMLElement>('[role="tab"], [role="radio"]');
  if (!step || !item) return;
  event.preventDefault();
  const items = [...item.parentElement!.querySelectorAll<HTMLElement>(`[role="${item.getAttribute('role')}"]`)];
  const next = items[(items.indexOf(item) + step + items.length) % items.length];
  next.focus();
  next.click();
}

// ---------- Open and close ----------

const isChanged = (): boolean =>
  home !== options?.home || pet !== options?.pet || fixName(nameInput().value) !== options?.name || isOwn !== (start !== undefined)
  || outfits.length !== options?.outfits.length || outfits.some((outfit, i) => !sameOutfit(outfit, options!.outfits[i])) || TRAITS.some((trait) => current[trait] !== (start ?? DEFAULT_CHARACTER)[trait]);

const exit = editorExit('character', {
  isOpen: isCharacterEditorOpen,
  isChanged,
  detail: () => 'Tu Minimi se quedará como estaba. Para guardarlos, pulsa Listo.',
  hide,
});

function save(): void {
  if (exit.isLeaving()) return;
  if (isChanged()) options?.onSave(isOwn ? { ...current } : undefined, fixName(nameInput().value), home, pet, outfits);
  exit.leave();
}

export function openCharacterEditor(next: CharacterEditorOptions): void {
  const root = ensureLayer();
  if (isCharacterEditorOpen()) return;
  options = next;
  isOwn = next.character !== undefined;
  start = next.character && { ...next.character };
  current = { ...(next.character ?? DEFAULT_CHARACTER) };
  home = next.home;
  homes = next.homes;
  pet = next.pet;
  pets = next.pets;
  holdable = next.items;
  outfits = next.outfits;
  past = [];
  nameInput().value = next.name ?? '';
  tabs = tabsFor(next.part);
  tab = tabs.find(({ id }) => id === next.tab) ?? tabs[0];
  $('.ce-tabs').innerHTML = tabs.map(({ id, label }) => `<button type="button" class="ce-tab" role="tab" id="ce-tab-${id}" data-tab="${id}" aria-controls="ce-panel">${label}</button>`).join('');
  // Its name is part of who it is: over its clothes there is a title instead.
  $('#ce-title').textContent = next.part === 'clothes' ? 'Ropa' : 'Tu Minimi';
  root.classList.toggle('is-clothes', next.part === 'clothes');
  document.getElementById('app')!.inert = true;
  document.documentElement.classList.add('ce-open');
  root.inert = false;
  root.classList.add('open');
  renderTab();
  exit.opened();
  (next.naming ? nameInput() : root).focus({ preventScroll: true });
}

function hide(): void {
  if (!layer) return;
  layer.classList.remove('open');
  layer.inert = true;
  document.documentElement.classList.remove('ce-open');
  document.getElementById('app')!.inert = false;
  const { onClose } = options ?? {};
  options = undefined;
  onClose?.();
}

// Asks first when there are changes. Returns whether it was open.
export function closeCharacterEditor(): boolean {
  if (!isCharacterEditorOpen()) return false;
  exit.close();
  return true;
}
