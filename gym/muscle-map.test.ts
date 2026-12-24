import { describe, expect, it } from 'vitest';
import bankData from './bank-data.json';
import { BANK_GROUPS, type BankExercise } from './bank';
import { groupThumbSvg } from './bank-rows';
import { bodySvg, muscleMapSvg, muscleThumbSvg, regionsFor } from './muscle-map';

const bank = new Map((bankData as BankExercise[]).map((e) => [e.id, e]));
const regions = (id: string) => regionsFor(bank.get(id)!.focus);

describe('body to choose muscles on', () => {
  const muscles = (html: string): string[] => [...html.matchAll(/data-muscle="([^"]+)"/g)].map((m) => m[1]);
  const lit = (html: string): string[] => [...new Set([...html.matchAll(/class="mm-muscle is-main" data-muscle="([^"]+)"/g)].map((m) => m[1]))];

  it('has every muscle of the bank somewhere on it, and every drawn muscle belongs to one', () => {
    const html = bodySvg([]);
    expect(new Set(muscles(html))).toEqual(new Set(BANK_GROUPS));
    expect(html.match(/class="mm-muscle/g)).toHaveLength(muscles(html).length);
    expect(lit(html)).toEqual([]);
  });

  it('lights the ones chosen, and only those', () => {
    expect(lit(bodySvg(['Espalda', 'Bíceps'])).sort()).toEqual(['Bíceps', 'Espalda']);
  });
});

describe('muscle map', () => {
  it('paints the main muscle strong and the rest soft', () => {
    const incline = regions('Barbell_Incline_Bench_Press_-_Medium_Grip');
    expect(incline.get('pec-upper')).toBe('main');
    expect(incline.has('pec-lower')).toBe(false);
    expect(incline.get('delt-front')).toBe('secondary');
    expect(incline.get('triceps')).toBe('secondary');
  });

  it('tells the parts of a muscle apart', () => {
    expect([...regions('Side_Lateral_Raise').entries()].filter(([, l]) => l === 'main').map(([r]) => r)).toEqual(['delt-side']);
    expect(regions('Reverse_Flyes').get('delt-rear')).toBe('main');
    expect(regions('Lying_Leg_Curls').get('hamstrings')).toBe('main');
    expect(regions('Lying_Leg_Curls').has('biceps')).toBe(false);
    expect(regions('Seated_Calf_Raise').get('calves')).toBe('main');
  });

  it('has a main muscle drawn for every exercise of the bank', () => {
    for (const e of bank.values()) {
      expect([...regionsFor(e.focus).values()], e.id).toContain('main');
      expect(muscleMapSvg(e.focus)).toContain('is-main');
      expect(muscleThumbSvg(e.focus)).toContain('is-main');
    }
  });
});

describe('silhouette of a muscle group', () => {
  it('lights the main muscle of every group', () => {
    for (const group of BANK_GROUPS) expect(groupThumbSvg(group), group).toContain('is-main');
  });
});
