import { describe, expect, it } from 'vitest';
import { migrate } from './data';
import { DEFAULT_CHARACTER } from './character';
import { drawerHead } from './drawer';

const now = new Date(2026, 11, 10, 18).getTime(); // A Thursday.

describe('Side menu', () => {
  it('calls the character by its name, escaped, and asks for one only once it is made', () => {
    const data = migrate({});
    expect(drawerHead(data, undefined, now)).not.toContain('dw-name');
    expect(drawerHead(data, undefined, now)).toContain('dw-says');
    expect(drawerHead(data, undefined, now)).not.toContain('Ponle nombre');
    data.character = { ...DEFAULT_CHARACTER };
    expect(drawerHead(data, undefined, now)).toContain('Ponle nombre');
    data.characterName = '<i>Kiko';
    expect(drawerHead(data, undefined, now)).toContain('&#60;i&#62;Kiko</p>');
    expect(drawerHead(data, undefined, now)).not.toContain('Ponle nombre');
  });
});
