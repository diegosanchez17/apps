import { describe, expect, it } from 'vitest';
import { DEFAULT_CHARACTER } from './character';
import { migrate } from './data';
import { homeSvg } from './home-art';
import { HOME_CLOTHES } from './home-clothes';
import { HOMES } from './homes';
import { fixOutfits, MAX_OUTFITS, outfitOf, wear, wornIndex, type Outfit } from './outfits';
import { outfitsHtml } from './outfits-view';
import { profileHead } from './profile';
import { brokenPaths } from './svg-paths.testing';

const street = { ...DEFAULT_CHARACTER, top: 'cuero', bottom: 'rotos', item: 'cafe' };
const gymWear = { ...DEFAULT_CHARACTER, top: 'tirantes' };

describe('the outfits', () => {
  it('change what it wears and carries, never who it is', () => {
    const me = { ...DEFAULT_CHARACTER, skin: 'moreno', hair: 'afro', beard: 'larga', mood: 'guino', armInk: 'rosa' };
    expect(wear(me, outfitOf(street))).toEqual({ ...me, top: 'cuero', bottom: 'rotos', item: 'cafe' });
  });

  it('knows which one it has on, whatever its face', () => {
    const outfits = [outfitOf(street), outfitOf(gymWear)];
    expect(wornIndex(outfits, { ...gymWear, mood: 'guino' })).toBe(1);
    expect(wornIndex(outfits, DEFAULT_CHARACTER)).toBe(-1);
  });

  it('are kept with the rest, without what does not exist, repeats or too many', () => {
    const saved = outfitOf(street);
    expect(migrate({ sessions: [], outfits: [saved] }).outfits).toEqual([saved]);
    expect(migrate({ sessions: [] })).not.toHaveProperty('outfits');
    expect(fixOutfits('x')).toEqual([]);
    expect(fixOutfits([null, saved, { ...saved }, { ...saved, top: '<b>' }])).toEqual([saved, { ...saved, top: DEFAULT_CHARACTER.top }]);
    const many = ['negro', 'blanco', 'rojo', 'azul', 'verde'].map((topColor) => ({ ...saved, topColor }));
    expect(fixOutfits(many)).toHaveLength(MAX_OUTFITS);
  });
});

describe('the outfits in the editor', () => {
  const all = ['negro', 'blanco', 'rojo', 'azul'].map((topColor) => outfitOf({ ...street, topColor }));
  const html = (outfits: Outfit[], isDeleting = false): string => outfitsHtml(street, outfits, isDeleting);

  it('start with only the way to save what it has on', () => {
    expect(html([])).toContain('data-ce="outfit-save"');
    expect(html([])).not.toMatch(/data-outfit|outfit-edit/);
  });
  it('mark the one it has on, which is not saved again', () => {
    const saved = html([outfitOf(gymWear), outfitOf(street)]);
    expect([...saved.matchAll(/aria-pressed="(\w+)"/g)].map(([, on]) => on)).toEqual(['false', 'true']);
    expect(saved).not.toContain('outfit-save');
    expect(html([outfitOf(gymWear)])).toContain('outfit-save');
  });
  it('leave no room to save another once there are four', () => {
    expect(html(all.map((outfit) => ({ ...outfit, item: 'nada' })))).toContain('Caben 4');
    expect(html(all.map((outfit) => ({ ...outfit, item: 'nada' })))).not.toContain('outfit-save');
  });
  it('are deleted from their own mode, where nothing is put on or saved', () => {
    const editing = html([outfitOf(gymWear)], true);
    expect(editing).toContain('aria-label="Borrar el conjunto 1"');
    expect(editing).not.toMatch(/aria-pressed|outfit-save/);
  });
});

describe('the clothes at home', () => {
  it.each(HOMES.map(({ id }) => id))('hang in %s, where they can be touched', (home) => {
    expect(brokenPaths(HOME_CLOTHES[home].art)).toEqual([]);
    // Something of it stirs: it is how it is found out.
    expect(homeSvg(home)).toMatch(/class="hm-(sway|float)"/);
    const [x, y, w, h] = HOME_CLOTHES[home].box;
    // Inside what shows of the room, and big enough for a finger in the narrowest phone (320 of the 375 drawn).
    expect(x).toBeGreaterThanOrEqual(212.5);
    expect(x + w).toBeLessThanOrEqual(588);
    expect(y).toBeGreaterThanOrEqual(-40);
    expect(Math.min(w, h) * (320 / 375)).toBeGreaterThanOrEqual(34);
    const html = profileHead({ ...migrate({ sessions: [], character: street }), home });
    expect(html).toContain('data-character="ropa"');
    // Over the Minimi, which would take the touch.
    expect(html.indexOf('pf-clothes')).toBeGreaterThan(html.indexOf('pf-me'));
  });
});
