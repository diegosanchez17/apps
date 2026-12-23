// The drawings of «Amigos»: its card in «Perfil», the screen and the sheet of a friend. Only HTML; the state and what
// the buttons do live in friends-screen.ts.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { lastTrained, liveStreak, type Card } from './card';
import { DEFAULT_CHARACTER } from './character';
import { homeFigure, homePet, homeSays } from './at-home';
import { characterSvg } from './character-art';
import type { Friend, FriendKind } from './friends';
import { homeShade, homeSvg } from './home-art';
import { DEFAULT_HOME, type HomeId } from './homes';
import { daysSince, FACE, isBedtime, moodOf, personOf, type Person } from './plaza';
import { figureArt } from './plaza-view';

export interface FriendsState {
  // `failed` only while there is no list at all: once there is one, a failed refresh keeps it.
  status: 'loading' | 'failed' | 'ready';
  friends: Friend[];
  // Whoever has an answer on its way.
  busy: ReadonlySet<string>;
}

const of = (state: FriendsState, kind: FriendKind): Friend[] => state.friends.filter((friend) => friend.kind === kind);
const homeOf = (card: Card | null): HomeId => card?.character?.home ?? DEFAULT_HOME;
const weeks = (card: Card, now: number): string => { const streak = liveStreak(card, now); return streak ? `${streak} semanas` : ''; };

// Asleep or moping about (at-home.ts); if not, as in the plaza, arms up if they trained today.
const figure = (person: Person, now: number, home: HomeId): string =>
  (homeFigure(person, now, home) ?? figureArt(person, now, undefined, { armsUp: moodOf(person, now) === 'today' })) + homePet(person, now);

const section = (title: string, rows: string[], list = 'fr-list'): string => (rows.length ? `
    <section class="fr-section"><h2 class="fr-title">${title}</h2><ul class="${list}">${rows.join('')}</ul></section>` : '');

function friendTile(friend: Friend, now: number): string {
  const person = personOf(friend);
  const { card } = friend;
  const status = card?.character?.status;
  return `
      <li><button type="button" class="fr-tile is-${moodOf(person, now)}" data-friend-act="open" data-id="${escapeHtml(friend.id)}" style="--shade:${homeShade(homeOf(card))}">
        <span class="fr-fig" aria-hidden="true">${homeSvg(homeOf(card), isBedtime(now))}${figure(person, now, homeOf(card))}</span>
        <span class="fr-who"><b>${escapeHtml(person.name)}</b>
          ${card ? `<span class="fr-last">${lastTrained(card, now)}</span><small>${[`Nivel ${card.level}`, weeks(card, now)].filter(Boolean).join(' · ')}</small>${status ? `<span class="fr-says">«${escapeHtml(status)}»</span>` : ''}` : '<small>Sin datos todavía</small>'}</span>
      </button></li>`;
}

const act = (state: FriendsState, friend: Friend, name: string): string =>
  `data-friend-act="${name}" data-id="${escapeHtml(friend.id)}"${state.busy.has(friend.id) ? ' disabled' : ''}`;

// Their Minimi only comes once they are friends: until then, a silhouette.
function requestCard(state: FriendsState, friend: Friend): string {
  const user = escapeHtml(friend.username);
  return `
      <li class="fr-request">
        <span class="fr-shadow" aria-hidden="true">${characterSvg(DEFAULT_CHARACTER, { view: '50 82 100 100', shake: false, print: false, season: false })}</span>
        <div class="fr-ask"><p><b>${user}</b> quiere añadirte</p>
          <div class="fr-answers">
            <button type="button" class="btn fr-accept" ${act(state, friend, 'accept')} aria-label="Aceptar a ${user}">Aceptar</button>
            <button type="button" class="icon-act" ${act(state, friend, 'reject')} aria-label="Rechazar a ${user}">${icon('close')}</button>
          </div></div>
      </li>`;
}

