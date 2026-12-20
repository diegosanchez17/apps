// The routine editor's top bar leaves with a back arrow, like every other screen that goes back (main.ts).
import { describe, expect, it } from 'vitest';
import source from './main.ts?raw';

describe('routine editor top bar', () => {
  it('goes back with an arrow, not a cross', () => {
    expect(source).toContain('<button class="rt-leave" data-action="rt-back" aria-label="Volver sin guardar">${icon(\'back\')}</button>');
  });
});
