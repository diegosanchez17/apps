import { describe, expect, it } from 'vitest';
import { rigSvg } from './character-art';
import { DEFAULT_CHARACTER, OPTIONS } from './character';
import { dealDoings, saysPlace, strollTo } from './home-life';

// Always the same draws, so a failure can be repeated.
const seeded = (seed: number) => () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };

describe('life at home', () => {
  it('strolls inside the room, never to a spot behind its pet, and far enough to be worth it', () => {
    const random = seeded(7);
    let place = { x: 0, depth: 0 };
    let short = 0;
    for (let i = 0; i < 400; i++) {
      const to = strollTo(place, { reach: 125, pet: 80 }, random);
      expect(Math.abs(to.x)).toBeLessThanOrEqual(125);
      expect(Math.abs(to.x - 80)).toBeGreaterThanOrEqual(58);
      expect(to.depth).toBeGreaterThanOrEqual(0);
      expect(to.depth).toBeLessThanOrEqual(1);
      if (Math.abs(to.x - place.x) < 40) short++;
      place = to;
    }
    expect(short).toBeLessThan(40);
    // On a wide card it also goes to the other side of the pet.
    expect(Array.from({ length: 60 }, () => strollTo({ x: 0, depth: 0 }, { reach: 190, pet: 80 }, random).x).some((x) => x > 80)).toBe(true);
    // With no room to spare it stays inside all the same.
    expect(Math.abs(strollTo({ x: 0, depth: 0 }, { reach: 10, pet: 0 }, random).x)).toBeLessThanOrEqual(10);
  });

  it('does everything once before repeating, and only what it has the means for', () => {
    const random = seeded(3);
    const all = { holds: true, pet: true, isLively: true };
    for (let i = 0; i < 100; i++) {
      const deck = dealDoings(all, 'curl', random);
      expect(new Set(deck).size).toBe(deck.length);
      expect(deck[0]).not.toBe('curl');
    }
    expect(dealDoings(all, undefined, random)).toEqual(expect.arrayContaining(['sip', 'pet', 'cheer']));
    const alone = dealDoings({ holds: false, pet: false, isLively: false }, undefined, random);
    for (const missing of ['sip', 'pet', 'cheer', 'wave']) expect(alone).not.toContain(missing);
  });

  it('keeps the bubble beside its head and inside the card, wherever it stands', () => {
    for (const width of [288, 343, 528]) for (const bubble of [80, 127]) for (let x = -(width / 2 - 46); x <= width / 2 - 46; x += 7) {
      const { left, isLeft } = saysPlace(x, width, bubble);
      expect(left).toBeGreaterThanOrEqual(8);
      expect(left + bubble).toBeLessThanOrEqual(width - 8);
      const middle = width / 2 + x;
      // Never over the face.
      if (width > 300) expect(isLeft ? middle - (left + bubble) : left - middle).toBeGreaterThanOrEqual(20);
    }
  });

  it('says it on the left when asked to and there is room, clear of the clothes', () => {
    expect(saysPlace(0, 375, 141).isLeft).toBe(false);
    expect(saysPlace(0, 375, 141, true)).toEqual({ left: 8.5, isLeft: true });
    expect(saysPlace(-60, 375, 141, true).isLeft).toBe(false);
  });

  it('is a sound puppet for every body and outfit, with both arms and no drink', () => {
    const parts: (keyof typeof OPTIONS)[] = ['build', 'height', 'top', 'bottom', 'shoes', 'hair', 'head'].filter((key) => key in OPTIONS) as (keyof typeof OPTIONS)[];
    for (const key of parts) for (const { id } of OPTIONS[key]) {
      // The hoodie's print is a bitmap, and its letters can say anything.
      const art = rigSvg({ ...DEFAULT_CHARACTER, top: 'camiseta', item: 'batido', [key]: id }, '', 0.5).replace(/href="data:[^"]+"/g, '');
      expect(art, `${key} ${id}`).not.toMatch(/NaN|undefined|\[object/);
      expect(art.match(/class="rg-arm"/g)).toHaveLength(2);
      expect(art).not.toContain('class="sip"');
      const ids = [...art.matchAll(/ id="([^"]+)"/g)].map(([, name]) => name);
      expect(new Set(ids).size).toBe(ids.length);
    }
  });

  it('takes something of its own in one hand only, and nothing unless it is given', () => {
    const art = rigSvg(DEFAULT_CHARACTER, '', 0, '<circle class="beer" r="1" />');
    expect(art.match(/class="rg-held"/g)).toHaveLength(1);
    expect(art.match(/class="beer"/g)).toHaveLength(1);
    expect(rigSvg(DEFAULT_CHARACTER)).not.toContain('rg-held');
  });
});