function sentRow(state: FriendsState, friend: Friend): string {
  const user = escapeHtml(friend.username);
  return `
      <li class="fr-row">
        <span class="fr-who"><b>${user}</b></span><span class="fr-wait">Pendiente</span>
        <button type="button" class="icon-act" ${act(state, friend, 'cancel')} aria-label="Cancelar la solicitud a ${user}">${icon('close')}</button>
      </li>`;
}

// Nothing to show yet: the list is on its way or never came.
function notReady(state: FriendsState): string | undefined {
  if (state.status === 'loading') return '<p class="fr-note">Cargando…</p>';
  if (state.status === 'failed') {
    return `
    <div class="fr-note"><p>No se ha podido cargar tu lista. Revisa la conexión.</p>
      <button type="button" class="btn fr-retry" data-friend-act="retry">Reintentar</button></div>`;
  }
  return undefined;
}

export function renderFriendLists(state: FriendsState, now = Date.now()): string {
  const friends = of(state, 'friend');
  // `fr-empty` brings out the form under the lists.
  return notReady(state) ?? (friends.length ? section(`Tus amigos · ${friends.length}`, friends.map((friend) => friendTile(friend, now)), 'fr-tiles')
    : '<p class="fr-note fr-empty">Aún no tienes amigos aquí. Pídeles su usuario y envíales una solicitud.</p>');
}

// How many wait for an answer of ours, on the corner of whatever leads to them. The words go in its label.
const badge = (count: number): string => (count ? `<i class="fr-badge" aria-hidden="true">${count > 9 ? '9+' : count}</i>` : '');
const waitingText = (count: number): string => `${count} ${count === 1 ? 'solicitud' : 'solicitudes'} por responder`;

// Beside «+»: the requests, in a sheet of their own.
export function requestsButton(state: FriendsState): string {
  const waiting = of(state, 'received').length;
  return `<button type="button" class="menu-btn fr-bell" data-friend-act="requests" aria-label="Solicitudes${waiting ? `, ${waiting} por responder` : ''}">${icon('bell')}${badge(waiting)}</button>`;
}

export function renderRequests(state: FriendsState): string {
  const received = of(state, 'received');
  const sent = of(state, 'sent');
  return notReady(state) ?? ((section(`Recibidas · ${received.length}`, received.map((friend) => requestCard(state, friend)), 'fr-requests')
    + section(`Enviadas · ${sent.length}`, sent.map((friend) => sentRow(state, friend)))) || '<p class="fr-note">No hay solicitudes pendientes.</p>');
}

export const requestsSheet = (state: FriendsState): string => `
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      <h2 id="sheet-title">Solicitudes</h2>
      <button type="button" class="sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
    </div>
    <div class="fr-inbox" tabindex="-1">${renderRequests(state)}</div>`;

// What goes under the field while a username is typed: `short` until there are enough letters, `failed` without an answer.
export function renderSuggestions(found: string[] | 'short' | 'failed', term: string): string {
  if (found === 'short') return '<p class="fr-hint">Escribe al menos 2 letras y elige a quién añadir.</p>';
  if (found === 'failed') return '<p class="fr-hint">No se han podido buscar usuarios. Escribe el nombre completo y envía la solicitud.</p>';
  if (!found.length) return '<p class="fr-hint">Nadie nuevo coincide con esa búsqueda.</p>';
  return `<ul class="fr-found" aria-label="Usuarios que coinciden">${found.map((name) => {
    const at = name.indexOf(term);
    const shown = at < 0 ? escapeHtml(name) : `${escapeHtml(name.slice(0, at))}<b>${escapeHtml(term)}</b>${escapeHtml(name.slice(at + term.length))}`;
    return `
        <li><button type="button" class="fr-pick" data-friend-act="pick" data-username="${escapeHtml(name)}" aria-label="Enviar solicitud a ${escapeHtml(name)}"><span>${shown}</span><i class="fr-plus">${icon('plus')}</i></button></li>`;
  }).join('')}</ul>`;
}

