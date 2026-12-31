import { describe, expect, it } from 'vitest';
import { DEFAULT_CHARACTER } from './character';
import { migrate } from './data';
import { BLOCK_SIZE, GAME_IDS } from './games/state';
import { fullness, FULLEST, HOME_MEDALS, medalsCorner, medalsLabel } from './home-medals';
import { HOMES, type HomeId } from './homes';
import { profileHead } from './profile';

type Box = { x: number; y: number; w: number; h: number };
const boxOf = (html: string, className: string): Box => {
  const [, x, y, w, h] = html.match(new RegExp(`class="${className}[^>]*style="left:([\\d.-]+)px;top:([\\d.-]+)px;width:([\\d.]+)px;height:([\\d.]+)px`))!.map(Number);
  return { x, y, w, h };
};
const isApart = (a: Box, b: Box): boolean => a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y;
const house = (home: HomeId): string =>
  profileHead(migrate({ sessions: [], character: { ...DEFAULT_CHARACTER }, home, shop: { owned: [home] } } as never), Date.now(), { block: GAME_IDS.slice(0, BLOCK_SIZE), done: [] });

describe('The medals in the house', () => {
  it('are more the more there are earned, and all of them only near the end', () => {
    expect([0, 1, 4, 8, 12, 17, 23, 26].map((earned) => fullness(earned, 26))).toEqual([0, 1, 2, 3, 4, 5, 6, 6]);
  });

  it('look different at every step in every house', () => {
    for (const { id } of HOMES) {
      const steps = Array.from({ length: FULLEST + 1 }, (_, full) => HOME_MEDALS[id].art(full));
      expect(new Set(steps).size, id).toBe(FULLEST + 1);
    }
  });

  it('say how many, and whether some are new', () => {
    expect(medalsLabel(8, 26, false)).toBe('Logros: 8 de 26');
    expect(medalsLabel(8, 26, true)).toBe('Logros: 8 de 26, hay nuevos');
    const corner = (hasNew: boolean, hasTag: boolean): string => medalsCorner('loft', { earned: 1, total: 26, hasNew, hasTag });
    expect(corner(true, true)).toMatch(/is-new[\s\S]*md-new[\s\S]*Logros<\/span>|is-new[\s\S]*Logros<\/span>[\s\S]*md-new/);
    expect(corner(false, false)).not.toMatch(/is-new|md-new|pf-tag/);
  });

  it('are easy to touch, on the screen and clear of the clothes', () => {
    for (const { id } of HOMES) {
      const html = house(id);
      const cups = boxOf(html, 'pf-cups');
      expect(Math.min(cups.w, cups.h), id).toBeGreaterThanOrEqual(44);
      expect(cups.x, id).toBeGreaterThanOrEqual(0);
      expect(cups.x + cups.w, id).toBeLessThanOrEqual(375);
      expect(isApart(cups, boxOf(html, 'pf-clothes')), id).toBe(true);
    }
  });
});
