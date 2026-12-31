import { describe, expect, it } from 'vitest';
import { DEFAULT_CHARACTER } from './character';
import { migrate, type GymData } from './data';
import { BLOCK_SIZE, GAME_IDS } from './games/state';
import { fixFound, markFound } from './home-tags';
import { HOMES } from './homes';
import { profileHead } from './profile';
import { mergeStore } from './store-merge';

const mine = (extra: object = {}): GymData => migrate({ sessions: [], character: { ...DEFAULT_CHARACTER }, ...extra });
const tags = (data: GymData, done = 0): string[] => {
  const block = GAME_IDS.slice(0, BLOCK_SIZE);
  return [...profileHead(data, Date.now(), { block, done: block.slice(0, done) }).matchAll(/class="pf-tag[^>]*>(\w+)</g)].map((match) => match[1]);
};

describe('the labels in the house', () => {
  it('name the clothes, the games and the medals until each is opened, and are kept with the account', () => {
    const data = mine();
    expect(tags(data)).toEqual(['Logros', 'Ropa', 'Juegos']);
    expect(markFound(data, 'ropa')).toBe(true);
    expect(markFound(data, 'ropa')).toBe(false);
    expect(tags(data)).toEqual(['Logros', 'Juegos']);
    markFound(data, 'logros');
    expect(tags(data)).toEqual(['Juegos']);
    markFound(data, 'juegos');
    expect(tags(migrate(JSON.parse(JSON.stringify(data))))).toEqual([]);
  });

  it('leave the clothes for later without a Minimi, and the games once they are all passed', () => {
    const blank = migrate({ sessions: [] });
    expect(tags(blank)).toEqual(['Logros', 'Juegos']);
    expect(markFound(blank, 'ropa')).toBe(false);
    expect(tags(mine(), BLOCK_SIZE)).toEqual(['Logros', 'Ropa']);
  });

  it('stay inside the house in all of them', () => {
    for (const { id } of HOMES) {
      const html = profileHead(mine({ home: id, shop: { owned: [`home-${id}`, id] } }));
      const [, button, left] = html.match(/data-character="ropa" style="left:([\d.-]+)px[\s\S]*?class="pf-tag[^"]*" style="left:([\d.-]+)px/)!.map(Number);
      expect(button + left, id).toBeGreaterThanOrEqual(36);
      expect(button + left, id).toBeLessThanOrEqual(339);
    }
  });

  it('are gone on both phones when each has found one', () => {
    expect((mergeStore('gym', mine(), mine({ found: ['ropa'] }), mine({ found: ['juegos'] })) as GymData).found).toHaveLength(2);
    expect(fixFound(['ropa', 'otra', 3])).toEqual(['ropa']);
    expect(fixFound('ropa')).toEqual([]);
  });
});
