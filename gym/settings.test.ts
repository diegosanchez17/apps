import { describe, expect, it, vi } from 'vitest';
import { migrate } from './data';

// settings.ts listens to the page on import (screen lock); the view itself is plain HTML.
vi.stubGlobal('document', { addEventListener: () => {}, visibilityState: 'visible' });
const { renderSettings } = await import('./settings');

describe('renderSettings: account', () => {
  const data = migrate({ sessions: [] });

  it('says everything is in the cloud when nothing is pending', () => {
    const html = renderSettings(data, { name: 'ana', pending: 0 });
    expect(html).toContain('Guardado en la nube');
    expect(html).toContain('>ana</b>');
  });

  it('says there are changes waiting to go up', () => {
    const html = renderSettings(data, { name: 'ana', pending: 2 });
    expect(html).toContain('Pendiente de subir');
    expect(html).not.toContain('Guardado en la nube');
  });

  it('gives the workouts to take away, once there are some', () => {
    expect(renderSettings(data, { name: 'ana', pending: 0 })).not.toContain('data-action="download-workouts"');
    const some = migrate({ sessions: [] });
    some.sessions = [{ id: 's', date: new Date().toISOString(), routineId: 'rutina-03', dayId: 'push', entries: {} }];
    expect(renderSettings(some, { name: 'ana', pending: 0 })).toContain('data-action="download-workouts"');
  });

  it('offers to change the password and to sign out', () => {
    const html = renderSettings(data, { name: 'ana', pending: 0 });
    expect(html).toContain('data-action="change-password"');
    expect(html).toContain('data-action="logout"');
  });
});

describe('renderSettings: layout', () => {
  const data = migrate({ sessions: [] });
  const html = renderSettings(data, { name: 'ana', pending: 0 });

  it('leaves the Minimi to its own screen, and the day that comes next to «Entreno»', () => {
    expect(html).not.toContain('data-action="character"');
    expect(html).not.toContain('Marcar el día');
  });

  it('no longer has a «Datos» section: everything is in the account', () => {
    expect(html).not.toContain('id="st-data"');
    expect(html).not.toContain('data-action="export"');
    expect(html).not.toContain('data-action="import"');
    expect(html).not.toContain('data-action="wipe"');
  });

  it('is a list of lines, each with what is chosen at its end, in one block per section', () => {
    expect(html.match(/<ul class="hm-list blk">/g)).toHaveLength(2);
    expect(html.match(/class="li"/g)).toHaveLength(4);
    expect(html).not.toContain('class="pref"');
  });

  it('puts «Cuenta» after the rest and «Cerrar sesión» last, as a red button', () => {
    expect(html.indexOf('id="st-account"')).toBeGreaterThan(html.indexOf('id="st-look"'));
    expect(html.indexOf('data-action="logout"')).toBeGreaterThan(html.indexOf('data-action="change-password"'));
    expect(html).toMatch(/<button[^>]*class="[^"]*st-logout[^"]*"[^>]*data-action="logout"[^>]*>[^<]*Cerrar sesión<\/button>\s*<\/div>\s*$/);
  });
});

describe('refreshSettings', () => {
  it('brings in what another phone chose', async () => {
    const map = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); }, removeItem: (k: string) => { map.delete(k); } });
    vi.resetModules();
    const storage = await import('../shared/storage');
    storage.setStoreUser('a');
    const { refreshSettings, saveSettings, settings } = await import('./settings');
    settings.theme = 'light';
    saveSettings();
    // `markToday` was an option once: phones that still have it saved lose nothing and see nothing.
    storage.writeLocal('gym-settings', { theme: 'dark', markToday: true, celebration: 'fireworks' }, { dirty: false });
    refreshSettings();
    expect(settings).toMatchObject({ theme: 'dark', celebration: 'fireworks' });
    storage.writeLocal('gym-settings', { theme: 'gone', markToday: true, celebration: 'fireworks' }, { dirty: false });
    refreshSettings();
    expect(settings.theme).toBe('system');
  });
});
