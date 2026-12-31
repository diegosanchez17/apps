import { describe, expect, it } from 'vitest';
import { coverHtml } from './covers';
import { GAME_IDS } from './state';
import { GAME_COLOR } from './views';

describe('the covers of the picker', () => {
  it('paints one for every game, each its own', () => {
    const covers = GAME_IDS.map(coverHtml);
    for (const cover of covers) {
      expect(cover.trim()).toMatch(/^<svg viewBox="0 0 120 72"/);
      expect(cover).not.toMatch(/NaN|undefined|Infinity/);
      expect(cover.split('<g').length).toBe(cover.split('</g>').length);
    }
    expect(new Set(covers).size).toBe(GAME_IDS.length);
    for (const id of GAME_IDS) expect(GAME_COLOR[id]).toMatch(/^#[0-9a-f]{6}$/);
  });
});
