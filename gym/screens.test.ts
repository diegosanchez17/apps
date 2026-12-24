import { describe, expect, it } from 'vitest';
import { parentOf, rootOf, titleOf, type View } from './screens';

describe('Screens', () => {
  it('knows which screen each one was opened from', () => {
    expect(parentOf('routines')).toBe('workout');
    for (const view of ['shop', 'settings', 'medals'] as const) expect(parentOf(view)).toBe('profile');
    expect(parentOf('plaza')).toBe('friends');
    for (const view of ['workout', 'stats', 'days', 'history', 'profile', 'friends'] as const) expect(parentOf(view)).toBeUndefined();
  });

  it('knows the first screen of its tab', () => {
    const roots: [View, View][] = [['routines', 'workout'], ['history', 'stats'], ['days', 'stats'], ['shop', 'profile'], ['plaza', 'friends'], ['workout', 'workout']];
    for (const [view, root] of roots) expect(rootOf(view)).toBe(root);
  });

  it('names them', () => {
    expect((['workout', 'history', 'stats', 'days', 'routines', 'shop', 'profile', 'settings', 'medals', 'friends', 'plaza'] as const).map(titleOf))
      .toEqual(['Entreno', 'Progreso', 'Progreso', 'Progreso', 'Rutinas', 'Tienda', 'Minimi', 'Ajustes', 'Logros', 'Amigos', 'Plaza Minimi']);
  });
});
