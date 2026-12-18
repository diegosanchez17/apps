// Preferences of the gym app (theme, celebration, suggested day) and the «Ajustes» view.
// They live apart from GymData (a backup does not carry them) but travel with the account like the rest.

import { createSyncedStore, currentStoreUser } from '../shared/storage';
import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { DEFAULT_CHARACTER } from './character';
import { characterSvg } from './character-art';
import type { GymData } from './data';
import { backupDue, backupLabel } from './backup';
import { effective, owns, SHOP_ITEMS, type Looks, type ShopKind } from './shop';

export type Theme = 'system' | 'light' | 'dark' | 'midnight' | 'sand' | 'forest' | 'lavender' | 'peach' | 'carbon' | 'abyss' | 'vino' | 'kawaii' | 'trainer';

export interface GymSettings {
  theme: Theme;
  // «Hoy» on the day that follows the last one trained (off: the routine is not done in a fixed order).
  markToday: boolean;
  // Bought in «Tienda»; `effective` sends anything not owned back to the default.
  celebration: string;
  // The last backup exported from this phone, and the last reminder to make one (ISO).
  lastBackupAt?: string;
  lastNudgeAt?: string;
}

const DEFAULTS: GymSettings = { theme: 'system', markToday: false, celebration: 'fireworks' };
const THEMES: Record<Theme, string> = { system: 'Como el móvil', light: 'Claro', dark: 'Oscuro', midnight: 'Medianoche', sand: 'Arena', forest: 'Bosque',
  lavender: 'Lavanda', peach: 'Melocotón', carbon: 'Carbón', abyss: 'Abismo', vino: 'Vino', kawaii: 'Hello Kitty', trainer: 'Pokémon',
};

// index.html reads this same key before the first paint, so a forced theme never flashes the other one.
const store = createSyncedStore<Partial<GymSettings>>('gym-settings', {});
export const settings: GymSettings = { ...DEFAULTS, ...store.load() };
if (!(settings.theme in THEMES)) settings.theme = 'system';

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

export type ToggleKey = 'markToday';

function toggleRow(key: ToggleKey, title: string, detail: string): string {
  return `
    <button class="pref pref-toggle" role="switch" aria-checked="${settings[key]}" data-setting="${key}">
      <span class="pref-text"><b>${title}</b><span>${detail}</span></span>
      <span class="switch" aria-hidden="true"></span>
    </button>`;
}

type Option = { value: string; label: string };

// The default first, then what you own of that kind.
const bought = (data: GymData, kind: ShopKind, free: string, freeLabel: string): Option[] =>
  [{ value: free, label: freeLabel }, ...SHOP_ITEMS.filter((item) => item.kind === kind && owns(data, item.id)).map((item) => ({ value: item.id, label: item.name }))];

function select(key: 'theme' | 'celebration', label: string, options: Option[], value: string): string {
  const items = options.map((option) => `<option value="${option.value}" ${option.value === value ? 'selected' : ''}>${escapeHtml(option.label)}</option>`).join('');
  return `<span class="select"><select data-setting="${key}" aria-label="${label}">${items}</select>${icon('chevron')}</span>`;
}

function storageSize(): string {
  let bytes = 0;
  try { bytes = (localStorage.getItem(`apps:u:${currentStoreUser()}:gym`)?.length ?? 0) * 2; } catch { /* Storage blocked. */ }
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

// The account in «Ajustes»: who is signed in and whether this phone's changes are already in the cloud.
export interface AccountInfo { email: string; pending: number }

function accountSection(account: AccountInfo): string {
  const synced = account.pending === 0;
  return `
      <section class="st-section" aria-labelledby="st-account">
        <h2 class="st-title" id="st-account">Cuenta</h2>
        <div class="st-group">
          <div class="pref">
            <span class="pref-text"><b>${escapeHtml(account.email)}</b>
              <span class="sync-state ${synced ? 'is-synced' : 'is-pending'}" data-sync-state>${synced ? 'Guardado en la nube' : 'Pendiente de subir'}</span></span>
          </div>
          <button type="button" class="pref" data-action="change-password">
            <span class="pref-text"><b>Cambiar contraseña</b><span>La que usas para entrar</span></span>
            ${icon('chevron')}
          </button>
          <button type="button" class="pref" data-action="logout">
            <span class="pref-text"><b>Cerrar sesión</b><span>Tus datos se quedan en tu cuenta</span></span>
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
  const sessions = data.sessions.length;
  const routines = data.routines.filter((routine) => !routine.archived).length;

  return `
    <div class="settings">
      ${accountSection(account)}
      <section class="st-section" aria-labelledby="st-look">
        <h2 class="st-title" id="st-look">Apariencia</h2>
        <div class="st-group">
          <button type="button" class="pref pref-character" data-action="character">
            ${characterSvg(data.character ?? DEFAULT_CHARACTER, { view: '71 88 58 58', shake: false, print: false })}
            <span class="pref-text"><b>Tu Minimi</b><span>${data.characterName ? escapeHtml(data.characterName) : data.character ? 'Sale en la intro y en tu perfil' : 'Crea el tuyo para la intro y tu perfil'}</span></span>
            ${icon('chevron')}
          </button>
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

      <section class="st-section" aria-labelledby="st-train">
        <h2 class="st-title" id="st-train">Entreno</h2>
        <div class="st-group">
          ${toggleRow('markToday', 'Marcar el día que toca', 'Etiqueta «Toca hoy» en el día siguiente al último que entrenaste')}
        </div>
      </section>

      <section class="st-section" aria-labelledby="st-data">
        <h2 class="st-title" id="st-data">Datos</h2>
        <div class="st-group">
          <div class="pref pref-stack">
            <span class="pref-text"><b>Copia de seguridad</b><span>Tus datos se guardan en tu cuenta. Una copia extra en Archivos o iCloud Drive nunca sobra. ${backupLabel(settings.lastBackupAt, Date.now())}${backupDue(data.sessions, settings.lastBackupAt, Date.now()) ? ' <strong class="backup-due">Toca hacer una.</strong>' : ''}</span></span>
            <div class="backup-actions">
              <button class="btn" data-action="export">${icon('download')} Exportar</button>
              <button class="btn" data-action="import">${icon('upload')} Importar</button>
            </div>
          </div>
          <div class="pref pref-stack">
            <span class="pref-text"><b>Borrar todos los datos</b><span>Entrenos, rutinas y ejercicios. No se puede deshacer.</span></span>
            <button class="btn btn-danger" data-action="wipe">${icon('trash')} Borrar datos</button>
          </div>
        </div>
        <p class="st-note">${sessions} ${sessions === 1 ? 'entreno' : 'entrenos'} · ${routines} ${routines === 1 ? 'rutina' : 'rutinas'} · ${escapeHtml(storageSize())} en este móvil</p>
      </section>
    </div>`;
}
