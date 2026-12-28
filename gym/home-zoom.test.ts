// The house in «Minimi» takes its size from tan(atan2()), which Safari 16 answers with 0 unless a calc() wraps it
// (bugs.webkit.org/show_bug.cgi?id=263000): the whole house was gone, a black box in the dark theme (ui.css).
import { describe, expect, it } from 'vitest';
import css from './ui.css?raw';

describe('The size of the house', () => {
  const zoom = /--zoom: (.*tan\(.*\)); \}/.exec(css)?.[1] ?? '';

  // A bare calc() around it is taken out by the build; with a sum inside it stays.
  it('wraps the tangent in a calc() that outlives the build', () => {
    expect(zoom).toMatch(/^calc\(1 \* .*tan\(/);
  });

  it('is never 0, whatever the browser works out', () => {
    expect(zoom).toContain('max(.85, tan(');
  });
});
