// The routine editor's top bar leaves with a back arrow, like every other screen that goes back (main.ts).
import { describe, expect, it } from 'vitest';
import source from './main.ts?raw';

// The body of a function or listener of main.ts, up to the brace that closes it.
const body = (start: string): string => source.slice(source.indexOf(start)).split(/\r?\n\}/)[0];

describe('routine editor top bar', () => {
  it('asks before losing changes, whatever the way out: the tab bar, the arrow or a button to another screen', () => {
    for (const way of ["tabbar.addEventListener('click'", 'function goBack', 'function openView']) expect(body(way), way).toContain('leaveRoutine(() =>');
  });

  it('goes back with an arrow, not a cross', () => {
    expect(source).toContain('<button class="rt-leave" data-action="rt-back" aria-label="Volver sin guardar">${icon(\'back\')}</button>');
  });
});
