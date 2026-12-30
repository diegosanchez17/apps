import { describe, expect, it, vi } from 'vitest';

// The bottom sheet needs a browser as soon as it is imported; its markup does not.
vi.mock('./sheet', () => ({ openSheet: () => undefined, closeSheet: () => undefined }));
const { restSheetHtml } = await import('./rest-sheet');

const pressed = (html: string): string[] => [...html.matchAll(/data-rest="(\d+)" aria-pressed="true"/g)].map((match) => match[1]);
const choices = (html: string): number[] => [...html.matchAll(/data-rest="(\d+)"/g)].map((match) => Number(match[1]));

describe('changing the rest from the workout', () => {
  it('offers the usual rests with the present one marked, and says where it is kept', () => {
    const html = restSheetHtml('Press <banca>', 90, false);
    expect(choices(html)).toEqual([60, 90, 120, 150, 180]);
    expect(pressed(html)).toEqual(['90']);
    expect(html).toContain('Se guarda en tu rutina.');
    expect(html).not.toContain('<banca>');
  });
  it('keeps a rest that is not one of the usual ones, in its place', () => {
    const html = restSheetHtml('Curl', 75, true);
    expect(choices(html)).toEqual([60, 75, 90, 120, 150, 180]);
    expect(pressed(html)).toEqual(['75']);
    expect(html).toContain('Solo para hoy.');
  });
});
