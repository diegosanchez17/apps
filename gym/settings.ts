// Preferences of the gym app (theme, celebration) and the «Ajustes» view.
// They live apart from GymData but travel with the account like the rest.

import { createSyncedStore } from '../shared/storage';
import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import type { GymData } from './data';
import { effective, owns, SHOP_ITEMS, type Looks, type ShopKind } from './shop';

export type Theme = 'system' | 'light' | 'dark' | 'midnight' | 'sand' | 'forest' | 'lavender' | 'peach' | 'carbon' | 'abyss' | 'vino' | 'kawaii' | 'trainer';

export interface GymSettings {
  theme: Theme;
  // Bought in «Tienda»; `effective` sends anything not owned back to the default.
  celebration: string;
}

const DEFAULTS: GymSettings = { theme: 'system', celebration: 'fireworks' };
const THEMES: Record<Theme, string> = { system: 'Como el móvil', light: 'Claro', dark: 'Oscuro', midnight: 'Medianoche', sand: 'Arena', forest: 'Bosque',
  lavender: 'Lavanda', peach: 'Melocotón', carbon: 'Carbón', abyss: 'Abismo', vino: 'Vino', kawaii: 'Hello Kitty', trainer: 'Pokémon',
};

// index.html reads this same key before the first paint, so a forced theme never flashes the other one.
const store = createSyncedStore<Partial<GymSettings>>('gym-settings', {});
export const settings: GymSettings = { ...DEFAULTS, ...store.load() };
fixTheme();

function fixTheme(): void {
  if (!(settings.theme in THEMES)) settings.theme = 'system';
}

// Chosen on another phone meanwhile.
export function refreshSettings(): void {
  if (store.refresh(settings)) fixTheme();
}

export function saveSettings(): void {
  store.save(settings);
}

// What applies on this phone right now, given what the backup says you own.
export const looks = (data: GymData): Looks => effective(settings, data);

export function applyTheme(data: GymData): void {
  const root = document.documentElement;
  const { theme } = looks(data);
  if (theme === 'system') delete root.dataset.theme;
  else root.dataset.theme = theme;
}

// ---- End of a rest ----

export function restFinished(): void {
  navigator.vibrate?.([200, 100, 200]);
}

// ---- Screen awake while training ----

let lock: WakeLockSentinel | null = null;
let wanted = false;

export async function keepScreenOn(want: boolean): Promise<void> {
  wanted = want && 'wakeLock' in navigator;
  if (wanted && !lock && document.visibilityState === 'visible') {
    try {
      const sentinel = await navigator.wakeLock.request('screen');
      // The view may have changed while the request was pending.
      if (!wanted || lock) { void sentinel.release(); return; }
      lock = sentinel;
      sentinel.addEventListener('release', () => { if (lock === sentinel) lock = null; });
    } catch {
      // Battery saver or a denied permission: the screen just follows its usual timeout.
    }
  } else if (!wanted && lock) {
    const old = lock;
    lock = null;
    void old.release();
  }
}

// The system drops the lock when the app goes to the background; take it again on return.
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && wanted) void keepScreenOn(true);
});

// ---- View ----

type Option = { value: string; label: string };

// The default first, then what you own of that kind.
const bought = (data: GymData, kind: ShopKind, free: string, freeLabel: string): Option[] =>
  [{ value: free, label: freeLabel }, ...SHOP_ITEMS.filter((item) => item.kind === kind && owns(data, item.id)).map((item) => ({ value: item.id, label: item.name }))];

function select(key: 'theme' | 'celebration', label: string, options: Option[], value: string): string {
  const items = options.map((option) => `<option value="${option.value}" ${option.value === value ? 'selected' : ''}>${escapeHtml(option.label)}</option>`).join('');
  return `<span class="select"><select data-setting="${key}" aria-label="${label}">${items}</select>${icon('chevron')}</span>`;
}

// The account in «Ajustes»: who is signed in and whether this phone's changes are already in the cloud.
export interface AccountInfo { name: string; pending: number }

function accountSection(account: AccountInfo): string {
  const synced = account.pending === 0;
  return `
      <section class="st-section" aria-labelledby="st-account">
        <h2 class="st-title" id="st-account">Cuenta</h2>
        <div class="st-group">
          <div class="pref">
            <span class="pref-text"><b>${escapeHtml(account.name)}</b></span>
            <span class="sync-state ${synced ? 'is-synced' : 'is-pending'}" data-sync-state>${synced ? 'Guardado en la nube' : 'Pendiente de subir'}</span>
          </div>
          <button type="button" class="pref" data-action="change-password">
            <span class="pref-text"><b>Cambiar contraseña</b><span>La que usas para entrar</span></span>
            ${icon('chevron')}
          </button>
        </div>
      </section>`;
}

export function renderSettings(data: GymData, account: AccountInfo): string {
  const current = looks(data);
  const themes = (Object.entries(THEMES) as [Theme, string][])
    .filter(([value]) => ['system', 'light', 'dark'].includes(value) || owns(data, value))
    .map(([value, label]) => ({ value, label }));

  return `
    <div class="settings">
      <section class="st-section" aria-labelledby="st-look">
        <h2 class="st-title" id="st-look">Apariencia</h2>
        <div class="st-group">
          <label class="pref">
            <span class="pref-text"><b>Tema</b><span>${themes.length > 3 ? 'Incluye los de la Tienda' : 'Fondo claro u oscuro'}</span></span>
            ${select('theme', 'Tema', themes, current.theme)}
          </label>
          <label class="pref">
            <span class="pref-text"><b>Celebración</b><span>Al terminar entrenos y juegos</span></span>
            ${select('celebration', 'Celebración', bought(data, 'celebration', 'fireworks', 'Fuegos artificiales'), current.celebration)}
          </label>
        </div>
      </section>

      ${accountSection(account)}

      <button type="button" class="st-logout" data-action="logout">Cerrar sesión</button>
    </div>`;
}