const requestForm = (id: string): string => `
    <form class="fr-form" novalidate>
      <label for="${id}">Nombre de usuario</label>
      <div class="fr-send">
        <input id="${id}" name="username" type="text" maxlength="21" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="send" />
        <button type="submit" class="btn">Enviar</button>
      </div>
      <p class="fr-result" role="status"></p>
      <div class="fr-suggest">${renderSuggestions('short', '')}</div>
      <p class="fr-privacy">Tus amigos ven tu Minimi, su casa y su mascota, tu frase, nivel, racha y qué día entrenaste. El resto de usuarios solo puede encontrar tu nombre de usuario.</p>
    </form>`;

// `plaza` is its card (plaza-view.ts), already drawn. The form stays out of the lists, which are redrawn with any news;
// friends.css shows it only while there is nobody, and «+» opens the same one in a sheet.
export function renderFriends(state: FriendsState, plaza = ''): string {
  return `
    ${plaza}
    <div class="fr-lists" tabindex="-1">${renderFriendLists(state)}</div>
    ${requestForm('fr-username')}`;
}

export const addSheet = (): string => `
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      <h2 id="sheet-title">Añadir amigo</h2>
      <button type="button" class="sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
    </div>
    <div class="fr-add">${requestForm('fr-username-sheet')}</div>`;

// The entry in «Perfil»: the first friends looking over its edge, and how many wait for an answer.
export function friendsCard(state: FriendsState, now = Date.now()): string {
  const friends = of(state, 'friend');
  const waiting = of(state, 'received').length;
  const today = friends.filter(({ card }) => card && daysSince(card.last_workout, now) === 0).length;
  const detail = waiting ? waitingText(waiting)
    : today ? `${today} ${today === 1 ? 'ha' : 'han'} entrenado hoy`
    : friends.length ? `${friends.length} ${friends.length === 1 ? 'amigo' : 'amigos'}`
    : state.status === 'ready' ? 'Añade a alguien' : '';
  const bust = (friend: Friend): string => {
    const person = personOf(friend);
    return characterSvg({ ...person.character, mood: FACE[moodOf(person, now)] }, { view: '56 76 88 88', shake: false, print: false });
  };
  return `
    <button type="button" class="friends-card" data-action="friends">
      <span class="fr-card-text"><b>Amigos${badge(waiting)}</b><small>${detail}</small></span>
      <span class="fr-peek" aria-hidden="true">${friends.slice(0, 3).map(bust).join('')}</span>
      ${icon('chevron')}
    </button>`;
}

export function friendSheet(friend: Friend, now = Date.now()): string {
  const person = personOf(friend);
  const { card } = friend;
  const fact = (label: string, value: string): string => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
  return `
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      <h2 id="sheet-title">${escapeHtml(person.name)}</h2>
      <button type="button" class="sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
    </div>
    <div class="fr-sheet">
      <div class="fr-stage" aria-hidden="true">${homeSvg(homeOf(card), isBedtime(now))}<span class="fr-fig">${figure(person, now, homeOf(card))}</span>${homeSays(person, now)}</div>
      ${card?.character?.status ? `<p class="sr-only">Dice: ${escapeHtml(card.character.status)}</p>` : ''}
      ${card ? `<dl class="fr-facts">
        ${fact('Nivel', String(card.level))}
        ${fact('Racha', weeks(card, now) || 'Sin racha')}
        ${fact('Último entreno', lastTrained(card, now))}
      </dl>` : '<p class="fr-sheet-activity">Sin datos todavía</p>'}
      <div class="fr-sheet-foot">
        <p class="fr-sheet-user">Usuario: ${escapeHtml(friend.username)}</p>
        <button type="button" class="icon-act fr-remove" data-friend-remove aria-label="Eliminar a ${escapeHtml(friend.username)}" title="Eliminar amigo">${icon('trash')}</button>
      </div>
    </div>`;
}
