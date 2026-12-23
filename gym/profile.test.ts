import { describe, expect, it } from 'vitest';
import { migrate } from './data';
import { DEFAULT_CHARACTER } from './character';
import { medalPreview, navAvatar, profileHead, renderMedals, renderProfile } from './profile';
import type { Medal } from './achievements';

const now = new Date(2026, 11, 10, 18).getTime(); // A Thursday.

describe('Profile', () => {
  it('shows the level and what is left for the next one', () => {
    const data = migrate({ sessions: [] });
    expect(profileHead(data)).toContain('1 entreno para el 2');
    data.sessions = Array.from({ length: 8 }, (_, i) => ({ id: `s${i}`, date: new Date(now).toISOString(), routineId: 'rutina-03', dayId: 'push', entries: {} }));
    expect(profileHead(data)).toContain('<b>Nivel 4</b> <span>En marcha</span>');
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
    expect(profileHead(data)).toContain('&#60;i&#62;Kiko</p>');
    expect(profileHead(data)).not.toContain('Ponle nombre');
  });

  it('writes nothing over the house: only the Minimi stands in it', () => {
    const data = migrate({ sessions: [], character: DEFAULT_CHARACTER, characterName: 'Kiko' });
    const [stage, words] = profileHead(data, now).split('class="pf-id"');
    expect(stage).toMatch(/class="home"[\s\S]*class="pf-me"/);
    expect(stage).not.toMatch(/Kiko|Nivel|pf-week/);
    for (const word of ['Kiko', 'Nivel 1', 'pf-week']) expect(words).toContain(word);
  });

  it('leaves «Ajustes» to the gear of the top bar', () => {
    const html = renderProfile(migrate({ sessions: [] }), new Set());
    expect(html).toContain('profile-card');
    expect(html).not.toContain('data-action="settings"');
  });

  it('keeps the card of «Amigos» between the numbers and the medals', () => {
    const html = renderProfile(migrate({ sessions: [] }), new Set(), '<i id="friends"></i>');
    expect(html.indexOf('pf-stats')).toBeLessThan(html.indexOf('id="friends"'));
    expect(html.indexOf('id="friends"')).toBeLessThan(html.indexOf('trophies-card'));
  });

  it('shows the numbers and the 26 medals on their screen, marking the new ones until seen', () => {
    const data = migrate({ sessions: [] });
    data.sessions = [{ id: 's1', date: new Date(now).toISOString(), routineId: 'rutina-03', dayId: 'push', entries: {} }];
    const html = renderMedals(data, new Set());
    expect(html).toContain('1 de 26');
    expect(html.match(/data-medal="/g)).toHaveLength(26);
    expect(html.match(/md-new/g)).toHaveLength(1);
    expect(renderMedals(data, new Set(['entrenos-1']))).not.toContain('md-new');
  });

  it('shows this week on the card, small, the trained days filled as in «Progreso»', () => {
    const data = migrate({ sessions: [] });
    data.sessions = [{ id: 's1', date: new Date(now).toISOString(), routineId: 'rutina-03', dayId: 'push', entries: {} }];
    const html = profileHead(data, now);
    const week = html.match(/<ol class="pf-week" aria-label="Esta semana">([\s\S]*?)<\/ol>/)?.[1] ?? '';
    expect(week.match(/<li/g)).toHaveLength(7);
    expect(week.match(/is-done/g)).toHaveLength(1);
    expect(week).toContain('jueves (hoy): entrenado');
  });

  it('draws the face of the character for the tab bar', () => {
    const svg = navAvatar(migrate({ sessions: [] }));
    expect(svg).toContain('nav-face');
    expect(svg).toContain('viewBox="71 88 58 58"');
  });
});

describe('Medal preview', () => {
  const medal = (id: string, extra: Partial<Medal>): Medal =>
    ({ id, group: 'entrenos', tier: 1, glyph: 'dumbbell', title: id, detail: '', unlocked: false, have: 0, need: 10, ...extra });

  it('shows the last three earned, newest first, dated ones before undated', () => {
    const medals = [
      medal('a', { unlocked: true, at: '2026-03-01T10:00:00.000Z' }),
      medal('b', { unlocked: true }),
      medal('c', { unlocked: true, at: '2026-05-01T10:00:00.000Z' }),
      medal('d', { unlocked: true, at: '2026-04-01T10:00:00.000Z' }),
      medal('e', { unlocked: true, at: '2026-02-01T10:00:00.000Z' }),
    ];
    expect(medalPreview(medals).recent.map((m) => m.id)).toEqual(['c', 'd', 'a']);
  });

  it('picks as next the locked medal closest to done, the smaller goal on a tie', () => {
    const medals = [
      medal('far', { have: 1, need: 50 }),
      medal('half-big', { have: 10, need: 20 }),
      medal('half-small', { have: 5, need: 10 }),
      medal('done', { unlocked: true, have: 10, need: 10 }),
    ];
    expect(medalPreview(medals).next?.id).toBe('half-small');
    expect(medalPreview([medal('x', { unlocked: true })]).next).toBeUndefined();
  });

  it('puts a card on the profile instead of every medal, with the count and a dot for unseen ones', () => {
    const data = migrate({ sessions: [] });
    data.sessions = [{ id: 's', date: new Date(now).toISOString(), routineId: 'rutina-03', dayId: 'push', entries: {} }];
    const html = renderProfile(data, new Set());
    expect(html).toContain('data-action="medals"');
    expect(html).toContain('1 de 26');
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
