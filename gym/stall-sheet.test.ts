import { describe, expect, it, vi } from 'vitest';

// The bottom sheet needs a browser as soon as it is imported; its markup does not.
vi.mock('./sheet', () => ({ openSheet: () => undefined, closeSheet: () => undefined }));
const { stallSheetHtml } = await import('./stall-sheet');

const words = (html: string): string => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

describe('what to do with an exercise that no longer goes up', () => {
  it('offers a lighter day and another exercise', () => {
    const html = stallSheetHtml('Press <banca>', { count: 5, mode: 'weight', weight: 60 }, '52,5');
    expect(words(html)).toContain('5 entrenos sin subir');
    expect(words(html)).toContain('con 60 kg y sin sacar más repeticiones');
    expect(words(html)).toContain('Hoy con 52,5 kg');
    expect(html).toContain('data-way="swap"');
    expect(html).not.toContain('<banca>');
  });
  it('has no lighter day with the body’s own weight, and names the help in assisted ones', () => {
    expect(stallSheetHtml('Dominadas', { count: 4, mode: 'reps', weight: 0 })).not.toContain('data-way="lighten"');
    expect(words(stallSheetHtml('Dominadas', { count: 4, mode: 'reps', weight: 0 }))).toContain('con las mismas repeticiones');
    expect(words(stallSheetHtml('Fondos', { count: 4, mode: 'assisted', weight: 20 }, '25'))).toContain('Hoy con 25 kg de ayuda');
  });
});
