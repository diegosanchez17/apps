import { describe, expect, it } from 'vitest';
import { homePet, homeSays } from './at-home';
import { cardFrom, readCard } from './card';
import { DEFAULT_CHARACTER } from './character';
import { migrate } from './data';
import { friendSheet, renderFriendLists } from './friends-view';
import type { Friend } from './friends';
import { petInBed, petSvg } from './pet-art';
import { fixPet, ownedPets, petOf, PETS } from './pets';
import { personOf } from './plaza';
import { bubbleHtml } from './plaza-view';
import { profileHead } from './profile';
import { SHOP_ITEMS } from './shop';
import { fixStatus, STATUS_IDEAS, STATUS_LENGTH } from './status';

const noon = new Date(2026, 9, 20, 12).getTime();
const night = new Date(2026, 9, 20, 23).getTime();
const mine = (over: object = {}) => migrate({ sessions: [], character: DEFAULT_CHARACTER, ...over });
const trip = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const friend = (inside: object): Friend =>
  ({ id: 'a', username: 'ana', kind: 'friend', card: readCard({ character: { ...DEFAULT_CHARACTER, ...inside }, name: 'Ana', level: 3, streak: 0, last_workout: '2026-10-20' }) });

describe('pets', () => {
  it('all come from the shop, with the same names', () => {
    const sold = SHOP_ITEMS.filter((item) => item.kind === 'pet');
    expect(sold.map(({ id, name }) => ({ id, name }))).toEqual(PETS.map(({ id, name }) => ({ id, name })));
    expect(new Set(SHOP_ITEMS.map(({ id }) => id)).size).toBe(SHOP_ITEMS.length);
  });

  it('only one that is owned is at home, and it survives a backup', () => {
    expect(petOf(mine())).toBeUndefined();
    expect(petOf(mine({ pet: 'gato' }))).toBeUndefined();
    expect(petOf(mine({ pet: '<i>', shop: { owned: ['gato'] } }))).toBeUndefined();
    const data = mine({ pet: 'gato', shop: { owned: ['gato', 'loro'] } });
    expect(ownedPets(data)).toEqual(['gato', 'loro']);
    expect(petOf(migrate(trip(data)))).toBe('gato');
    expect(fixPet({})).toBeUndefined();
  });

  it('are sound drawings, awake and asleep', () => {
    for (const { id } of PETS) for (const art of [petSvg(id), petInBed(id)]) expect(art).not.toMatch(/undefined|NaN|\[object/);
  });

  it('sit beside whoever they live with by day, and sleep on the bed at night', () => {
    const data = mine({ pet: 'perro', shop: { owned: ['perro'] } });
    expect(profileHead(data, noon)).toMatch(/data-action="pet" aria-label="Acariciar a tu mascota: perro"/);
    expect(profileHead(data, noon)).not.toContain('pet-asleep');
    expect(profileHead(data, night)).toMatch(/in-bed[\s\S]*pet-asleep" data-pet-id="perro"/);
    expect(profileHead(data, night)).not.toContain('data-action="pet"');
    expect(profileHead(mine(), noon)).not.toContain('data-pet-id');
    expect(homePet(personOf(friend({ pet: 'loro' })), noon)).toContain('data-pet-id="loro"');
    expect(homePet(personOf(friend({ pet: 'loro' })), night)).toBe('');
  });
});

describe('the phrase', () => {
  it('is one short line, or nothing', () => {
    expect(fixStatus('  Día   de\npierna ')).toBe('Día de pierna');
    expect(fixStatus('   ')).toBeUndefined();
    expect(fixStatus(7)).toBeUndefined();
    expect([...fixStatus('💪'.repeat(90))!]).toHaveLength(STATUS_LENGTH);
    expect(fixStatus('a\u202eb\u0000c')).toBe('a b c');
    for (const idea of STATUS_IDEAS) expect(fixStatus(idea)).toBe(idea);
  });

  it('is said in «Perfil»; with none, nothing hangs over the house and it is written from the strip under it', () => {
    expect(profileHead(mine({ status: '<b>Hola' }), noon)).toMatch(/class="hm-says" data-action="status"[^>]*>&#60;b&#62;Hola</);
    expect(profileHead(mine({ status: 'Hola' }), night)).toContain('hm-says is-dream');
    const [house, strip] = profileHead(mine(), noon).split('class="pf-id"');
    expect(house).not.toMatch(/hm-says|data-action="status"/);
    expect(strip).toContain('aria-label="Escribir tu frase"');
    expect(profileHead(mine({ status: 'Hola' }), noon).split('class="pf-id"')[1]).toContain('aria-label="Cambiar tu frase"');
    expect(profileHead(migrate({ sessions: [] }), noon)).not.toContain('data-action="status"');
  });

  it('reaches friends with the pet, inside the character, and never as markup', () => {
    const data = mine({ pet: 'gato', shop: { owned: ['gato'] }, status: 'A por el récord' });
    const card = cardFrom(data, noon);
    expect(card.character).toEqual({ ...DEFAULT_CHARACTER, pet: 'gato', status: 'A por el récord' });
    expect(readCard(trip(card))!.character).toEqual(card.character);
    expect(cardFrom(mine({ pet: 'gato' }), noon).character).toEqual(DEFAULT_CHARACTER);
    expect(readCard({ character: { ...DEFAULT_CHARACTER, pet: 'unicornio', status: 9 } })!.character).toEqual(DEFAULT_CHARACTER);

    const loud = friend({ status: '<img src=x>' });
    for (const html of [homeSays(personOf(loud), noon), friendSheet(loud, noon), bubbleHtml(personOf(loud), noon), renderFriendLists({ status: 'ready', friends: [loud], busy: new Set() }, noon)]) {
      expect(html).toContain('&#60;img src=x&#62;');
      expect(html).not.toContain('<img src=x');
    }
    expect(friendSheet(friend({}), noon)).not.toMatch(/hm-says|Dice:/);
  });
});
