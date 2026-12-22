// What the animated figure paints, read from «Qué trabaja»: finer than the flat map, which joins some muscles in one region.
import { describe, expect, it } from 'vitest';
import bankData from './bank-data.json';
import type { BankExercise } from './bank';
import { regionsFor } from './muscle-map';
import { figureMuscles, focusTones, MUSCLES } from './figure-muscles';

const keys = (line: string): string[] => [...figureMuscles([line]).keys()];

describe('muscles of the animated figure', () => {
  it('paints the first line strong and the helpers soft', () => {
    expect([...figureMuscles(['Cuádriceps: los cuatro músculos (vastos y recto femoral)', 'Glúteo mayor'])]).toEqual([
      ['vastus-lateral', 'main'], ['vastus-medial', 'main'], ['rectus-femoris', 'main'], ['glute-max', 'soft']]);
  });

  it('keeps strong a muscle that is in both', () => {
    const muscles = figureMuscles(['Tríceps: cabeza larga (cara interna)', 'Tríceps: las tres cabezas']);
    expect([...muscles]).toEqual([['tri-long', 'main'], ['tri-lateral', 'soft'], ['tri-medial', 'soft']]);
  });

  it('tells the brachialis from the biceps', () => {
    expect(focusTones(['Bíceps braquial: cabezas larga y corta', 'Braquial (debajo del bíceps; da grosor al brazo)', 'Braquiorradial (parte superior del antebrazo)']))
      .toEqual(['main', 'soft', 'soft']);
    expect(keys('Bíceps braquial: cabezas larga y corta')).toEqual(['bi-long', 'bi-short']);
    expect(keys('Braquiorradial (parte superior del antebrazo) y braquial (al bajar)').sort()).toEqual(['brachialis', 'brachioradialis']);
  });

  it.each([
    ['Dorsal ancho (la «V» de la espalda) aislado (sin bíceps)', ['lats']],
    ['Bíceps: cabeza corta (parte interna) y pico del bíceps', ['bi-long', 'bi-short']],
    ['Tríceps: cabezas lateral y medial (la «herradura»)', ['tri-lateral', 'tri-medial']],
    ['Tríceps: cabeza lateral (cara externa del brazo)', ['tri-lateral']],
    ['Tríceps: las tres cabezas, sobre todo lateral y medial', ['tri-lateral', 'tri-long', 'tri-medial']],
    ['Cuádriceps: vastos lateral, medial e intermedio', ['vastus-lateral', 'vastus-medial']],
    ['Vasto medial (la «lágrima» sobre la rodilla)', ['vastus-medial']],
    ['Recto femoral (centro del muslo)', ['rectus-femoris']],
    ['Pectoral mayor: zona interna, junto al esternón', ['pec-mid']],
    ['Pectoral mayor: parte superior (porción clavicular) y zona interna', ['pec-mid', 'pec-upper']],
    ['Pectoral mayor: todo, con énfasis en el estiramiento', ['pec-lower', 'pec-mid', 'pec-upper']],
    ['Romboides (entre las escápulas) y trapecio inferior', ['rhomboids', 'trap-lower']],
    ['Trapecio: superior, medio e inferior', ['trap-lower', 'trap-mid', 'trap-upper']],
    ['Core: abdomen y lumbar como estabilizadores', ['abs', 'lumbar']],
    ['Erectores espinales (lumbar) y abdomen, en isométrico', ['abs', 'lumbar']],
    ['Isquiotibiales: bíceps femoral largo, semitendinoso y semimembranoso, en estiramiento', ['hamstrings']],
    ['Pectíneo y grácil', ['gracilis', 'pectineus']],
    ['Antebrazo: extensores de la muñeca (cara externa)', ['wrist-extensors']],
  ])('%s', (line, muscles) => {
    expect(keys(line).sort()).toEqual(muscles);
  });

  it('gives no tone to a line it does not paint', () => {
    expect(focusTones(['Equilibrio'])).toEqual([undefined]);
    // A helper that is the main muscle again carries the blue it has in the figure.
    expect(focusTones(['Glúteo mayor', 'Glúteo mayor, muy estirado'])).toEqual(['main', 'main']);
  });

  it('paints a muscle for every line that lights the map today', () => {
    const lines = [...new Set((bankData as BankExercise[]).flatMap((e) => e.focus))];
    const bare = (l: string): string => l.replace(/\([^)]*\)/g, '');
    expect(lines.filter((l) => regionsFor([bare(l)]).size && !figureMuscles([l]).size)).toEqual([]);
  });

  it('lists every muscle once', () => {
    expect(new Set(MUSCLES).size).toBe(MUSCLES.length);
  });
});
