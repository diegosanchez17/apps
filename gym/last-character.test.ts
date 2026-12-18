import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { DEFAULT_CHARACTER } from './character';

type Module = typeof import('./last-character');
type Storage_ = typeof import('../shared/storage');

function memoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() { return map.size; },
    key: (i: number) => [...map.keys()][i] ?? null,
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => { map.set(k, String(v)); },
    removeItem: (k: string) => { map.delete(k); },
    clear: () => map.clear(),
  };
}

let last: Module;
let storage: Storage_;
const mine = { ...DEFAULT_CHARACTER, hair: 'calvo', topColor: 'granate' };

beforeEach(async () => {
  vi.stubGlobal('localStorage', memoryStorage());
  vi.resetModules();
  last = await import('./last-character');
  storage = await import('../shared/storage');
});

afterEach(() => vi.unstubAllGlobals());

it('is the original Minimi on a phone nobody has used', () => {
  expect(last.lastCharacter()).toEqual(DEFAULT_CHARACTER);
});

it('is the Minimi of the account still on the phone (its session ran out)', () => {
  storage.setStoreUser('a');
  storage.writeLocal('gym', { character: mine }, { dirty: false });
  expect(last.lastCharacter()).toEqual(mine);
});

it('survives signing out: remembered before the account leaves the phone', () => {
  storage.setStoreUser('a');
  storage.writeLocal('gym', { character: mine }, { dirty: false });
  last.rememberCharacter();
  localStorage.removeItem('apps:u:a:gym');
  storage.setStoreUser(null);
  expect(last.lastCharacter()).toEqual(mine);
});

it('ignores a tampered record and keeps only known options', () => {
  localStorage.setItem(last.LAST_CHARACTER_KEY, '{"hair":"<script>","skin":42}');
  expect(JSON.stringify(last.lastCharacter())).not.toContain('<script>');
  localStorage.setItem(last.LAST_CHARACTER_KEY, 'not json');
  expect(last.lastCharacter()).toEqual(DEFAULT_CHARACTER);
});
