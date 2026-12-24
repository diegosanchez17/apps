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
    expect(html).toContain('<b>ana</b>');
  });

  it('says there are changes waiting to go up', () => {
    const html = renderSettings(data, { name: 'ana', pending: 2 });
    expect(html).toContain('Pendiente de subir');
    expect(html).not.toContain('Guardado en la nube');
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

  it('no longer has a «Datos» section: everything is in the account', () => {
    expect(html).not.toContain('id="st-data"');
    expect(html).not.toContain('data-action="export"');
    expect(html).not.toContain('data-action="import"');
    expect(html).not.toContain('data-action="wipe"');
  });

  it('puts «Cuenta» after the rest and «Cerrar sesión» last, as a red button', () => {
    expect(html.indexOf('id="st-account"')).toBeGreaterThan(html.indexOf('id="st-train"'));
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
    settings.markToday = true;
    saveSettings();
    storage.writeLocal('gym-settings', { theme: 'dark', markToday: true, celebration: 'fireworks' }, { dirty: false });
    refreshSettings();
    expect(settings).toEqual({ theme: 'dark', markToday: true, celebration: 'fireworks' });
    storage.writeLocal('gym-settings', { theme: 'gone', markToday: true, celebration: 'fireworks' }, { dirty: false });
    refreshSettings();
    expect(settings.theme).toBe('system');
  });
});
