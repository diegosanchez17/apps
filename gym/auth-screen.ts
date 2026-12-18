// «Entrar» / «Crear cuenta»: username and password against Supabase Auth (the username becomes a hidden email, see
// username.ts). Without emails (see supabase/README.md),
// a new account goes straight in and a forgotten password is changed by hand in Supabase.

import './auth.css';
import { characterSvg } from './character-art';
import { DEFAULT_CHARACTER } from './character';
import { authError, supabase } from './cloud';
import { isValidUsername, normalizeUsername, usernameToEmail } from './username';

type Mode = 'signin' | 'signup';
const MIN_PASSWORD = 8;

export function renderAuthScreen(root: HTMLElement, onDone: (userId: string) => void): void {
  let mode: Mode = 'signin';
  root.innerHTML = `
    <main class="auth">
      <div class="auth-guy" aria-hidden="true">${characterSvg(DEFAULT_CHARACTER, { view: '40 82 120 174', print: false })}</div>
      <h1 class="auth-title">Gimnasio</h1>
      <p class="auth-lead">Tus entrenos, guardados en tu cuenta.</p>
      <div class="auth-tabs" role="tablist">
        <button type="button" role="tab" class="auth-tab" data-mode="signin" aria-selected="true">Entrar</button>
        <button type="button" role="tab" class="auth-tab" data-mode="signup" aria-selected="false">Crear cuenta</button>
      </div>
      <form class="auth-form" novalidate>
        <label class="auth-field"><span>Usuario</span>
          <input name="username" type="text" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false" maxlength="40" required />
          <small class="auth-hint" hidden>De 3 a 20 letras o números; también vale - y _</small>
        </label>
        <label class="auth-field"><span>Contraseña</span>
          <span class="auth-pass">
            <input name="password" type="password" autocomplete="current-password" minlength="${MIN_PASSWORD}" required />
            <button type="button" class="auth-eye" aria-label="Mostrar contraseña" aria-pressed="false">Ver</button>
          </span>
        </label>
        <p class="auth-error" role="alert" hidden></p>
        <button type="submit" class="btn btn-primary auth-submit">Entrar</button>
      </form>
      <p class="auth-note">¿Olvidaste la contraseña? Pide que te la cambien.</p>
    </main>`;

  const form = root.querySelector<HTMLFormElement>('.auth-form')!;
  const username = form.elements.namedItem('username') as HTMLInputElement;
  const hint = root.querySelector<HTMLElement>('.auth-hint')!;
  const password = form.elements.namedItem('password') as HTMLInputElement;
  const error = root.querySelector<HTMLElement>('.auth-error')!;
  const submit = root.querySelector<HTMLButtonElement>('.auth-submit')!;
  const eye = root.querySelector<HTMLButtonElement>('.auth-eye')!;

  const showError = (text: string): void => { error.textContent = text; error.hidden = !text; };

  root.querySelector('.auth-tabs')!.addEventListener('click', (event) => {
    const tab = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-mode]');
    if (!tab) return;
    mode = tab.dataset.mode as Mode;
    for (const other of root.querySelectorAll<HTMLButtonElement>('.auth-tab')) other.setAttribute('aria-selected', String(other === tab));
    submit.textContent = mode === 'signin' ? 'Entrar' : 'Crear cuenta';
    password.autocomplete = mode === 'signin' ? 'current-password' : 'new-password';
    hint.hidden = mode === 'signin';
    showError('');
  });

  eye.addEventListener('click', () => {
    const shown = password.type === 'text';
    password.type = shown ? 'password' : 'text';
    eye.textContent = shown ? 'Ver' : 'Ocultar';
    eye.setAttribute('aria-pressed', String(!shown));
    eye.setAttribute('aria-label', shown ? 'Mostrar contraseña' : 'Ocultar contraseña');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    // An account made by hand in Supabase with a real email can still sign in with it.
    const name = normalizeUsername(username.value);
    const byEmail = mode === 'signin' && name.includes('@');
    if (!byEmail && !isValidUsername(name)) {
      showError(name ? 'Usa de 3 a 20 letras o números; también vale - y _' : 'Escribe tu usuario');
      username.focus();
      return;
    }
    const address = byEmail ? name : usernameToEmail(name);
    if (password.value.length < MIN_PASSWORD) { showError(`La contraseña necesita al menos ${MIN_PASSWORD} caracteres`); password.focus(); return; }
    showError('');
    submit.disabled = true;
    submit.classList.add('is-busy');
    try {
      const credentials = { email: address, password: password.value };
      const { data, error: failure } = mode === 'signin'
        ? await supabase().auth.signInWithPassword(credentials)
        : await supabase().auth.signUp(credentials);
      if (failure) { showError(authError(failure.message)); return; }
      // With «Confirm email» on, sign-up would come back without a session.
      if (!data.session) { showError('La cuenta necesita confirmarse. Pide que la activen.'); return; }
      onDone(data.session.user.id);
    } catch (failure) {
      showError(authError(String((failure as Error)?.message ?? failure)));
    } finally {
      submit.disabled = false;
      submit.classList.remove('is-busy');
    }
  });
}
