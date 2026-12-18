// «Cuenta» in «Ajustes»: the username signed in, the sync state, changing the password and signing out.

import './auth.css';
import { askConfirm } from '../shared/confirm';
import { showToast } from '../shared/toast';
import { currentStoreUser, flushPending, onSyncChange, pendingNamespaces, setStoreUser } from '../shared/storage';
import { changePassword, supabase } from './cloud';
import { dismissSheet, openSheet } from './sheet';
import type { AccountInfo } from './settings';
import { rememberCharacter } from './last-character';
import { displayName } from './username';

const MIN_PASSWORD = 8;
let email = '';

// The email comes from the saved session (no network needed); until then, and offline with an expired session,
// a generic label.
export function loadAccount(onReady: () => void): void {
  void supabase().auth.getSession().then(({ data }) => {
    email = data.session?.user.email ?? '';
    onReady();
  }, () => {});
  // The state in «Ajustes» follows the uploads without redrawing the whole view.
  onSyncChange((pending) => {
    for (const label of document.querySelectorAll<HTMLElement>('[data-sync-state]')) {
      label.textContent = pending ? 'Pendiente de subir' : 'Guardado en la nube';
      label.classList.toggle('is-synced', !pending);
      label.classList.toggle('is-pending', !!pending);
    }
  });
}

export const accountInfo = (): AccountInfo => ({ name: displayName(email) || 'Tu cuenta', pending: pendingNamespaces().length });

export function openPasswordSheet(): void {
  openSheet(`
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      <div class="ex-titles"><h2 id="sheet-title">Cambiar contraseña</h2></div>
      <button type="button" class="btn sheet-done" data-sheet-close>Cancelar</button>
    </div>
    <form class="pw-form" novalidate>
      <label class="auth-field"><span>Contraseña actual</span>
        <input name="current" type="password" autocomplete="current-password" required />
      </label>
      <label class="auth-field"><span>Contraseña nueva</span>
        <input name="next" type="password" autocomplete="new-password" minlength="${MIN_PASSWORD}" required />
      </label>
      <p class="auth-error" role="alert" hidden></p>
      <button type="submit" class="btn auth-submit">Guardar contraseña</button>
    </form>`, {
    initialFocus: (body) => body.querySelector<HTMLElement>('input'),
    setup: (body) => {
      const form = body.querySelector<HTMLFormElement>('.pw-form')!;
      const current = form.elements.namedItem('current') as HTMLInputElement;
      const next = form.elements.namedItem('next') as HTMLInputElement;
      const error = form.querySelector<HTMLElement>('.auth-error')!;
      const submit = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
      const showError = (text: string): void => { error.textContent = text; error.hidden = !text; };
      form.addEventListener('submit', async (event) => {
        event.preventDefault();
        showError('');
        submit.disabled = true;
        try {
          const problem = await changePassword(current.value, next.value, MIN_PASSWORD);
          if (problem) {
            showError(problem);
            (problem.includes('actual') ? current : next).focus();
            return;
          }
          dismissSheet();
          showToast('Contraseña cambiada', 'Úsala la próxima vez que entres');
        } finally {
          submit.disabled = false;
        }
      });
    },
  });
}

// Uploads what is waiting first; if something still could not go up, it asks, since signing out drops this
// phone's copy of the account.
export async function signOut(): Promise<void> {
  await flushPending();
  if (pendingNamespaces().length && !await askConfirm({
    title: '¿Cerrar sesión?',
    detail: 'Hay cambios sin subir. Si cierras sesión ahora, se pierden.',
    action: 'Cerrar sesión',
  })) return;
  const user = currentStoreUser();
  rememberCharacter();
  try { await supabase().auth.signOut({ scope: 'local' }); } catch { /* Offline: the local session goes anyway. */ }
  if (user) {
    const prefix = `apps:u:${user}:`;
    for (const key of Object.keys(localStorage)) if (key.startsWith(prefix)) localStorage.removeItem(key);
  }
  setStoreUser(null);
  location.reload();
}
