import { describe, expect, it } from 'vitest';
import { DEFAULT_CHARACTER } from './character';
import { migrate } from './data';
import { fixOutfits, MAX_OUTFITS, outfitOf, wear, wornIndex } from './outfits';
import { renderProfile } from './profile';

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

describe('the outfits in «Minimi»', () => {
  const html = (outfits: object[], character: object | undefined = street, isEditing = false): string =>
    renderProfile(migrate({ sessions: [], outfits, ...(character && { character }) }), new Set(), Date.now(), isEditing);
  const all = ['negro', 'blanco', 'rojo', 'azul'].map((topColor) => ({ ...street, topColor }));

  it('wait until there is a Minimi to dress', () => {
    expect(renderProfile(migrate({ sessions: [] }), new Set())).not.toContain('outfits');
  });
  it('start with only the way to save what it has on', () => {
    expect(html([])).toContain('data-action="outfit-save"');
    expect(html([])).not.toMatch(/data-action="outfit"|outfit-edit/);
  });
  it('mark the one it has on', () => {
    const tags = [...html([gymWear, street]).matchAll(/<button[^>]*data-action="outfit"[^>]*>/g)].map(([tag]) => tag);
    expect(tags.map((tag) => /aria-pressed="true"/.test(tag))).toEqual([false, true]);
  });
  it('leave no room to save another once there are four', () => {
    expect(html(all)).not.toContain('outfit-save');
    expect(html(all.slice(1))).toContain('outfit-save');
  });
  it('are deleted from their own mode, where nothing is put on or saved', () => {
    const editing = html([gymWear, street], street, true);
    expect(editing.match(/data-action="outfit-delete"/g)).toHaveLength(2);
    expect(editing).not.toMatch(/data-action="outfit"|outfit-save/);
  });
});
