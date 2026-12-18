// Entry of the gym app: the account comes first. Every store is created when its module loads, so main.ts is
// imported only once the person is known and this phone's copy of their data is ready (gym/prepare.ts).

import '@fontsource-variable/archivo/wdth.css';
import '@fontsource-variable/montserrat';
import '../shared/base.css';
import './gym.css';
import { currentStoreUser } from '../shared/storage';
import { isConfigured, pullAll, startSync, supabase } from './cloud';
import { prepareUser } from './prepare';
import { renderAuthScreen } from './auth-screen';

// As long as the service worker waits for the page: a slow gym connection never holds the app back longer.
const PULL_TIMEOUT_MS = 2500;
const root = document.getElementById('app')!;

async function enter(userId: string): Promise<void> {
  await prepareUser(userId, () => pullAll(PULL_TIMEOUT_MS));
  startSync();
  await import('./main');
}

// The opening screen normally leaves when main.ts loads; in front of «Entrar» it goes on its own.
function clearSplash(): void {
  const splash = document.getElementById('splash');
  if (!splash) return;
  splash.addEventListener('animationend', (event) => { if (event.target === splash) splash.remove(); });
  splash.addEventListener('pointerdown', () => splash.classList.add('is-skip'), { once: true });
  window.setTimeout(() => splash.remove(), 5200);
}

async function start(): Promise<void> {
  if (!isConfigured()) {
    root.innerHTML = '<main class="auth"><h1 class="auth-title">Gimnasio</h1><p class="auth-lead">Falta configurar la cuenta (supabase/README.md).</p></main>';
    clearSplash();
    return;
  }
  const { data, error } = await supabase().auth.getSession();
  if (data.session) return enter(data.session.user.id);
  // Offline with an expired session, the refresh fails: the person stays in with what this phone holds, and
  // Supabase refreshes the session once the connection is back.
  const known = currentStoreUser();
  if (known && (error || navigator.onLine === false)) return enter(known);
  renderAuthScreen(root, (userId) => void enter(userId));
  clearSplash();
}

void start();
