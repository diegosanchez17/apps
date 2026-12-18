// The Minimi on the sign-in screen: the last one used on this phone, so each friend finds theirs on coming back.
// The account's copy (apps:u:<id>:gym) is still here when only the session ran out; signing out deletes it, so the
// character alone is kept apart just before. Options are checked again on reading (fixCharacter): nothing stored
// ever reaches the drawing as it is.

import { readLocal } from '../shared/storage';
import { DEFAULT_CHARACTER, fixCharacter, type Character } from './character';

export const LAST_CHARACTER_KEY = 'apps:last-character';

const accountCharacter = (): Character | undefined => {
  const data = readLocal('gym');
  return data && typeof data === 'object' ? fixCharacter((data as { character?: unknown }).character) : undefined;
};

export function lastCharacter(): Character {
  const fromAccount = accountCharacter();
  if (fromAccount) return fromAccount;
  try {
    const raw = localStorage.getItem(LAST_CHARACTER_KEY);
    return (raw && fixCharacter(JSON.parse(raw))) || DEFAULT_CHARACTER;
  } catch {
    return DEFAULT_CHARACTER;
  }
}

// Call before signing out, while the account is still on the phone.
export function rememberCharacter(): void {
  const character = accountCharacter();
  try {
    if (character) localStorage.setItem(LAST_CHARACTER_KEY, JSON.stringify(character));
  } catch {
    // Storage full or blocked: the sign-in screen shows the original Minimi.
  }
}
