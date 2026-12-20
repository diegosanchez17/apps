// The technique sheet's photos: some are upright (500×750, «Remo en T»). Its grid row must not grow to the photo's own
// height, or the photo spills out of the 3:2 frame and gets cut instead of fitting whole (gym.css).
import { describe, expect, it } from 'vitest';
import css from './gym.css?raw';

describe('technique sheet photos', () => {
  it('keeps upright photos whole inside the frame', () => {
    expect(css).toMatch(/\.bank-photos \{[^}]*grid-template: minmax\(0, 1fr\) \/ minmax\(0, 1fr\);/);
    expect(css).toMatch(/\.bank-photos img \{[^}]*min-height: 0;[^}]*object-fit: contain;/);
  });

  // The square photo on each exercise card in «Entreno»: an upright one stretched the cell down past the square.
  it('keeps the exercise thumbnail square with upright photos', () => {
    expect(css).toMatch(/\.ex-thumb \{[^}]*grid-template: minmax\(0, 1fr\) \/ minmax\(0, 1fr\);/);
    expect(css).toMatch(/\.ex-thumb img \{[^}]*min-height: 0;[^}]*object-fit: cover;/);
  });
});
