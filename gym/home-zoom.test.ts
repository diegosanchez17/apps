import { afterEach, describe, expect, it, vi } from 'vitest';
import css from './ui.css?raw';
import { fitHome, zoomFor } from './home-zoom';

describe('The size of the house', () => {
  afterEach(() => vi.unstubAllGlobals());

  // Safari makes tan(atan2()) 0 with lengths that depend on the screen: the house was gone, or cut short.
  it('is not left to a sum in the styles', () => {
    expect(css).toMatch(/\.pf-stage \{\s*--zoom: 1;/);
    expect(css).not.toMatch(/tan\(/);
  });

  it('fills the width of its room, from the start and when it changes', () => {
    let resized = (_: unknown): void => {};
    const disconnect = vi.fn();
    vi.stubGlobal('ResizeObserver', class { constructor(run: typeof resized) { resized = run; } observe(): void {} disconnect = disconnect; });
    const setProperty = vi.fn();
    const room = { offsetWidth: 390, offsetHeight: 844, querySelector: () => ({ style: { setProperty } }) };
    const stop = fitHome({ querySelector: () => room } as unknown as HTMLElement);
    expect(setProperty.mock.calls.slice(-2)).toEqual([['--zoom', '1.0400'], ['--aside', '0.00px']]);
    resized([{ contentRect: { width: 320, height: 640 } }]);
    expect(setProperty.mock.calls.slice(-2)).toEqual([['--zoom', '0.8533'], ['--aside', '0.00px']]);
    // Out of the page for a moment, it has no width: it keeps the one it had.
    resized([{ contentRect: { width: 0, height: 0 } }]);
    expect(setProperty).toHaveBeenCalledTimes(4);
    stop();
    expect(disconnect).toHaveBeenCalled();
  });

  it('grows less where the screen is short, and never shows past the drawing', () => {
    for (const [width, height] of [[375, 667], [390, 844], [430, 932], [360, 740]]) expect(zoomFor(width, height), `${width}`).toBeCloseTo(width / 375);
    expect(zoomFor(560, 736)).toBeLessThan(560 / 375);
    expect(zoomFor(560, 400)).toBeCloseTo(560 / 480);
  });

  it('does nothing where there is no house', () => {
    expect(() => fitHome({ querySelector: () => null } as unknown as HTMLElement)()).not.toThrow();
  });
});
