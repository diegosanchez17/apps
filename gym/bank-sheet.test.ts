// The technique sheet: with a recorded figure it shows the video and drops the photos and the flat map; without one it
// stays exactly as it was.
import { describe, expect, it, vi } from 'vitest';
import bankData from './bank-data.json';
import type { BankExercise } from './bank';
import type { Move } from './moves';
import { bankInfoBody } from './bank-sheet';

// The bottom sheet needs a browser as soon as it is imported; the markup of the technique sheet does not use it.
vi.mock('./sheet', () => ({ openSheet: () => undefined }));

const exercise = (id: string): BankExercise => (bankData as BankExercise[]).find((e) => e.id === id)!;
const view = (name: string) => ({ video: `/${name}.mp4`, poster: `/${name}.webp` });
const both: Move = { start: 'front', views: { front: view('f'), back: view('b') } };
const shown = (html: string): string => html.replace(/<template[\s\S]*?<\/template>/g, '');

describe('sheet without a recorded figure', () => {
  it.each(['Barbell_Squat', 'Pullups'])('%s stays as it was', (id) => {
    expect(bankInfoBody(exercise(id), { move: null })).toMatchSnapshot();
  });
});

describe('sheet with a recorded figure', () => {
  it('shows the figure instead of the photos and the map', () => {
    const html = shown(bankInfoBody(exercise('Barbell_Squat'), { move: both }));
    expect(html).toContain('src="/f.webp"');
    expect(html).not.toContain('raw.githubusercontent.com');
    expect(html).not.toContain('muscle-map');
    expect(html).toContain('Qué trabaja');
    expect(html).toContain('Técnica');
  });

  it('keeps the photos and the map ready in case the figure does not load', () => {
    const spare = bankInfoBody(exercise('Barbell_Squat'), { move: both }).match(/<template data-move-fallback>[\s\S]*?<\/template>/g) ?? [];
    expect(spare).toHaveLength(2);
    expect(spare[0]).toContain('raw.githubusercontent.com');
    expect(spare[1]).toContain('muscle-map');
  });

  it('marks each muscle with its blue in the figure', () => {
    const html = shown(bankInfoBody(exercise('Barbell_Squat'), { move: both }));
    expect(html.match(/bank-tone is-(main|soft)/g)).toEqual(['bank-tone is-main', 'bank-tone is-soft', 'bank-tone is-soft', 'bank-tone is-soft']);
  });

  it('offers the other side only when there is one', () => {
    expect(bankInfoBody(exercise('Barbell_Squat'), { move: both })).toContain('data-move-side="back"');
    expect(bankInfoBody(exercise('Barbell_Squat'), { move: { start: 'front', views: { front: view('f') } } })).not.toContain('data-move-side');
  });

  it('opens on the side it is told to', () => {
    const html = shown(bankInfoBody(exercise('Pullups'), { move: { ...both, start: 'back' } }));
    expect(html).toContain('data-view="back"');
    expect(html).toContain('src="/b.webp"');
    expect(html).toMatch(/data-move-side="back" aria-pressed="true"/);
  });
});
