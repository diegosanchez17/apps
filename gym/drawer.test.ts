import { describe, expect, it } from 'vitest';
import { migrate } from './data';
import { DEFAULT_CHARACTER } from './character';
import { drawerHead } from './drawer';

const now = new Date(2026, 11, 10, 18).getTime(); // A Thursday.

describe('Side menu', () => {
  it('shows the level and what is left for the next one', () => {
    const data = migrate({});
    expect(drawerHead(data, now)).toContain('1 entreno para el 2');
    data.sessions = Array.from({ length: 8 }, (_, i) => ({ id: `s${i}`, date: new Date(now).toISOString(), routineId: 'rutina-03', dayId: 'push', entries: {} }));
    expect(drawerHead(data, now)).toContain('<b>Nivel 4</b> <span>En marcha</span>');
    expect(drawerHead(data, now)).toContain('--done:0.5');
    expect(drawerHead(data, now)).toContain('2 entrenos para el 5');
  });

  it('calls the character by its name, escaped, and asks for one only once it is made', () => {
    const data = migrate({});
    expect(drawerHead(data, now)).not.toContain('dw-name');
    expect(drawerHead(data, now)).not.toContain('Ponle nombre');
    data.character = { ...DEFAULT_CHARACTER };
    expect(drawerHead(data, now)).toContain('Ponle nombre');
    data.characterName = '<i>Kiko';
    expect(drawerHead(data, now)).toContain('&#60;i&#62;Kiko</p>');
    expect(drawerHead(data, now)).not.toContain('Ponle nombre');
  });
});
