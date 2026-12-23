import { describe, expect, it } from 'vitest';
import type { Friend, FriendKind } from './friends';
import { DEFAULT_CHARACTER } from './character';
import { addSheet, friendsCard, friendSheet, renderFriendLists, renderFriends, renderRequests, renderSuggestions, requestsButton, requestsSheet, type FriendsState } from './friends-view';

const person = (id: string, kind: FriendKind, over: Partial<Friend> = {}): Friend => ({ id, username: id, kind, card: null, ...over });
const state = (friends: Friend[], over: Partial<FriendsState> = {}): FriendsState => ({ status: 'ready', friends, busy: new Set(), ...over });
const card = { character: null, name: 'Kiko', level: 8, streak: 0, last_workout: null };

describe('friend lists', () => {
  it('keeps the requests out of the list', () => {
    const html = renderFriendLists(state([person('ana', 'friend', { card }), person('luis', 'friend'), person('marta', 'received'), person('pablo', 'sent')]));
    expect(html).toContain('Tus amigos · 2');
    expect(html).not.toContain('marta');
    expect(html).not.toContain('pablo');
    expect(renderFriendLists(state([person('pablo', 'sent')]))).toContain('fr-empty');
  });

  it('invites to add someone when there is nobody', () => {
    expect(renderFriendLists(state([]))).toContain('Aún no tienes amigos aquí. Pídeles su usuario y envíales una solicitud.');
  });

  it('says how each friend is with the drawing and the words', () => {
    const now = new Date(2026, 11, 10, 12).getTime();
    const on = (day: string | null) => renderFriendLists(state([person('ana', 'friend', { card: { ...card, streak: 5, last_workout: day } })]), now);
    expect(on('2026-12-10')).toMatch(/is-today[\s\S]*Kiko[\s\S]*Hoy[\s\S]*Nivel 8 · 5 semanas/);
    expect(on('2026-12-06')).toContain('is-resting');
    expect(on('2026-12-01')).toMatch(/is-sad[\s\S]*hm-pace[\s\S]*Hace 9 días/);
    expect(on(null)).toMatch(/is-sad[\s\S]*Aún sin entrenar/);
  });

  it('shows a request by its username and a silhouette, with its answers', () => {
    const html = renderRequests(state([person('marta', 'received'), person('pablo', 'sent')]));
    expect(html).toMatch(/Recibidas · 1[\s\S]*Enviadas · 1/);
    expect(html.match(/fr-shadow/g)).toHaveLength(1);
    expect(html).toContain('data-friend-act="accept" data-id="marta"');
    expect(html).toContain('aria-label="Rechazar a marta"');
    expect(html).toContain('data-friend-act="cancel" data-id="pablo"');
    expect(html).toContain('aria-label="Cancelar la solicitud a pablo"');
  });

  it('shows a friend without a card with the original Minimi and the username', () => {
    const html = renderFriendLists(state([person('luis', 'friend')]));
    expect(html).toContain('<svg class="chr');
    expect(html).toContain('luis');
    expect(html).toContain('Sin datos todavía');
    expect(html).not.toContain('Nivel');
  });

  it('escapes what other people wrote', () => {
    const evil = person('u1', 'friend', { username: '<b>x', card: { ...card, name: '<i>Kiko' } });
    for (const html of [renderFriendLists(state([evil])), requestsSheet(state([person('u2', 'received', { username: '<b>x' }), person('u3', 'sent', { username: '<b>x' })])), friendSheet(evil)]) {
      expect(html).not.toContain('<b>x');
      expect(html).not.toContain('<i>Kiko');
    }
  });

  it('switches off the buttons of whoever is being answered', () => {
    const html = renderRequests(state([person('marta', 'received'), person('pablo', 'received')], { busy: new Set(['marta']) }));
    expect(html.match(/disabled/g)).toHaveLength(2);
  });

  it('offers to retry when the list never came', () => {
    expect(renderFriendLists(state([], { status: 'failed' }))).toContain('data-friend-act="retry"');
    expect(renderFriendLists(state([], { status: 'loading' }))).not.toContain('Aún no tienes');
    expect(renderRequests(state([], { status: 'failed' }))).toContain('data-friend-act="retry"');
    expect(renderRequests(state([]))).toContain('No hay solicitudes pendientes.');
  });

  it('counts on the bell only the requests waiting for an answer', () => {
    const received = (count: number) => Array.from({ length: count }, (_, i) => person(`u${i}`, 'received'));
    expect(requestsButton(state([person('pablo', 'sent')]))).not.toContain('fr-badge');
    expect(requestsButton(state(received(2)))).toMatch(/aria-label="Solicitudes, 2 por responder"[\s\S]*fr-badge[^>]*>2</);
    expect(requestsButton(state(received(12)))).toContain('>9+<');
  });

  it('puts each friend at home', () => {
    const at = (home?: string) => renderFriendLists(state([person('ana', 'friend', { card: { ...card, character: { ...DEFAULT_CHARACTER, ...(home && { home }) } } as never })]));
    expect(at('loft')).toContain('data-home="loft"');
    expect(at()).toContain('data-home="habitacion"');
  });

  it('says what friends see, next to the form', () => {
    const html = renderFriends(state([]));
    expect(html).toContain('fr-empty');
    expect(addSheet()).toContain('Tus amigos ven tu Minimi, su casa y su mascota, tu frase, nivel, racha y qué día entrenaste. El resto de usuarios solo puede encontrar tu nombre de usuario.');
    expect(html).toContain('Tus amigos ven tu Minimi, su casa y su mascota, tu frase, nivel, racha y qué día entrenaste. El resto de usuarios solo puede encontrar tu nombre de usuario.');
    expect(html).toContain('class="fr-lists"');
    expect(html).toMatch(/<input[^>]*autocapitalize="off"[^>]*>/);
  });
});

