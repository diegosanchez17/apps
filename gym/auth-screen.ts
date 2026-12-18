// «Entrar» / «Crear cuenta»: username and password against Supabase Auth (the username becomes a hidden email, see
// username.ts). Without emails (see supabase/README.md), a new account goes straight in and a forgotten password
// is changed by hand by whoever runs the Supabase project.

import './auth.css';
import { icon } from '../shared/icons';
import { characterSvg } from './character-art';
import { DEFAULT_CHARACTER } from './character';
import { authError, supabase } from './cloud';
import { isValidUsername, normalizeUsername, usernameToEmail } from './username';

type Mode = 'signin' | 'signup';
const MIN_PASSWORD = 8;

// What changes between the two modes; the form itself stays put, so nothing typed is lost when switching.
const COPY: Record<Mode, { title: string; lead: string; submit: string; busy: string; switchText: string; switchAction: string }> = {
  signin: {
    title: 'Hola de nuevo',
    lead: 'Entra para seguir con tus entrenos.',
    submit: 'Entrar',
    busy: 'Entrando…',
    switchText: '¿Primera vez aquí?',
    switchAction: 'Crear cuenta',
  },
  signup: {
    title: 'Crea tu cuenta',
    lead: 'Elige un usuario y una contraseña. Tus entrenos se guardan en ella.',
    submit: 'Crear cuenta',
    busy: 'Creando cuenta…',
    switchText: '¿Ya tienes cuenta?',
    switchAction: 'Entrar',
  },
};

