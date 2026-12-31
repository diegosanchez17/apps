import { describe, expect, it } from 'vitest';
import { migrate } from './data';
import { DEFAULT_CHARACTER } from './character';
import { navAvatar, profileHead, renderMedals, renderProfile } from './profile';

const now = new Date(2026, 11, 10, 18).getTime(); // A Thursday.

describe('Profile', () => {
  it('shows the level and what is left for the next one', () => {
    const data = migrate({ sessions: [] });
    expect(profileHead(data)).toContain('1 entreno para el 2');
    data.sessions = Array.from({ length: 8 }, (_, i) => ({ id: `s${i}`, date: new Date(now).toISOString(), routineId: 'rutina-03', dayId: 'push', entries: {} }));
    expect(profileHead(data)).toMatch(/<small>Nivel<\/small> <b class="x">4<\/b>[\s\S]*En marcha/);
    expect(profileHead(data)).toContain('--done:0.5');
    expect(profileHead(data)).toContain('2 entrenos para el 5');
  });

  it('calls the character by its name, escaped, and asks for one only once it is made', () => {
    const data = migrate({ sessions: [] });
    expect(profileHead(data)).not.toContain('pf-name');
    expect(profileHead(data)).not.toContain('Ponle nombre');
    data.character = { ...DEFAULT_CHARACTER };
    expect(profileHead(data)).toContain('Ponle nombre');
    data.characterName = '<i>Kiko';
    expect(profileHead(data)).toContain('&#60;i&#62;Kiko</h2>');
    expect(profileHead(data)).not.toContain('Ponle nombre');
  });

  it('writes nothing over the house: only the Minimi stands in it', () => {
    const data = migrate({ sessions: [], character: DEFAULT_CHARACTER, characterName: 'Kiko' });
    const [stage, words] = profileHead(data, now).split('class="pf-id blk"');
    expect(stage).toMatch(/class="home is-tall"[\s\S]*class="pf-me"/);
    expect(stage).not.toMatch(/Kiko|Nivel/);
    for (const word of ['Kiko', '<small>Nivel</small> <b class="x">1</b>']) expect(words).toContain(word);
  });

  it('opens «Tienda» from the coins and «Ajustes» from the gear, over the house', () => {
    const html = renderProfile(migrate({ sessions: [] }), new Set(), now);
    const room = html.slice(0, html.indexOf('class="pf-id blk"'));
    expect(room).toMatch(/class="pill pf-coins" data-action="open" data-view="shop" aria-label="Tienda. Tienes \d+ monedas"/);
    expect(room).toContain('data-view="settings"');
  });

  it('opens the editor from the Minimi itself, and has who it is in a block', () => {
    const html = renderProfile(migrate({ sessions: [], character: DEFAULT_CHARACTER, characterName: 'Kiko' }), new Set(), now);
    expect(html.match(/data-character(?!=)/g)).toHaveLength(1);
    expect(html).toContain('class="pf-me" data-character aria-label="Editar tu Minimi"');
    expect(html).toContain('class="pf-id blk"');
    expect(html.match(/data-view="shop"/g)).toHaveLength(1);
  });

  it('leaves the totals to «Progreso» and the week to «Entreno»', () => {
    const data = migrate({ sessions: [] });
    data.sessions = [{ id: 's1', date: new Date(now).toISOString(), routineId: 'rutina-03', dayId: 'push', entries: {}, durationSeconds: 3600 }];
    const html = renderProfile(data, new Set(), now);
    expect(html).not.toMatch(/entrenadas|racha|Esta semana/);
  });

  it('shows the numbers and the 26 medals on their screen, marking the new ones until seen', () => {
    const data = migrate({ sessions: [] });
    data.sessions = [{ id: 's1', date: new Date(now).toISOString(), routineId: 'rutina-03', dayId: 'push', entries: {} }];
    const html = renderMedals(data, new Set());
    expect(html).toContain('1 de 26');
    expect(html.match(/data-medal="/g)).toHaveLength(26);
    expect(html.match(/<div class="md-grid blk">/g)).toHaveLength(html.match(/class="md-group"/g)!.length);
    expect(html.match(/md-new/g)).toHaveLength(1);
    expect(renderMedals(data, new Set(['entrenos-1']))).not.toContain('md-new');
  });

  it('draws the face of the character for the tab bar', () => {
    const svg = navAvatar(migrate({ sessions: [] }));
    expect(svg).toContain('nav-face');
    expect(svg).toContain('viewBox="71 88 58 58"');
  });
});

describe('The medals in the house', () => {
  it('are a corner of it that opens them all, with the count said and a dot for unseen ones', () => {
    const data = migrate({ sessions: [] });
    data.sessions = [{ id: 's', date: new Date(now).toISOString(), routineId: 'rutina-03', dayId: 'push', entries: {} }];
    const html = renderProfile(data, new Set());
    expect(html).toMatch(/class="pf-cups is-new" data-action="open" data-view="medals"[^>]*aria-label="Logros: 1 de 26, hay nuevos"/);
    expect(html.match(/data-view="medals"/g)).toHaveLength(1);
    expect(html).toContain('md-new');
    expect(html).not.toContain('class="md-group"');
    expect(renderProfile(data, new Set(['entrenos-1']))).not.toContain('md-new');
  });

  it('lists every medal by group on its own screen', () => {
    const html = renderMedals(migrate({ sessions: [] }), new Set());
    expect(html.match(/data-medal=/g)).toHaveLength(26);
    expect(html).toContain('class="md-group"');
  });
});
