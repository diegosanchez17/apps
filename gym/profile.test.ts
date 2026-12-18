import { describe, expect, it } from 'vitest';
import { migrate } from './data';
import { DEFAULT_CHARACTER } from './character';
import { navAvatar, profileHead, renderProfile } from './profile';

const now = new Date(2026, 11, 10, 18).getTime(); // A Thursday.

describe('Profile', () => {
  it('shows the level and what is left for the next one', () => {
    const data = migrate({});
    expect(profileHead(data)).toContain('1 entreno para el 2');
    data.sessions = Array.from({ length: 8 }, (_, i) => ({ id: `s${i}`, date: new Date(now).toISOString(), routineId: 'rutina-03', dayId: 'push', entries: {} }));
    expect(profileHead(data)).toContain('<b>Nivel 4</b> <span>En marcha</span>');
    expect(profileHead(data)).toContain('--done:0.5');
    expect(profileHead(data)).toContain('2 entrenos para el 5');
  });

  it('calls the character by its name, escaped, and asks for one only once it is made', () => {
    const data = migrate({});
    expect(profileHead(data)).not.toContain('pf-name');
    expect(profileHead(data)).not.toContain('Ponle nombre');
    data.character = { ...DEFAULT_CHARACTER };
    expect(profileHead(data)).toContain('Ponle nombre');
    data.characterName = '<i>Kiko';
    expect(profileHead(data)).toContain('&#60;i&#62;Kiko</p>');
    expect(profileHead(data)).not.toContain('Ponle nombre');
  });

  it('leaves «Ajustes» to the gear of the top bar', () => {
    const html = renderProfile(migrate({}), new Set());
    expect(html).toContain('profile-card');
    expect(html).not.toContain('data-action="settings"');
  });

  it('shows the numbers and the 26 medals, marking the new ones until seen', () => {
    const data = migrate({});
    data.sessions = [{ id: 's1', date: new Date(now).toISOString(), routineId: 'rutina-03', dayId: 'push', entries: {} }];
    const html = renderProfile(data, new Set());
    expect(html).toContain('1 de 26');
    expect(html.match(/data-medal="/g)).toHaveLength(26);
    expect(html.match(/md-new/g)).toHaveLength(1);
    expect(renderProfile(data, new Set(['entrenos-1']))).not.toContain('md-new');
    expect(html).not.toContain('wn-days');
  });

  it('draws the face of the character for the tab bar', () => {
    const svg = navAvatar(migrate({}));
    expect(svg).toContain('nav-face');
    expect(svg).toContain('viewBox="71 88 58 58"');
  });
});