export function renderAuthScreen(root: HTMLElement, onDone: (userId: string) => void): void {
  let mode: Mode = 'signin';
  root.innerHTML = `
    <main class="auth" data-mode="signin">
      <div class="auth-hero" aria-hidden="true">
        <div class="auth-guy">${characterSvg(DEFAULT_CHARACTER, { view: '40 82 120 174', print: false })}</div>
      </div>
      <p class="auth-brand">Gimnasio</p>
      <div class="auth-heading" aria-live="polite">
        <h1 class="auth-title">${COPY.signin.title}</h1>
        <p class="auth-lead">${COPY.signin.lead}</p>
      </div>
      <form class="auth-form" novalidate>
        <label class="auth-field"><span>Usuario</span>
          <input name="username" type="text" autocomplete="username" autocapitalize="off" autocorrect="off" spellcheck="false"
            maxlength="40" enterkeyhint="next" required />
          <small class="auth-hint" hidden>De 3 a 20 letras o números; también vale - y _</small>
        </label>
        <label class="auth-field"><span>Contraseña</span>
          <span class="auth-pass">
            <input name="password" type="password" autocomplete="current-password" minlength="${MIN_PASSWORD}" enterkeyhint="go" required />
            <button type="button" class="auth-eye" aria-label="Mostrar contraseña" aria-pressed="false">${icon('eye')}</button>
          </span>
        </label>
        <p class="auth-error" role="alert" hidden></p>
        <button type="submit" class="btn btn-primary auth-submit"><span class="auth-submit-label">${COPY.signin.submit}</span></button>
      </form>
      <p class="auth-switch"><span>${COPY.signin.switchText}</span> <button type="button" class="auth-link">${COPY.signin.switchAction}</button></p>
      <p class="auth-note">¿Olvidaste la contraseña? Pide al administrador que te la cambie.</p>
    </main>`;

  const main = root.querySelector<HTMLElement>('.auth')!;
  const form = root.querySelector<HTMLFormElement>('.auth-form')!;
  const username = form.elements.namedItem('username') as HTMLInputElement;
  const password = form.elements.namedItem('password') as HTMLInputElement;
  const hint = root.querySelector<HTMLElement>('.auth-hint')!;
  const heading = root.querySelector<HTMLElement>('.auth-heading')!;
  const title = root.querySelector<HTMLElement>('.auth-title')!;
  const lead = root.querySelector<HTMLElement>('.auth-lead')!;
  const error = root.querySelector<HTMLElement>('.auth-error')!;
  const submit = root.querySelector<HTMLButtonElement>('.auth-submit')!;
  const submitLabel = root.querySelector<HTMLElement>('.auth-submit-label')!;
  const switchText = root.querySelector<HTMLElement>('.auth-switch span')!;
  const switchButton = root.querySelector<HTMLButtonElement>('.auth-link')!;
  const eye = root.querySelector<HTMLButtonElement>('.auth-eye')!;

  const showError = (text: string): void => {
    error.textContent = text;
    error.hidden = !text;
    if (!text) return;
    // A short shake says «try again» without a dialog; restarted on every new error.
    form.classList.remove('is-wrong');
    void form.offsetWidth;
    form.classList.add('is-wrong');
  };

  const applyMode = (): void => {
    const copy = COPY[mode];
    main.dataset.mode = mode;
    title.textContent = copy.title;
    lead.textContent = copy.lead;
    submitLabel.textContent = copy.submit;
    switchText.textContent = copy.switchText;
    switchButton.textContent = copy.switchAction;
    hint.hidden = mode === 'signin';
    password.autocomplete = mode === 'signin' ? 'current-password' : 'new-password';
    showError('');
  };

  // Like turning a page: «Crear cuenta» slides the form out to the left and the new one in from the right;
  // «Entrar» goes back the other way. The Minimi hops along. Fields keep what was typed.
  const sliding = [heading, form, root.querySelector<HTMLElement>('.auth-switch')!, root.querySelector<HTMLElement>('.auth-note')!];
  const guy = root.querySelector<HTMLElement>('.auth-guy')!;
  let turning = false;
  const setMode = async (next: Mode): Promise<void> => {
    if (turning || next === mode) return;
    mode = next;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { applyMode(); return; }
    turning = true;
    const way = next === 'signup' ? 1 : -1;
    guy.animate([{ translate: '0 0' }, { translate: `${way * 10}px -14px` }, { translate: '0 0' }],
      { duration: 460, easing: 'cubic-bezier(0.23, 1, 0.32, 1)' });
    const out = sliding.map((part) => part.animate(
      [{ translate: '0 0', opacity: 1 }, { translate: `${-way * 48}px 0`, opacity: 0 }],
      { duration: 150, easing: 'cubic-bezier(0.55, 0, 1, 0.45)', fill: 'forwards' }));
    await Promise.all(out.map((animation) => animation.finished.catch(() => {})));
    applyMode();
    sliding.forEach((part, index) => part.animate(
      [{ translate: `${way * 64}px 0`, opacity: 0 }, { translate: '0 0', opacity: 1 }],
      { duration: 380, delay: index * 35, easing: 'cubic-bezier(0.23, 1, 0.32, 1)', fill: 'backwards' }));
    for (const animation of out) animation.cancel();
    turning = false;
  };

  switchButton.addEventListener('click', () => { void setMode(mode === 'signin' ? 'signup' : 'signin'); });
  form.addEventListener('animationend', () => form.classList.remove('is-wrong'));

  // «Siguiente» on the phone keyboard goes to the password instead of sending a half-filled form.
  username.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || password.value) return;
    event.preventDefault();
    password.focus();
  });

  eye.addEventListener('click', () => {
    const shown = password.type === 'text';
    password.type = shown ? 'password' : 'text';
    eye.innerHTML = icon(shown ? 'eye' : 'eye-off');
    eye.setAttribute('aria-pressed', String(!shown));
    eye.setAttribute('aria-label', shown ? 'Mostrar contraseña' : 'Ocultar contraseña');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (submit.disabled) return;
    // An account made by hand in Supabase with a real email can still sign in with it.
    const name = normalizeUsername(username.value);
    const byEmail = mode === 'signin' && name.includes('@');
    if (!byEmail && !isValidUsername(name)) {
      showError(name ? 'Usa de 3 a 20 letras o números; también vale - y _' : 'Escribe tu usuario');
      username.focus();
      return;
    }
    if (password.value.length < MIN_PASSWORD) { showError(`La contraseña necesita al menos ${MIN_PASSWORD} caracteres`); password.focus(); return; }
    const address = byEmail ? name : usernameToEmail(name);
    showError('');
    submit.disabled = true;
    submit.classList.add('is-busy');
    submitLabel.textContent = COPY[mode].busy;
    try {
      const credentials = { email: address, password: password.value };
      const { data, error: failure } = mode === 'signin'
        ? await supabase().auth.signInWithPassword(credentials)
        : await supabase().auth.signUp(credentials);
      if (failure) { showError(authError(failure.message)); return; }
      // With «Confirm email» on, sign-up would come back without a session.
      if (!data.session) { showError('La cuenta necesita activarse. Pide al administrador que la active.'); return; }
      onDone(data.session.user.id);
    } catch (failure) {
      showError(authError(String((failure as Error)?.message ?? failure)));
    } finally {
      submit.disabled = false;
      submit.classList.remove('is-busy');
      submitLabel.textContent = COPY[mode].submit;
    }
  });
}
