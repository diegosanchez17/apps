import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { registerServiceWorker } from './pwa';

const register = vi.fn(() => Promise.resolve());
const page = (readyState: string): EventTarget => {
  const target = new EventTarget();
  vi.stubGlobal('window', target);
  vi.stubGlobal('document', { readyState });
  return target;
};

beforeEach(() => {
  register.mockClear();
  vi.stubEnv('PROD', true);
  vi.stubGlobal('navigator', { serviceWorker: { register } });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it('waits for the page to load', () => {
  const target = page('interactive');
  registerServiceWorker();
  expect(register).not.toHaveBeenCalled();
  target.dispatchEvent(new Event('load'));
  expect(register).toHaveBeenCalledOnce();
});

it('registers at once when the page had already loaded: the gym app starts after checking the account', () => {
  page('complete');
  registerServiceWorker();
  expect(register).toHaveBeenCalledOnce();
});
