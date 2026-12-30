// Entry of the gym app: the account comes first. Every store is created when its module loads, so main.ts is
// imported only once the person is known and this phone's copy of their data is ready (gym/prepare.ts).

import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/montserrat';
import '../shared/base.css';
import './gym.css';
import { currentStoreUser } from '../shared/storage';
import { isAuthRetryableFetchError } from '@supabase/supabase-js';
import { isConfigured, pullAll, startSync, supabase } from './cloud';
import { prepareUser, startDecision } from './prepare';
import { renderAuthScreen } from './auth-screen';
import { logoHtml } from './logo';
import { entryState } from './entry';
import { blockEdgeSwipe } from './swipe-nav';

// As long as the service worker waits for the page: a slow gym connection never holds the app back longer.
const PULL_TIMEOUT_MS = 2500;
// Offline with an expired token, supabase-js keeps retrying the refresh for about 30 s before answering.
const SESSION_TIMEOUT_MS = 3000;
const root = document.getElementById('app')!;

// iPhones ignore user-scalable=no in the page: this is their own event for a pinch.
document.addEventListener('gesturestart', (event) => event.preventDefault());
blockEdgeSwipe();

async function enter(userId: string, afterLogin = false): Promise<void> {
  if (await prepareUser(userId, () => pullAll(PULL_TIMEOUT_MS)) === 'needs-cloud') {
    showNeedsCloud(userId, afterLogin);
    return;
  }
  startSync();
  entryState.afterLogin = afterLogin;
  await import('./main');
}

// The first time on this phone the account has to come from the cloud once; without a connection, a retry.
function showNeedsCloud(userId: string, afterLogin: boolean): void {
  root.innerHTML = `
    <main class="auth">
      <h1 class="auth-title">Sin conexión</h1>
      <p class="auth-lead">La primera vez en este móvil hay que traer tus datos de la nube. Conéctate y prueba otra vez.</p>
      <button type="button" class="btn auth-submit">Reintentar</button>
    </main>`;
  clearSplash();
  root.querySelector('button')!.addEventListener('click', (event) => {
    (event.currentTarget as HTMLButtonElement).disabled = true;
    void enter(userId, afterLogin);
  }, { once: true });
}

// The opening screen normally leaves when main.ts loads; in front of «Entrar» it goes on its own.
function clearSplash(): void {
  const splash = document.getElementById('splash');
  if (!splash) return;
  splash.addEventListener('animationend', (event) => { if (event.target === splash) splash.remove(); });
  splash.addEventListener('pointerdown', () => splash.classList.add('is-skip'), { once: true });
  window.setTimeout(() => splash.remove(), 5600);
}

async function start(): Promise<void> {
  if (!isConfigured()) {
    root.innerHTML = `<main class="auth"><h1 class="auth-logo">${logoHtml()}</h1><p class="auth-lead">Falta configurar la cuenta (supabase/README.md).</p></main>`;
    clearSplash();
    return;
  }
  const known = currentStoreUser();
  const online = navigator.onLine !== false;
  let session: { userId: string } | null | 'timeout' = null;
  let retryable = false;
  if (online || !known) {
    const late = new Promise<'timeout'>((resolve) => setTimeout(() => resolve('timeout'), SESSION_TIMEOUT_MS));
    const answer = await Promise.race([supabase().auth.getSession(), late]);
    if (answer === 'timeout') session = 'timeout';
    else {
      session = answer.data.session ? { userId: answer.data.session.user.id } : null;
      retryable = isAuthRetryableFetchError(answer.error);
    }
  }
  const decision = startDecision({ online, knownUser: known, session, retryable });
  if (decision !== 'login') return enter(decision.enter);
  renderAuthScreen(root, (userId) => void enter(userId, true));
  clearSplash();
}

void start();
