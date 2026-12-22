import { describe, expect, it } from 'vitest';
import bankData from './bank-data.json';
import type { BankExercise } from './bank';
import { searchExercises } from './exercise-search';

const bank = bankData as BankExercise[];
const names = (query: string): string[] => searchExercises(bank, query).items.map((e) => e.name);
const first = (query: string, n = 6): string[] => names(query).slice(0, n);

describe('exercise search', () => {
  it('ignores accents, case and filler words, in any order', () => {
    expect(first('PRESS DE BANCA', 20)).toContain('Press banca con barra');
    expect(first('banca press', 20)).toContain('Press banca con barra');
    expect(first('mancuernas inclinado press')).toContain('Press inclinado con mancuernas');
  });

  it('ignores plurals and gender', () => {
    expect(first('elevacion lateral mancuerna')).toContain('Elevaciones laterales');
    expect(first('apertura inclinada mancuerna')).toContain('Aperturas inclinadas con mancuernas');
  });

  it.each([
    ['sentadilla búlgara', 'Búlgaras en Smith'], ['buenos días', 'Good morning'], ['curl scott', 'Curl predicador con barra'],
    ['rompecráneos', 'Press francés con barra Z (skull crusher)'], ['dips', 'Fondos en paralelas'], ['rdl', 'Peso muerto rumano'],
    ['estocadas', 'Zancadas con barra'], ['contractora', 'Pec deck'], ['remo gironda', 'Remo sentado en polea'],
    ['empuje de cadera', 'Hip thrust'], ['lat pulldown', 'Jalón al pecho agarre abierto'], ['leg press', 'Prensa de piernas'],
    ['extensión de pierna', 'Extensión de cuádriceps'], ['elevación de talones', 'Gemelo de pie en máquina'],
    ['lagartijas', 'Flexiones'], ['pull up', 'Dominadas'], ['press multipower', 'Press banca en Smith'],
    ['extensión lumbar', 'Hiperextensiones lumbares'], ['isquios máquina', 'Curl femoral tumbado'],
  ])('knows «%s»', (query, name) => {
    expect(searchExercises(bank, query).approximate).toBe(false);
    expect(names(query)).toContain(name);
  });

  it('finds by muscle and equipment', () => {
    expect(names('bíceps polea')).toContain('Curl de bíceps en polea');
    expect(names('press hombro').every((n) => !n.includes('banca'))).toBe(true);
  });

  it('puts the matches by name first, the exact one on top', () => {
    expect(first('sentadilla goblet', 1)).toEqual(['Sentadilla goblet']);
    expect(first('plancha', 1)).toEqual(['Plancha']);
    expect(first('hip thrust', 1)).toEqual(['Hip thrust']);
    expect(first('abductor', 1)).toEqual(['Abductores']);
    expect(first('dips', 1)[0]).toMatch(/^Fondos/);
  });

  it('puts the usual exercise before its variants', () => {
    expect(first('sentadilla', 1)).toEqual(['Sentadilla con barra']);
    expect(first('press de banca', 1)).toEqual(['Press banca con barra']);
    expect(first('pecho', 9)).toContain('Press banca con barra');
    expect(first('elevación lateral mancuernas', 1)).toEqual(['Elevaciones laterales']);
    expect(first('peso muerto', 1)).toEqual(['Peso muerto']);
    expect(names('sentadilla búlgara')).not.toContain('Sentadilla lateral con barra');
  });

  it('keeps every match of the text as typed, and narrows down with each word', () => {
    for (const q of ['press', 'extension', 'peso muerto', 'curl con barra']) {
      const plain = (s: string): string => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
      const found = new Set(names(q));
      expect(bank.filter((e) => plain(e.name).includes(q) && !found.has(e.name))).toEqual([]);
    }
    expect(names('press banca inclinado').length).toBeLessThan(names('press').length);
  });

  it('forgives small typos only when nothing matches', () => {
    expect(searchExercises(bank, 'sentadlla').approximate).toBe(true);
    expect(names('sentadlla')).toContain('Sentadilla frontal');
    expect(names('domniadas')).toContain('Dominadas');
    expect(names('xyzxyz')).toEqual([]);
  });

  it('searches the custom exercises too, renamed ones included', () => {
    const mine = { name: 'Sentadilla búlgara de casa' };
    expect(searchExercises([mine], 'casa sentadillas').items).toEqual([mine]);
    mine.name = 'Otra cosa';
    expect(searchExercises([mine], 'sentadilla').items).toEqual([]);
  });

  it('gives everything by name with nothing typed', () => {
    expect(searchExercises([{ name: 'B' }, { name: 'A' }], ' ').items.map((e) => e.name)).toEqual(['A', 'B']);
  });
});
