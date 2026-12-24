import { describe, expect, it } from 'vitest';
import { isTypingField, NAV_ITEMS, navFor, navHtml } from './nav';
import { brokenPaths } from './svg-paths.testing';

describe('Tab bar', () => {
  it('lists the four sections in order', () => {
    expect(NAV_ITEMS.map((item) => item.label)).toEqual(['Entreno', 'Progreso', 'Minimi', 'Amigos']);
  });

  it('keeps the tab of the section a screen belongs to', () => {
    expect(navFor('history')).toBe('stats');
    expect(navFor('days')).toBe('stats');
    expect(navFor('routines')).toBe('workout');
    for (const view of ['shop', 'settings', 'medals'] as const) expect(navFor(view)).toBe('profile');
    expect(navFor('friends')).toBe('friends');
  });

  it('marks only the current tab and shows the face on «Minimi»', () => {
    const html = navHtml('stats', '<svg/>');
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toMatch(/data-view="stats"[^>]*aria-current="page"/);
    expect(html).toMatch(/data-view="profile"[^>]*>\s*<svg\/>/);
  });

  it('hides only for fields that bring up the keyboard', () => {
    expect(isTypingField({ tagName: 'INPUT', type: 'number' })).toBe(true);
    expect(isTypingField({ tagName: 'INPUT', type: 'text' })).toBe(true);
    expect(isTypingField({ tagName: 'TEXTAREA' })).toBe(true);
    expect(isTypingField({ tagName: 'INPUT', type: 'checkbox' })).toBe(false);
    expect(isTypingField({ tagName: 'BUTTON' })).toBe(false);
    expect(isTypingField(null)).toBe(false);
  });
});

it('the plaza belongs to «Amigos»', () => {
  expect(navFor('plaza')).toBe('friends');
});

it('draws the bar with solid icons, whole and in the colour of the tab', () => {
  const icons = navHtml('workout', '').match(/<svg.*?<\/svg>/gs) ?? [];
  expect(icons).toHaveLength(3);
  for (const svg of icons) {
    expect(svg).toContain('fill="currentColor"');
    expect(brokenPaths(svg)).toEqual([]);
  }
});
