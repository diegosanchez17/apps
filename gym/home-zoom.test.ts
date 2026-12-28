import { afterEach, describe, expect, it, vi } from 'vitest';
import css from './ui.css?raw';
import { fitHome } from './home-zoom';

describe('The size of the house', () => {
  afterEach(() => vi.unstubAllGlobals());

  // Safari makes tan(atan2()) 0 with lengths that depend on the screen: the house was gone, or cut short.
  it('is not left to a sum in the styles', () => {
    expect(css).toContain('.pf-stage { --zoom: 1;');
    expect(css).not.toMatch(/tan\(/);
  });

  it('fills the width of its room, from the start and when it changes', () => {
    let resized = (_: unknown): void => {};
    const disconnect = vi.fn();
    vi.stubGlobal('ResizeObserver', class { constructor(run: typeof resized) { resized = run; } observe(): void {} disconnect = disconnect; });
    const setProperty = vi.fn();
    const room = { offsetWidth: 390, querySelector: () => ({ style: { setProperty } }) };
    const stop = fitHome({ querySelector: () => room } as unknown as HTMLElement);
    expect(setProperty).toHaveBeenLastCalledWith('--zoom', '1.0400');
    resized([{ contentRect: { width: 320 } }]);
    expect(setProperty).toHaveBeenLastCalledWith('--zoom', '0.8533');
    // Out of the page for a moment, it has no width: it keeps the one it had.
    resized([{ contentRect: { width: 0 } }]);
    expect(setProperty).toHaveBeenCalledTimes(2);
    stop();
    expect(disconnect).toHaveBeenCalled();
  });

  it('does nothing where there is no house', () => {
    expect(() => fitHome({ querySelector: () => null } as unknown as HTMLElement)()).not.toThrow();
  });
});
