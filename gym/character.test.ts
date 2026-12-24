import { describe, expect, it } from 'vitest';
import { DEFAULT_CHARACTER, fixCharacter, fixName, OPTIONS, TRAITS } from './character';
import { migrate } from './data';

describe('Character', () => {
  it('has no repeated ids and valid defaults', () => {
    for (const trait of TRAITS) {
      const ids = OPTIONS[trait].map((option) => option.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids).toContain(DEFAULT_CHARACTER[trait]);
    }
  });

  it('no two colours of the clothes look the same', () => {
    const rgb = (hex: string): number[] => [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
    const colors = OPTIONS.topColor.map(({ id, color }) => ({ id, color, parts: rgb(color!) }));
    expect(colors.length).toBeGreaterThanOrEqual(32);
    for (const [i, a] of colors.entries()) {
      expect(a.color, a.id).toMatch(/^#[0-9a-f]{6}$/);
      for (const b of colors.slice(i + 1)) expect(Math.hypot(...a.parts.map((v, at) => v - b.parts[at])), `${a.id} / ${b.id}`).toBeGreaterThan(24);
    }
  });

  it('keeps every garment and colour that was already chosen by someone', () => {
    const before = {
      top: 'estampada sudadera camiseta tirantes top oversize compresion corta asimetrico chandal terciopelo baby superpuesta bandana baloncesto universitaria rugby vaquera rombos',
      bottom: 'bolsillos corto mallas cargo jogger ciclista campana baggy pantalon-chandal piratas vaquera plisada rectos',
      shoes: 'clasicas gruesas chanclas peludas lona retro',
      topColor: 'negro blanco gris granate rosa amarillo verde oliva azul morado crema marron naranja celeste lila vaquero vaquero-oscuro',
    };
    for (const [trait, ids] of Object.entries(before)) for (const id of ids.split(' ')) expect(OPTIONS[trait as keyof typeof before].map((option) => option.id as string), trait).toContain(id);
  });

  it('keeps every other option that was already chosen by someone, and adds to each', () => {
    const before = {
      skin: 'porcelana claro beige calido miel aceituna canela castano moreno ebano',
      mood: 'sonrisa carcajada dientes guino picara lengua beso enamorada sorprendida seria cansada triste enfadada',
      eyes: 'felices redondos almendrados rasgados grandes pestanas',
      eyeColor: 'negros marrones avellana miel ambar oliva verdes verde-claro turquesa celestes azules azul-oscuro grises violetas rosas rojos',
      brows: 'sin finas normales gruesas', freckles: 'no si', beard: 'ninguna tres-dias bigote perilla corta larga', build: 'delgada media ancha',
      marks: 'nada vitiligo lunares estrias', armInk: 'nada alambre tribal corazon estrellas mariposa rosa manga',
      bodyInk: 'nada cuello alas pecho rosas sol enredadera cadera', legInk: 'nada alambre tribal rosa rayo estrella mariposa',
      glasses: 'ninguna redondas cuadradas sol gato media-montura aviador sin-montura alargadas envolventes corazon estrella',
      earrings: 'ninguno aros boton aros-grandes aros-grandes-plata varios perla largos cruz estrella corazon cerezas dilatacion',
      head: 'nada gorra cinta panuelo gorra-atras gorro pescador vaquero visera bandana diadema lazo mariposas orejas cascos corona',
    };
    for (const [trait, list] of Object.entries(before)) {
      const ids = OPTIONS[trait as keyof typeof before].map((option) => option.id as string);
      for (const id of list.split(' ')) expect(ids, trait).toContain(id);
      expect(ids.length, trait).toBeGreaterThan(list.split(' ').length);
    }
  });

  it('keeps known values and replaces the rest one by one', () => {
    const fixed = fixCharacter({ hair: 'afro', skin: '"><script>', beard: 7, extra: 'x' });
    expect(fixed).toEqual({ ...DEFAULT_CHARACTER, hair: 'afro' });
  });

  it('is nothing when the saved value is not an object', () => {
    for (const raw of [undefined, null, 'afro', 3, []]) expect(fixCharacter(raw)).toBeUndefined();
  });

  it('travels through migrate, and is absent until created', () => {
    expect('character' in migrate({ sessions: [] })).toBe(false);
    expect(migrate({ character: { hair: 'afro' } }).character?.hair).toBe('afro');
    const data = migrate({ character: { hair: 'mono' } });
    expect(migrate(JSON.parse(JSON.stringify(data))).character).toEqual(data.character);
  });

  it('has a short name of its own, kept through a save', () => {
    expect(fixName('  Kiko \n el  Grande y fuerte ')).toBe('Kiko el Gran');
    for (const raw of ['   ', '', 3, null, undefined]) expect(fixName(raw)).toBeUndefined();
    const mine = migrate({ characterName: 'Kiko', character: { hair: 'afro' } });
    expect(migrate(JSON.parse(JSON.stringify(mine))).characterName).toBe('Kiko');
  });

  // Taken away on purpose; whoever wore the scars keeps the rest of the character.
  it('no longer offers scars or plasters, and leaves whoever had them without marks', () => {
    expect(OPTIONS.marks.map(({ id }) => id as string).filter((id) => ['cicatriz', 'tiritas'].includes(id))).toEqual([]);
    expect(fixCharacter({ ...DEFAULT_CHARACTER, hair: 'afro', marks: 'cicatriz' })).toEqual({ ...DEFAULT_CHARACTER, hair: 'afro', marks: 'nada' });
  });
});
