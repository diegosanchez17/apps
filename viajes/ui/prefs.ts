// Device preferences: theme, reduced motion and the currency new trips start with.
// They live in this browser only (not in backups) and are applied to <html> as data attributes.
// index.html repeats the theme part inline so the first paint already has the right colours.
import { createStore } from '../../shared/storage';

export type Theme = 'system' | 'light' | 'dark';

export interface Prefs {
  theme: Theme;
  reduceMotion: boolean;
  currency: string;
}

const DEFAULTS: Prefs = { theme: 'system', reduceMotion: false, currency: 'EUR' };
// Same key the inline script in index.html reads: apps:viajes-prefs.
const store = createStore<Partial<Prefs>>('viajes-prefs', {});
let prefs: Prefs = { ...DEFAULTS, ...store.load() };

const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

export function getPrefs(): Readonly<Prefs> {
  return prefs;
}

export function setPref<K extends keyof Prefs>(key: K, value: Prefs[K]): void {
  prefs = { ...prefs, [key]: value };
  store.save(prefs);
  applyPrefs();
}

export function resolvedTheme(): 'light' | 'dark' {
  if (prefs.theme === 'system') return darkQuery.matches ? 'dark' : 'light';
  return prefs.theme;
}

/** Writes the preferences onto <html>; fires `themechange` when the colours actually change. */
export function applyPrefs(): void {
  const root = document.documentElement;
  const theme = resolvedTheme();
  const changed = root.dataset.theme !== theme;
  root.dataset.theme = theme;
  root.dataset.motion = prefs.reduceMotion ? 'reduce' : 'auto';
  // The opening screen keeps the top bar blue until it starts to open (main.ts calls this again then).
  if (!root.classList.contains('splashing')) document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    meta.content = theme === 'dark' ? '#141213' : '#ffffff';
    meta.removeAttribute('media');
  });
  if (changed) window.dispatchEvent(new Event('themechange'));
}

// Following the phone: repaint when it switches between light and dark.
darkQuery.addEventListener('change', () => {
  if (prefs.theme === 'system') applyPrefs();
});
