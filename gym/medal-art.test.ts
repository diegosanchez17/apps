import { describe, expect, it } from 'vitest';
import type { Medal } from './achievements';
import { medalSvg } from './medal-art';

const medal = (over: Partial<Medal> = {}): Medal => ({
  id: 'entrenos-50', group: 'entrenos', tier: 2, glyph: 'kettlebell', title: '50 entrenos', detail: '', unlocked: true, have: 50, need: 50, ...over,
});
const ids = (svg: string) => [...svg.matchAll(/<linearGradient id="([^"]+)"/g)].map((m) => m[1]);

describe('Medal art', () => {
  it('gives every drawing its own gradient ids', () => {
    const a = ids(medalSvg(medal()));
    const b = ids(medalSvg(medal()));
    expect(a.length).toBeGreaterThan(0);
    expect(a.some((id) => b.includes(id))).toBe(false);
  });

  it('shows how far a locked medal is, with a lock', () => {
    const svg = medalSvg(medal({ unlocked: false, have: 23, need: 50 }));
    expect(svg).toContain('md-lock');
    const dash = svg.match(/class="md-arc"[^>]*stroke-dasharray="([\d.]+) ([\d.]+)"/)!;
    expect(Number(dash[1]) / Number(dash[2])).toBeCloseTo(23 / 50, 2);
  });

  it('puts one star per tier on an earned medal', () => {
    expect(medalSvg(medal({ tier: 3 })).match(/class="md-star"/g)).toHaveLength(3);
    expect(medalSvg(medal({ tier: 1 })).match(/class="md-star"/g)).toHaveLength(1);
    expect(medalSvg(medal({ tier: 3 }))).not.toContain('md-lock');
  });
});
