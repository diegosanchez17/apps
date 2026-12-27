import { describe, expect, it } from 'vitest';
import { migrate } from './data';
import { gamesCorner, updateCorner } from './games-corner';
import { BLOCK_SIZE, GAME_IDS } from './games/state';
import { HOME_CLOTHES } from './home-clothes';
import { strollTo } from './home-life';
import { HOMES } from './homes';
import { profileHead } from './profile';
import { brokenPaths } from './svg-paths.testing';

const block = GAME_IDS.slice(0, BLOCK_SIZE);
const played = (count: number) => ({ block, done: block.slice(0, count) });

describe('the console in the house', () => {
  it('opens the games of the day, and is on while there are any left', () => {
    const html = gamesCorner('habitacion', played(2));
    expect(html).toContain('data-action="games-today" aria-label="Consola. Juegos de hoy: 2 de 8"');
    expect(html).not.toContain('is-off');
    expect(gamesCorner('habitacion', played(BLOCK_SIZE))).toContain('is-off');
    expect(gamesCorner('habitacion', played(0), true)).toContain('is-dim');
  });

  it('is part of the room where the clothes leave no floor for the TV, inside what shows of it', () => {
    expect(gamesCorner('gamer', played(0))).toMatch(/aria-label="Recreativa\.[^>]*is-fixed/);
    for (const home of ['gamer', 'castillo', 'submarino', 'patio'] as const) {
      const html = gamesCorner(home, played(0));
      expect(brokenPaths(html)).toEqual([]);
      const [left, , width, height] = [...html.matchAll(/(?:left|top|width|height):([\d.-]+)px/g)].map((match) => Number(match[1]));
      if (home === 'patio') continue;
      expect(left + width).toBeLessThanOrEqual(375);
      expect(Math.min(width, height) * (320 / 375)).toBeGreaterThanOrEqual(44);
    }
  });

  it('is on the other side from the clothes in every house', () => {
    for (const { id } of HOMES) {
      const clothesLeft = HOME_CLOTHES[id].box[0] < 400;
      expect(/is-fixed/.test(gamesCorner(id, played(0))), id).toBe(clothesLeft);
    }
  });

  it('stands only in your own house, over the Minimi so that it can always be touched', () => {
    const data = migrate({ sessions: [] });
    expect(profileHead(data)).not.toContain('pf-games');
    const html = profileHead(data, Date.now(), played(0));
    expect(html.indexOf('pf-games')).toBeGreaterThan(html.indexOf('pf-me'));
  });

  it('goes off in place', () => {
    const attributes: Record<string, string> = {};
    const classes: Record<string, boolean | undefined> = {};
    updateCorner({ classList: { toggle: (name: string, on?: boolean) => { classes[name] = on; } }, setAttribute: (name: string, value: string) => { attributes[name] = value; } } as unknown as Element, 'habitacion', played(BLOCK_SIZE));
    expect(classes['is-off']).toBe(true);
    expect(attributes['aria-label']).toBe('Consola. Juegos de hoy: 8 de 8');
  });

  it('is not walked behind', () => {
    let x = 0;
    for (let i = 0; i < 300; i++) {
      x = strollTo({ x, depth: 0 }, { reach: 141, pet: 80, left: -83 }).x;
      expect(x).toBeGreaterThanOrEqual(-83);
    }
    for (let i = 0; i < 100; i++) expect(strollTo({ x: 0, depth: 0 }, { reach: 141, right: 72 }).x).toBeLessThanOrEqual(72);
  });
});