it('the way into the plaza goes first', () => {
  const html = renderFriends(state([]), '<i id="plaza"></i>');
  expect(html.indexOf('id="plaza"')).toBeGreaterThan(-1);
  expect(html.indexOf('id="plaza"')).toBeLessThan(html.indexOf('fr-form'));
});

describe('suggestions', () => {
  it('marks what was typed and says who the request goes to', () => {
    const html = renderSuggestions(['mariluisa'], 'luis');
    expect(html).toContain('mari<b>luis</b>a');
    expect(html).toContain('aria-label="Enviar solicitud a mariluisa"');
    expect(renderSuggestions(['<i>x'], 'x')).not.toContain('<i>x');
  });

  it('has words for nobody, too few letters and no answer', () => {
    expect(renderSuggestions([], 'zz')).toContain('Nadie nuevo');
    expect(renderSuggestions('short', '')).toContain('al menos 2 letras');
    expect(renderSuggestions('failed', 'zz')).toContain('No se han podido buscar');
  });
});

describe('friendSheet', () => {
  const now = new Date(2026, 11, 10, 12).getTime();
  const theirs = person('ana', 'friend', { card: { ...card, streak: 5, last_workout: '2026-12-10' } });

  it('says how they are doing, and only them', () => {
    const html = friendSheet(theirs, now);
    expect(html).toContain('<dt>Nivel</dt><dd>8</dd>');
    expect(html).toContain('<dt>Racha</dt><dd>5 semanas</dd>');
    expect(html).toContain('<dt>Último entreno</dt><dd>Hoy</dd>');
    expect(html).not.toContain('Tú');
    expect(html).toContain('aria-label="Eliminar a ana"');
  });

  it('has words for a friend without a card', () => {
    const html = friendSheet(person('luis', 'friend'), now);
    expect(html).toContain('Sin datos todavía');
    expect(html).not.toContain('<dl');
  });
});

describe('friendsCard', () => {
  it('counts who trained today', () => {
    const now = new Date(2026, 11, 10, 12).getTime();
    const today = { ...card, last_workout: '2026-12-10' };
    expect(friendsCard(state([person('ana', 'friend', { card: today }), person('luis', 'friend')]), now)).toContain('1 ha entrenado hoy');
    expect(friendsCard(state([person('ana', 'friend', { card: today }), person('luis', 'friend', { card: today })]), now)).toContain('2 han entrenado hoy');
  });

  it('wears the number only for requests received', () => {
    expect(friendsCard(state([person('pablo', 'sent')]))).not.toContain('fr-badge');
    const html = friendsCard(state([person('marta', 'received')]));
    expect(html).toMatch(/fr-badge[^>]*>1</);
    expect(html).toContain('1 solicitud por responder');
  });
});
