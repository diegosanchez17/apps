import { describe, expect, it } from 'vitest';
import type { BankExercise } from './bank';
import { photoSlot, rememberPhoto } from './bank-rows';

const ex = (id: string): BankExercise =>
  ({ id, name: id, group: 'Pecho', primary: [], secondary: [], focus: ['Pectoral mayor'], equipment: 'Barra', steps: [] });

describe('photo slots', () => {
  it('waits to load a photo it has not tried yet', () => {
    const html = photoSlot(ex('New_One'), 'bb-photo');
    expect(html).toContain('data-bb-photo="New_One"');
    expect(html).not.toContain('is-loaded');
  });

  it('shows a photo already loaded at once, without fading it in again', () => {
    rememberPhoto('Loaded_One', 'loaded');
    expect(photoSlot(ex('Loaded_One'), 'bb-photo')).toContain('class="bb-photo is-loaded"');
  });

  it('draws the muscle map straight away for a photo that failed, without asking for it again', () => {
    rememberPhoto('Failed_One', 'failed');
    const html = photoSlot(ex('Failed_One'), 'bb-photo');
    expect(html).toContain('is-map');
    expect(html).toContain('muscle-thumb');
    expect(html).not.toContain('data-bb-photo');
  });
});
