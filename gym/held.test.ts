import { afterEach, describe, expect, it, vi } from 'vitest';
import { cardFrom, readCard } from './card';
import { DEFAULT_CHARACTER, OPTIONS } from './character';
import { itemArt, itemSvg } from './character-items';
import { migrate } from './data';
import { minimiOf, ownedItems } from './held';
import { meFrom } from './plaza';
import { profileHead } from './profile';
import { SHOP_ITEMS } from './shop';

const noon = new Date(2026, 9, 20, 12).getTime();
const mine = (item: string, owned: string[] = []) => migrate({ sessions: [], character: { ...DEFAULT_CHARACTER, item }, shop: { owned } });
const sold = SHOP_ITEMS.filter(({ kind }) => kind === 'item');

describe('things to hold', () => {
  afterEach(() => { vi.useRealTimers(); });

  it('those of the shop are drawn and named as in the editor, and no id is sold twice', () => {
    const named = new Map<string, string>(OPTIONS.item.map(({ id, label }) => [id, label]));
    expect(sold.length).toBeGreaterThan(0);
    for (const { id, name } of sold) {
      expect(named.get(id), id).toBe(name);
      expect(itemArt(id), id).not.toBe('');
      expect(itemSvg(id), id).not.toMatch(/undefined|NaN|\[object|sip-/);
    }
    expect(new Set(SHOP_ITEMS.map(({ id }) => id)).size).toBe(SHOP_ITEMS.length);
  });

  it('what was always free still is, and the rest comes with its purchase', () => {
    const free = ownedItems(mine('batido'));
    expect(free).toEqual(['batido', 'botella', 'cafe', 'burbujas', 'lata', 'platano', 'helado', 'donut', 'pizza', 'mancuerna', 'movil', 'trofeo', 'peluche', 'flores', 'nada']);
    expect(free.length + sold.length).toBe(OPTIONS.item.length);
    expect(ownedItems(mine('batido', ['mando']))).toContain('mando');
  });

  it('one whose purchase is missing waits, unseen, until it is owned again', () => {
    const data = mine('mando');
    expect(minimiOf(data)?.item).toBe('nada');
    expect(data.character?.item).toBe('mando');
    data.shop.owned = ['mando'];
    expect(minimiOf(data)?.item).toBe('mando');
    expect(minimiOf(migrate({ sessions: [] }))).toBeUndefined();
  });

  it('is seen in the profile, in the square and by friends', () => {
    // On New Year's Eve everyone holds the grapes instead.
    vi.setSystemTime(noon);
    const [bought, missing] = [mine('mando', ['mando']), mine('mando')];
    const art = itemArt('mando');
    expect(profileHead(bought, noon)).toContain(art);
    expect(profileHead(missing, noon)).not.toContain(art);
    expect(meFrom(bought, noon).character.item).toBe('mando');
    expect(meFrom(missing, noon).character.item).toBe('nada');
    expect(readCard({ ...cardFrom(bought, noon) })?.character?.item).toBe('mando');
    expect(readCard({ ...cardFrom(missing, noon) })?.character?.item).toBe('nada');
  });
});
