// «Tienda» as it is drawn: one family at a time, and how far away is what cannot be paid yet.
import { describe, expect, it, vi } from 'vitest';
import { migrate } from './data';
import { MAX_COINS, shopFamily } from './shop';

vi.stubGlobal('window', { addEventListener: () => {}, matchMedia: () => ({ matches: false, addEventListener: () => {} }) });
vi.stubGlobal('document', { addEventListener: () => {}, querySelector: () => null, documentElement: {} });
vi.stubGlobal('history', { state: null });
const { renderShop } = await import('./shop-view');

// Whoever has earned exactly `coins`.
function rich(coins: number) {
  const data = migrate({ sessions: [] });
  for (let left = coins, i = 0; left > 0; left -= MAX_COINS, i++) {
    data.sessions.push({ id: `s${i}`, date: new Date(2026, 11, 1 + i).toISOString(), routineId: 'rutina-03', dayId: 'push', entries: {}, coins: Math.min(left, MAX_COINS) });
  }
  return data;
}
const [cheapest] = shopFamily('home');

describe('renderShop', () => {
  it('has a pill per family and shows only the chosen one', () => {
    const html = renderShop(rich(0), 'pet');
    expect([...html.matchAll(/data-shop-family="(\w+)" aria-pressed="(true|false)">([^<]+)</g)].map((m) => [m[1], m[2], m[3]])).toEqual([
      ['home', 'false', 'Casas'], ['pet', 'true', 'Mascotas'], ['item', 'false', 'Objetos'], ['theme', 'false', 'Temas'], ['celebration', 'false', 'Celebraciones'], ['palette', 'false', 'Paletas'],
    ]);
    expect(html.match(/data-action="shop-item"/g)).toHaveLength(shopFamily('pet').length);
    expect(html).not.toContain(`data-id="${cheapest.id}"`);
  });

  it('says how many coins are missing, and nothing once there are enough', () => {
    const line = (coins: number): string => renderShop(rich(coins), 'home').split('<li>').find((li) => li.includes(`data-id="${cheapest.id}"`)) ?? '';
    expect(line(cheapest.price - 5)).toContain('te faltan 5');
    expect(line(cheapest.price - 1)).toContain('te falta 1');
    expect(line(cheapest.price)).not.toContain('te falta');
  });

  it('says what is already owned', () => {
    const data = rich(0);
    data.shop = { ...data.shop, owned: [cheapest.id] };
    expect(renderShop(data, 'home')).toContain('Tuya');
  });

  it('leaves the balance to the top bar', () => {
    expect(renderShop(rich(9), 'home')).not.toContain('sh-wallet');
  });
});
