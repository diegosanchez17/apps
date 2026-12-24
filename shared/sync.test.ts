import { describe, expect, it } from 'vitest';
import { legacyPlan, SYNCED } from './sync';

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
