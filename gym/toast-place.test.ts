import { describe, expect, it } from 'vitest';
import source from './gym.css?raw';

const css = source.replace(/\/\*[\s\S]*?\*\//g, '');
const bottomOf = (selector: string): string => {
  const at = css.indexOf(`${selector} {`);
  return at < 0 ? '' : /bottom:\s*([^;]+);/.exec(css.slice(at, css.indexOf('}', at)))?.[1] ?? '';
};
const RESTING = 'body:has(#app:not([inert]) > .bottom.is-rest) .toast-region';

describe('where the notices show', () => {
  it('sits right over the tab bar, with no gap kept for a rest bar that is not there', () => {
    expect(bottomOf('body .toast-region')).toBe('calc(8px + var(--nav-h) + env(safe-area-inset-bottom))');
  });

  it('goes over the rest bar only while it shows', () => {
    expect(bottomOf(RESTING)).toBe('calc(78px + var(--nav-h) + env(safe-area-inset-bottom))');
    expect(css.indexOf(RESTING)).toBeGreaterThan(css.indexOf('body .toast-region {'));
  });
});
