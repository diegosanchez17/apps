// On iPhone, Safari lets sticky bars inside the sheet's own scroll slip away. The bank keeps its title bar and search
// out of the scroll instead: only what is under them scrolls (bank-browser.ts, gym.css).
import { describe, expect, it } from 'vitest';
import css from './gym.css?raw';
import source from './bank-browser.ts?raw';

describe('exercise bank header on iPhone', () => {
  it('scrolls only the content under the title bar and search', () => {
    expect(source).toContain(`body.classList.add('is-pinned')`);
    expect(source).toMatch(/<div class="bb-scroll"><div class="bb-body" id="bb-results">/);
    expect(source).toMatch(/<div class="bb-scroll">\$\{bankInfoBody\(exercise\)\}<\/div>/);
    expect(source).toContain(`const scroller = (): HTMLElement | null => body.querySelector<HTMLElement>('.bb-scroll');`);
  });

  it('lays the sheet out as a fixed top and a scrolling rest', () => {
    expect(css).toMatch(/\.sheet-panel:has\(> \.sheet-body\.is-pinned\) \{[^}]*display: flex;[^}]*overflow: hidden;/);
    expect(css).toMatch(/\.sheet-body\.is-pinned \{[^}]*display: flex;[^}]*min-height: 0;/);
    expect(css).toMatch(/\.sheet-body\.is-pinned > :is\(\.sheet-grab, \.sheet-head, \.ex-top\) \{[^}]*position: relative;/);
    expect(css).toMatch(/\.bb-scroll \{[^}]*overflow-y: auto;[^}]*min-height: 0;/);
    // The picker keeps its steady height.
    expect(css).toMatch(/\.sheet-body\.is-pinned\.is-picker \{ min-height: min\(620px, 78dvh\); \}/);
  });
});
