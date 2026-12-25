import { describe, expect, it } from 'vitest';
import { medalsFor } from './achievements';
import { homePet, homeSays } from './at-home';
import { cardFrom, readCard } from './card';
import { DEFAULT_CHARACTER } from './character';
import { migrate, type GymData } from './data';
import { friendSheet, renderFriendLists } from './friends-view';
import type { Friend } from './friends';
import { petInBed, petSvg } from './pet-art';
import { fixPet, ownedPets, petOf, PETS } from './pets';
import { personOf } from './plaza';
import { bubbleHtml } from './plaza-view';
import { profileHead } from './profile';
import { balance, buy, SHOP_ITEMS, shopItem } from './shop';
import { fixStatus, STATUS_IDEAS, STATUS_LENGTH } from './status';
import { brokenPaths } from './svg-paths.testing';

const noon = new Date(2026, 9, 20, 12).getTime();
const night = new Date(2026, 9, 20, 23).getTime();
const mine = (over: object = {}) => migrate({ sessions: [], character: DEFAULT_CHARACTER, ...over });
const trip = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const friend = (inside: object): Friend =>
  ({ id: 'a', username: 'ana', kind: 'friend', card: readCard({ character: { ...DEFAULT_CHARACTER, ...inside }, name: 'Ana', level: 3, streak: 0, last_workout: '2026-10-20' }) });

describe('pets', () => {
  it('has two free ones and sells the rest, with the same names', () => {
    const sold = SHOP_ITEMS.filter((item) => item.kind === 'pet').map(({ id, name }) => ({ id, name }));
    expect(PETS.map(({ id, name }) => ({ id, name }))).toEqual([{ id: 'perro', name: 'Perro' }, { id: 'gato', name: 'Gato' }, ...sold]);
    expect(sold.map(({ id }) => id)).toEqual(['tortuga', 'conejo', 'pinguino', 'loro', 'capibara', 'panda', 'ajolote', 'dragon']);
    expect(new Set(SHOP_ITEMS.map(({ id }) => id)).size).toBe(SHOP_ITEMS.length);
  });

  it('a new account with no coins can have a free one, and only looks at the others', () => {
    expect(balance(mine())).toBe(0);
    expect(ownedPets(mine())).toEqual(['perro', 'gato']);
    expect(petOf(mine())).toBeUndefined();
    expect(petOf(mine({ pet: 'gato' }))).toBe('gato');
    expect(petOf(mine({ pet: 'capibara' }))).toBeUndefined();
    expect(shopItem('capibara')).toBeDefined();
    for (const id of ownedPets(mine())) expect(shopItem(id), id).toBeUndefined();
  });

  it('whoever bought one that is free now keeps it, gets its coins back and does not lose the medal', () => {
    const before = trip(mine({ pet: 'gato', shop: { owned: ['gato'] } }));
    const data = migrate({ ...before, sessions: Array.from({ length: 5 }, (_, i) => ({ id: `s${i}`, date: '2026-12-20', routineId: 'r', dayId: 'd', entries: {}, coins: 5 })) });
    expect(petOf(data)).toBe('gato');
    expect(balance(data)).toBe(25);
    expect(buy(data, 'gato')).toBe(false);
    const medal = (of: GymData) => medalsFor(of).find(({ id }) => id === 'compra')!.unlocked;
    expect(medal(data)).toBe(true);
    expect(medal(mine({ pet: 'gato' }))).toBe(false);
  });

  it('only one that is owned is at home, and it survives a backup', () => {
    expect(petOf(mine({ pet: 'loro' }))).toBeUndefined();
    expect(petOf(mine({ pet: '<i>', shop: { owned: ['loro'] } }))).toBeUndefined();
    const data = mine({ pet: 'loro', shop: { owned: ['ajolote', 'loro'] } });
    expect(ownedPets(data)).toEqual(['perro', 'gato', 'loro', 'ajolote']);
    expect(petOf(migrate(trip(data)))).toBe('loro');
    expect(fixPet({})).toBeUndefined();
  });

  it('are sound drawings, awake and asleep', () => {
    for (const { id } of PETS) for (const art of [petSvg(id), petInBed(id)]) expect(art).not.toMatch(/undefined|NaN|\[object/);
  });

  it('all blink, move something else while awake and breathe while asleep', () => {
    for (const { id } of PETS.filter((pet) => pet.id !== 'tortuga')) expect(petSvg(id), id).toMatch(/class="pet-(tail|ear|wing)/);
    for (const { id } of PETS) {
      expect(petSvg(id).match(/class="pet-eye"/g), id).toHaveLength(2);
      expect(petInBed(id), id).toContain('class="pet-breath"');
      expect(petInBed(id), id).not.toContain('pet-eye');
    }
  });

  it('sit beside whoever they live with by day, and sleep on the bed at night', () => {
    const data = mine({ pet: 'perro' });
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
    const [house, strip] = profileHead(mine(), noon).split('class="pf-id blk"');
    expect(house).not.toMatch(/hm-says|data-action="status"/);
    expect(strip).toContain('aria-label="Escribir tu frase"');
    expect(profileHead(mine({ status: 'Hola' }), noon).split('class="pf-id blk"')[1]).toContain('aria-label="Cambiar tu frase"');
    expect(profileHead(migrate({ sessions: [] }), noon)).not.toContain('data-action="status"');
  });

  it('reaches friends with the pet, inside the character, and never as markup', () => {
    const data = mine({ pet: 'capibara', shop: { owned: ['capibara'] }, status: 'A por el récord' });
    const card = cardFrom(data, noon);
    expect(card.character).toEqual({ ...DEFAULT_CHARACTER, pet: 'capibara', status: 'A por el récord' });
    expect(readCard(trip(card))!.character).toEqual(card.character);
    expect(cardFrom(mine({ pet: 'capibara' }), noon).character).toEqual(DEFAULT_CHARACTER);
    expect(readCard({ character: { ...DEFAULT_CHARACTER, pet: 'unicornio', status: 9 } })!.character).toEqual(DEFAULT_CHARACTER);

    const loud = friend({ status: '<img src=x>' });
    for (const html of [homeSays(personOf(loud), noon), friendSheet(loud, noon), bubbleHtml(personOf(loud), noon), renderFriendLists({ status: 'ready', friends: [loud], busy: new Set() }, noon)]) {
      expect(html).toContain('&#60;img src=x&#62;');
      expect(html).not.toContain('<img src=x');
    }
    expect(friendSheet(friend({}), noon)).not.toMatch(/hm-says|Dice:/);
  });
});

it.each(PETS.map(({ id }) => id))('%s is drawn with whole paths, awake and asleep', (id) => {
  expect([...brokenPaths(petSvg(id)), ...brokenPaths(petInBed(id))]).toEqual([]);
});
