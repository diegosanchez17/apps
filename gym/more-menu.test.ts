import { describe, expect, it } from 'vitest';
import { moreMenuHtml, opensUp } from './more-menu';

describe('⋯ menu', () => {
  it('starts closed and out of reach, with its actions carrying the exercise', () => {
    const html = moreMenuHtml({ key: 'ex-id', id: 'press', name: 'Press <banca>', items: [
      { action: 'note-open', icon: 'note', label: 'Añadir nota' },
      { action: 'today-skip', icon: 'skip', label: 'Saltar ejercicio', hint: 'solo hoy', disabled: true },
    ] });
    expect(html).toContain('aria-expanded="false"');
    expect(html).toMatch(/role="menu"[^>]* inert/);
    expect(html).toContain('Más opciones de Press &#60;banca');
    expect(html).toMatch(/data-action="today-skip" data-ex-id="press" disabled/);
  });

  it('opens down when it fits, up when the foot of the screen is in the way, and down again with no room above', () => {
    expect(opensUp({ top: 300, bottom: 334 }, 160, 700, 60)).toBe(false);
    expect(opensUp({ top: 600, bottom: 634 }, 160, 700, 60)).toBe(true);
    expect(opensUp({ top: 100, bottom: 134 }, 160, 200, 60)).toBe(false);
  });
});
