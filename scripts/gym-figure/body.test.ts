import { expect, describe, it } from 'vitest';
import shapes from '../../gym/body/shapes.json';
import { REGION_MUSCLES } from './regions.js';

describe('outlines taken from the 3D figure', () => {
  it('has the body and every muscle on one side at least, always inside the picture', () => {
    const drawn = [...Object.keys(shapes.front), ...Object.keys(shapes.back)];
    for (const region of ['body', ...Object.keys(REGION_MUSCLES)]) expect(drawn, region).toContain(region);
    for (const side of [shapes.front, shapes.back]) {
      expect(side.body).toBeTruthy();
      for (const [region, d] of Object.entries(side)) {
        for (const [, x, y] of d.matchAll(/[ML]([\d.]+) ([\d.]+)/g)) expect(Number(x) <= 85.4 && Number(y) <= 197, region).toBe(true);
      }
    }
  });
});
