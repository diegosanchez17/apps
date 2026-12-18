import { describe, expect, it } from 'vitest';
import { displayName, isValidUsername, normalizeUsername, usernameToEmail } from './username';

describe('usernames', () => {
  it('ignores spaces around and capitals', () => {
    expect(normalizeUsername('  Diego_17 ')).toBe('diego_17');
  });

  it('accepts 3 to 20 letters, numbers, - and _, starting with a letter or number', () => {
    expect(isValidUsername('ana')).toBe(true);
    expect(isValidUsername('diego_17')).toBe(true);
    expect(isValidUsername('a-b-c')).toBe(true);
    expect(isValidUsername('ab')).toBe(false);
    expect(isValidUsername('a'.repeat(21))).toBe(false);
    expect(isValidUsername('_ana')).toBe(false);
    expect(isValidUsername('ana pérez')).toBe(false);
    expect(isValidUsername('ana@x')).toBe(false);
    expect(isValidUsername('Ana')).toBe(false);
  });

  it('turns a username into the hidden email Supabase needs, and back', () => {
    const email = usernameToEmail('diego_17');
    expect(email).toBe('diego_17@diegosanchez17.github.io');
    expect(displayName(email)).toBe('diego_17');
  });

  it('shows a real email as it is', () => {
    expect(displayName('ana@gmail.com')).toBe('ana@gmail.com');
    expect(displayName('')).toBe('');
  });
});
