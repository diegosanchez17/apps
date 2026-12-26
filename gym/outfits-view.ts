// The outfits in the editor (character-editor.ts): a touch puts one on, the dashed box saves the one it wears.

import { icon } from '../shared/icons';
import type { Character } from './character';
import { characterSvg } from './character-art';
import { MAX_OUTFITS, wear, wornIndex, type Outfit } from './outfits';

// `isDeleting`: a touch deletes them instead.
export function outfitsHtml(character: Character, outfits: readonly Outfit[], isDeleting = false): string {
  const worn = wornIndex(outfits, character);
  const items = outfits.map((outfit, i) => {
    const figure = characterSvg(wear(character, outfit), { view: '58 80 84 176', season: false });
    return `
        <li>${isDeleting
    ? `<button type="button" class="of-item" data-outfit="${i}" aria-label="Borrar el conjunto ${i + 1}">${figure}<i>${icon('trash')}</i></button>`
    : `<button type="button" class="of-item" data-outfit="${i}" aria-pressed="${i === worn}" aria-label="Conjunto ${i + 1}">${figure}</button>`}</li>`;
  }).join('');
  const canSave = !isDeleting && worn < 0 && outfits.length < MAX_OUTFITS;
  const add = canSave ? `
        <li><button type="button" class="of-item of-add" data-ce="outfit-save" aria-label="Guardar lo que lleva como conjunto">${icon('plus')}</button></li>` : '';
  const hint = isDeleting ? 'Toca el que quieras borrar.' : !outfits.length ? '' : worn >= 0 ? 'Lleva uno de los guardados. Cámbiale la ropa para guardar otro.' : canSave ? '' : `Caben ${MAX_OUTFITS}. Borra uno para guardar lo que lleva.`;
  return `
    <section class="ce-group outfits">
      <div class="of-head"><h3>Conjuntos</h3>${outfits.length
    ? `<button type="button" class="ic" data-ce="outfit-edit" aria-label="${isDeleting ? 'Terminar de borrar' : 'Borrar conjuntos'}">${icon(isDeleting ? 'check' : 'trash')}</button>` : ''}</div>
      <ul class="of-list">${items}${add}${outfits.length ? '' : `
        <li class="of-hint">Guarda la ropa que lleva puesta y cámbiasela con un toque.</li>`}
      </ul>${hint ? `
      <p class="ce-more">${hint}</p>` : ''}
    </section>`;
}
