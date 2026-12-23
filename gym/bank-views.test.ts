import { describe, expect, it } from 'vitest';
import { escapeHtml } from '../shared/html';
import { BANK_GROUPS, makeBankIndex, type BankExercise } from './bank';
import { bankEntryHtml, equipmentChipsHtml, groupGridHtml, marked, tileHtml, yoursHtml } from './bank-views';

const ex = (id: string, name: string, group = 'Pecho', equipment = 'Barra'): BankExercise =>
  ({ id, name, group, primary: [], secondary: [], focus: ['Pectoral mayor'], equipment, steps: [] });

describe('marked', () => {
  it('marks the typed part ignoring case and accents', () => {
    expect(marked('Remo al mentón', 'menton')).toBe('Remo al <mark>mentón</mark>');
  });
  it('escapes the name around the mark', () => {
    expect(marked('A<b> remo', 'remo')).toBe(`${escapeHtml('A<b> ')}<mark>remo</mark>`);
  });
  it('marks each typed word when they are not together', () => {
    expect(marked('Press banca con barra', 'barra press')).toBe('<mark>Press</mark> banca con <mark>barra</mark>');
    expect(marked('Elevaciones laterales', 'elevacion lateral')).toBe('<mark>Elevacion</mark>es <mark>lateral</mark>es');
  });
  it('leaves the name alone with nothing typed or no match', () => {
    expect(marked('Remo', '')).toBe('Remo');
    expect(marked('Remo', 'press')).toBe('Remo');
  });
});

describe('carousel tiles', () => {
  it('is a button with the given attributes, the photo place and the name', () => {
    const html = tileHtml(ex('Bench', 'Press banca'), { attrs: 'data-bb-open="Bench"' });
    expect(html).toContain('data-bb-open="Bench"');
    expect(html).toContain('data-bb-photo="Bench"');
    expect(html).toContain('Press banca');
    expect(html).not.toContain('disabled');
  });
  it('can carry a tick and be disabled', () => {
    const html = tileHtml(ex('Bench', 'Press banca'), { attrs: '', tick: '<i class="ex-tick"></i>', disabled: true });
    expect(html).toContain('<i class="ex-tick"></i>');
    expect(html).toContain('disabled');
  });
  it('has a titled row for the routine, with its name, and another for the recently viewed', () => {
    const html = yoursHtml('Rutina <03>', { routine: ['<li>a</li>'], recent: ['<li>b</li>'] });
    expect(html).toContain(`Tu rutina</h3><span>${escapeHtml('Rutina <03>')}</span>`);
    expect(html.replace(/\s+/g, '')).toMatch(/Turutina.*<li>a<\/li>.*Vistoshacepoco<\/h3><\/div>.*<li>b<\/li>/);
    const titles = [...html.matchAll(/<h3 id="([^"]+)"/g)].map((m) => m[1]);
    expect(new Set(titles).size).toBe(2);
    expect([...html.matchAll(/aria-labelledby="([^"]+)"/g)].map((m) => m[1])).toEqual(titles);
  });
  it('leaves out a row with no tiles', () => {
    expect(yoursHtml('Rutina 03', { routine: [], recent: [] })).toBe('');
    expect(yoursHtml('Rutina 03', { routine: [], recent: ['<li>b</li>'] })).not.toContain('Tu rutina');
    expect(yoursHtml('Rutina 03', { routine: ['<li>a</li>'], recent: [] })).not.toContain('Vistos');
  });
});

describe('way into the bank from «Rutinas»', () => {
  it('names the bank, says how many exercises it has and shows its figures', () => {
    const html = bankEntryHtml(641, ['pull.webp', 'squat.webp']);
    expect(html).toContain('data-action="rt-bank"');
    expect(html).toContain('Banco de ejercicios');
    expect(html).toContain('641 ejercicios');
    expect([...html.matchAll(/<img src="([^"]+)" alt=""/g)].map((m) => m[1])).toEqual(['pull.webp', 'squat.webp']);
  });
  it('works before the bank has loaded and without pictures', () => {
    const html = bankEntryHtml(undefined, [undefined, undefined]);
    expect(html).toContain('Banco de ejercicios');
    expect(html).not.toMatch(/undefined|<img/);
  });
});

describe('group grid', () => {
  const index = makeBankIndex([ex('a', 'A'), ex('b', 'B'), ex('c', 'C', 'Espalda')]);
  it('has a card per muscle group with its count, and any extra cards after', () => {
    const html = groupGridHtml(index, '<li class="extra"></li>');
    expect(html.match(/data-bb-group=/g)).toHaveLength(BANK_GROUPS.length);
    expect(html).toMatch(/data-bb-group="Pecho"[\s\S]*?<small>2<\/small>/);
    expect(html.indexOf('class="extra"')).toBeGreaterThan(html.lastIndexOf('data-bb-group='));
  });
});

describe('equipment chips', () => {
  const index = makeBankIndex([ex('a', 'A'), ex('b', 'B', 'Pecho', 'Polea')]);
  it('offers «Todos» and each equipment, the picked one pressed', () => {
    const html = equipmentChipsHtml(index, 'Pecho', 'Polea');
    expect(html).toContain('data-bb-equipment=""');
    expect(html).toMatch(/data-bb-equipment="Polea" aria-pressed="true"/);
    expect(html).toMatch(/data-bb-equipment="Barra" aria-pressed="false"/);
  });
  it('is empty for a group with a single kind of equipment', () => {
    expect(equipmentChipsHtml(makeBankIndex([ex('a', 'A')]), 'Pecho', undefined)).toBe('');
  });
});
