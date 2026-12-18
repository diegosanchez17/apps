import { describe, expect, it } from 'vitest';
import { legacyPlan, resolveOnStart, SYNCED } from './sync';

describe('resolveOnStart', () => {
  it('pushes when this phone has changes not uploaded yet, even if the cloud has data', () => {
    expect(resolveOnStart(true, { data: 1 })).toBe('push');
  });
  it('takes the cloud copy when nothing is pending here', () => {
    expect(resolveOnStart(false, { data: 1 })).toBe('take-remote');
  });
  it('keeps the local copy when the cloud has nothing for that store', () => {
    expect(resolveOnStart(false, undefined)).toBe('keep');
  });
});

describe('legacyPlan', () => {
  it('does nothing once the phone was migrated (a second account on the same phone)', () => {
    expect(legacyPlan({ migrated: true, hasLegacy: true, remoteEmpty: true })).toBe('nothing');
  });
  it('does nothing without data from before the login', () => {
    expect(legacyPlan({ migrated: false, hasLegacy: false, remoteEmpty: true })).toBe('nothing');
  });
  it('copies the old data up into an empty account', () => {
    expect(legacyPlan({ migrated: false, hasLegacy: true, remoteEmpty: true })).toBe('copy-up');
  });
  it('only archives the old data when the account already has its own', () => {
    expect(legacyPlan({ migrated: false, hasLegacy: true, remoteEmpty: false })).toBe('archive-only');
  });
});

it('syncs exactly the gym stores of the spec', () => {
  expect([...SYNCED]).toEqual(['gym', 'gym-settings', 'gym-games', 'gym-arcade-best', 'gym-medals-seen']);
});
