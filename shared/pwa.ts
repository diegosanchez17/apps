// Registers the app's service worker (offline support) only in production builds.
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
  const register = (): void => { navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => undefined); };
  // The gym app gets here after checking the account, when `load` may be long gone.
  if (document.readyState === 'complete') register();
  else window.addEventListener('load', register);
}
