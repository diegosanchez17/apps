import { describe, expect, it } from 'vitest';
import { coverStyle } from './cover';

describe('coverStyle', () => {
  it('is deterministic and varies by seed', () => {
    expect(coverStyle('abc')).toBe(coverStyle('abc'));
    const styles = new Set(['a', 'b', 'c', 'd', 'e', 'f'].map((s) => coverStyle(s)));
    expect(styles.size).toBeGreaterThan(1);
    expect(coverStyle('abc')).toContain('linear-gradient');
  });
  it('without a photo is a solid palette colour with grain, not an angled gradient', () => {
    const style = coverStyle('abc');
    expect(style).not.toMatch(/d+deg/);
    expect(style).toContain('data:image/svg+xml');
  });
  it('uses the photo when there is one', () => {
    expect(coverStyle('abc', 'blob:x')).toContain('url("blob:x")');
  });
});
