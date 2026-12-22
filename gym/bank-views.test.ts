import { describe, expect, it } from 'vitest';
import { escapeHtml } from '../shared/html';
import { BANK_GROUPS, makeBankIndex, type BankExercise } from './bank';
import { carouselHtml, equipmentChipsHtml, groupGridHtml, marked, tileHtml } from './bank-views';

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
  it('shows nothing for an empty carousel', () => {
    expect(carouselHtml('Rutina 03', [])).toBe('');
    expect(carouselHtml('Rutina 03', ['<li>x</li>'])).toContain('Tus ejercicios');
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
