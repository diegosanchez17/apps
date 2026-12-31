import { describe, expect, it } from 'vitest';
import { medalsFor } from './achievements';
import { cardFrom, readCard } from './card';
import { DEFAULT_CHARACTER } from './character';
import { migrate } from './data';
import { homeSvg, tallHomeSvg } from './home-art';
import { FULLEST } from './home-medals';
import { homeOf, HOMES, ownedHomes } from './homes';
import { friendSheet } from './friends-view';
import { profileHead } from './profile';
import { SHOP_ITEMS } from './shop';
import { brokenPaths } from './svg-paths.testing';

const withHome = (home: unknown, owned: string[] = []) => migrate({ sessions: [], home, shop: { owned } } as never);
const trip = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

describe('homes', () => {
  it('has four free ones and sells the rest', () => {
    const sold = SHOP_ITEMS.filter((item) => item.kind === 'home').map((item) => item.id);
    expect(sold).toEqual(['cabana', 'playa', 'loft', 'dojo', 'gamer', 'castillo', 'atico', 'submarino', 'nave']);
    const free = ['habitacion', 'garaje', 'patio', 'vestuario'];
    expect(HOMES.map(({ id }) => id)).toEqual([...free, ...sold]);
    for (const item of SHOP_ITEMS.filter((i) => i.kind === 'home')) expect(HOMES.find(({ id }) => id === item.id)!.name).toBe(item.name);
    expect(ownedHomes(withHome(undefined))).toEqual(free);
    expect(ownedHomes(withHome(undefined, ['loft']))).toEqual([...free, 'loft']);
  });

  it('falls back to the bedroom when unknown or not owned', () => {
    expect(homeOf(withHome(undefined))).toBe('habitacion');
    expect(homeOf(withHome('<i>'))).toBe('habitacion');
    expect(homeOf(withHome({}))).toBe('habitacion');
    expect(homeOf(withHome('garaje'))).toBe('garaje');
    expect(homeOf(withHome('atico'))).toBe('habitacion');
    expect(homeOf(withHome('atico', ['atico']))).toBe('atico');
  });

  it('survives a backup, even one bought elsewhere', () => {
    const back = migrate(trip(withHome('atico')));
    expect(homeOf(back)).toBe('habitacion');
    back.shop.owned = ['atico'];
    expect(homeOf(back)).toBe('atico');
  });

  it('is not the same as making a Minimi', () => {
    const data = withHome('garaje');
    expect(data.character).toBeUndefined();
    expect(profileHead(data)).toContain('Crea tu Minimi');
    expect(medalsFor(data).find(({ id }) => id === 'minimi')!.unlocked).toBe(false);
  });

  it('reaches friends inside the character, without new columns', () => {
    const card = cardFrom(withHome('garaje'));
    expect(Object.keys(card).sort()).toEqual(['character', 'last_workout', 'level', 'name', 'streak']);
    expect(card.character).toEqual({ ...DEFAULT_CHARACTER, home: 'garaje' });
    expect(readCard(trip(card))!.character!.home).toBe('garaje');
    expect(cardFrom(withHome(undefined)).character).toBeNull();
    expect(cardFrom(withHome('atico')).character).toBeNull();
  });

  it('shows the one of each person, and the bedroom when it is unknown', () => {
    const sheet = (home?: string) => friendSheet({ id: 'u', username: 'luis', kind: 'friend', card: readCard({ character: { ...DEFAULT_CHARACTER, home } }) });
    expect(sheet('cabana')).toContain('data-home="cabana"');
    expect(sheet('iglu')).toContain('data-home="habitacion"');
    expect(sheet()).toContain('data-home="habitacion"');
    expect(friendSheet({ id: 'u', username: 'luis', kind: 'friend', card: null })).toContain('data-home="habitacion"');
    expect(profileHead(withHome('garaje'))).toContain('data-home="garaje"');
  });

  it('draws them all, with ids of their own', () => {
    for (const { id } of HOMES) {
      const svg = homeSvg(id);
      expect(svg).toContain(`data-home="${id}"`);
      expect(svg).not.toMatch(/undefined|NaN|\[object/);
    }
    for (const home of ['atico', 'dojo', 'submarino', 'nave'] as const) {
      const ids = [homeSvg(home), homeSvg(home)].map((svg) => /id="([^"]+)"/.exec(svg)![1]);
      expect(ids[0]).not.toBe(ids[1]);
    }
  });

  it('has them all from floor to ceiling for «Minimi», and leaves the others as they were', () => {
    for (const { id } of HOMES) {
      const tall = tallHomeSvg(id, true, 3);
      expect(tall).toContain(`class="home is-tall is-night" data-home="${id}"`);
      expect(tall).not.toMatch(/undefined|NaN|\[object/);
      const ids = [...tall.matchAll(/ id="([^"]+)"/g)].map((match) => match[1]);
      expect(new Set(ids).size, id).toBe(ids.length);
      for (const [, used] of tall.matchAll(/url\(#([^)]+)\)/g)) expect(ids, id).toContain(used);
      expect(homeSvg(id)).not.toMatch(/is-tall|hm-cups/);
    }
  });
});

describe('The paths of the homes', () => {
  it.each(HOMES.map(({ id }) => id))('are whole in %s, by day and at night', (id) => {
    expect([...brokenPaths(homeSvg(id)), ...brokenPaths(homeSvg(id, true))]).toEqual([]);
    for (let full = 0; full <= FULLEST; full++) for (const isNight of [false, true]) expect(brokenPaths(tallHomeSvg(id, isNight, full)), `${full}`).toEqual([]);
  });

  it('are told apart from the broken ones', () => {
    expect(brokenPaths('<path d="M1 2q3-4 5 .6Z"/><path d="M1 2q3-4--5 6Z"/><path d="M1 2q3 4 5Z"/>')).toEqual(['M1 2q3-4--5 6Z', 'M1 2q3 4 5Z']);
  });
});
