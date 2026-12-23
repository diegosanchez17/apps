// What «Amigos» knows and does: the list of this visit, the requests on their way and the taps. main.ts draws it and
// is told of every change through onFriendsChange.

import './friends.css';
import { askConfirm } from '../shared/confirm';
import { showToast } from '../shared/toast';
import { icon } from '../shared/icons';
import { liveAtHome } from './home-life';
import { FACE, moodOf, personOf } from './plaza';
import { answerRequest, cancelRequest, cleanUsername, fetchFriends, removeFriend, SEARCH_FROM, searchUsers, sendMessage, sendRequest, type Friend } from './friends';
import { addSheet, friendSheet, renderRequests, renderSuggestions, requestsSheet, type FriendsState } from './friends-view';
import { dismissSheet, openSheet } from './sheet';

let status: FriendsState['status'] = 'loading';
let friends: Friend[] = [];
const busy = new Set<string>();
const listeners = new Set<() => void>();
let loading: Promise<void> | undefined;
let sending = false;

export const friendsState = (): FriendsState => ({ status, friends, busy });
export const receivedCount = (): number => friends.filter((friend) => friend.kind === 'received').length;
export function onFriendsChange(listener: () => void): void { listeners.add(listener); }
// Only when there is something new to draw: a redraw between touching a button and letting go would lose the tap.
// The day counts too, since the rows say «Hoy».
let told = '';
function changed(): void {
  const now = JSON.stringify([status, friends, [...busy], new Date().toDateString()]);
  if (now === told) return;
  told = now;
  for (const listener of listeners) listener();
}

export function refreshFriends(): Promise<void> {
  loading ??= (async () => {
    const list = await fetchFriends();
    if (list) { friends = list; status = 'ready'; }
    else if (status !== 'ready') status = 'failed';
    loading = undefined;
    changed();
  })();
  return loading;
}

// After a change of ours: a refresh already on its way may have left before it, so it does not count.
async function refreshAfter(): Promise<void> {
  await loading;
  await refreshFriends();
}

async function act(id: string, work: () => Promise<boolean>): Promise<void> {
  if (busy.has(id)) return;
  busy.add(id);
  changed();
  const ok = await work();
  if (!ok) {
    showToast(sendMessage('error', '').text, '', { icon: icon('info') });
    busy.delete(id);
    changed();
  }
  await refreshAfter();
  busy.delete(id);
  changed();
}

// `returnFocus`: where the focus goes on closing if what opened it is gone; the list may have been redrawn behind.
export function openFriend(id: string, returnFocus: () => HTMLElement | null = () => document.querySelector<HTMLElement>('.fr-lists')): void {
  const friend = friends.find((one) => one.id === id && one.kind === 'friend');
  if (!friend) return;
  openSheet(friendSheet(friend), {
    returnFocus,
    setup(body) {
      const person = personOf(friend);
      const mood = moodOf(person, Date.now());
      const still = liveAtHome(body.querySelector<HTMLElement>('.fr-stage'), { ...person.character, mood: FACE[mood] }, { isLively: mood === 'today' });
      body.addEventListener('sheet:closed', still);
      body.querySelector('[data-friend-remove]')!.addEventListener('click', async () => {
        if (!await askConfirm({ title: `¿Eliminar a ${friend.username}?`, detail: 'Dejaréis de veros. No recibirá ningún aviso.', action: 'Eliminar' })) return;
        dismissSheet();
        void act(id, () => removeFriend(id));
      });
    },
  });
}

const SEARCH_WAIT_MS = 250;
let search = 0;
// Who has what is typed in their username. Only the last thing typed counts: an older answer arriving late is dropped.
export async function suggest(form: HTMLFormElement): Promise<void> {
  const mine = ++search;
  const box = form.querySelector<HTMLElement>('.fr-suggest');
  const term = cleanUsername((form.elements.namedItem('username') as HTMLInputElement).value);
  if (!box) return;
  if (term.length < SEARCH_FROM) { box.innerHTML = renderSuggestions('short', term); return; }
  await new Promise((resolve) => setTimeout(resolve, SEARCH_WAIT_MS));
  if (mine !== search) return;
  const found = await searchUsers(term);
  if (mine === search) box.innerHTML = renderSuggestions(found ?? 'failed', term);
}

// One of the suggestions: the request goes to them, whatever was typed.
function pickUser(button: HTMLElement): void {
  const form = button.closest<HTMLFormElement>('.fr-form');
  if (!form || sending) return;
  const input = form.elements.namedItem('username') as HTMLInputElement;
  input.value = button.dataset.username!;
  // The button goes away with the list.
  input.focus({ preventScroll: true });
  void submitRequest(form);
}

function openAdd(): void {
  openSheet(addSheet(), {
    initialFocus: (body) => body.querySelector('input'),
    setup(body) {
      body.querySelector('form')!.addEventListener('submit', (event) => {
        event.preventDefault();
        void submitRequest(event.currentTarget as HTMLFormElement);
      });
      body.addEventListener('input', () => void suggest(body.querySelector('form')!));
      body.addEventListener('click', (event) => {
        const button = (event.target as HTMLElement).closest<HTMLElement>('[data-friend-act="pick"]');
        if (button) pickUser(button);
      });
    },
  });
}

// Draws a list again with the focus where it was: on the same button if it is still there; once its row is gone, on the box.
export function redrawList(box: HTMLElement, html: string): void {
  const focused = document.activeElement instanceof HTMLElement && box.contains(document.activeElement) ? document.activeElement.dataset : undefined;
  box.innerHTML = html;
  if (!focused) return;
  const same = [...box.querySelectorAll<HTMLElement>('button:not(:disabled)')].find((one) => one.dataset.id === focused.id && one.dataset.friendAct === focused.friendAct);
  (same ?? box).focus({ preventScroll: true });
}

// The requests, kept up to date while they are open: answering one leaves the rest in sight.
let inbox: HTMLElement | null = null;
onFriendsChange(() => { if (inbox?.isConnected) redrawList(inbox, renderRequests(friendsState())); });

function openRequests(): void {
  void refreshFriends();
  openSheet(requestsSheet(friendsState()), {
    initialFocus: (body) => body.querySelector<HTMLElement>('.fr-inbox'),
    returnFocus: () => document.querySelector<HTMLElement>('.fr-bell'),
    setup(body) {
      inbox = body.querySelector<HTMLElement>('.fr-inbox');
      body.addEventListener('click', (event) => {
        const button = (event.target as HTMLElement).closest<HTMLElement>('[data-friend-act]');
        if (button) handleFriendsClick(button);
      });
    },
    onClose() { inbox = null; },
  });
}

// Whether the button was one of «Amigos».
export function handleFriendsClick(target: HTMLElement): boolean {
  const { friendAct, id = '' } = target.dataset;
  if (friendAct === 'accept') void act(id, () => answerRequest(id, true));
  else if (friendAct === 'reject') void act(id, () => answerRequest(id, false));
  else if (friendAct === 'cancel') void act(id, () => cancelRequest(id));
  else if (friendAct === 'open') openFriend(id);
  else if (friendAct === 'add') openAdd();
  else if (friendAct === 'requests') openRequests();
  else if (friendAct === 'pick') pickUser(target);
  else if (friendAct === 'retry') {
    status = 'loading';
    changed();
    void refreshFriends();
  } else return false;
  return true;
}

export async function submitRequest(form: HTMLFormElement): Promise<void> {
  if (sending) return;
  const input = form.elements.namedItem('username') as HTMLInputElement;
  const button = form.querySelector<HTMLButtonElement>('button[type="submit"]')!;
  const result = form.querySelector<HTMLElement>('[role="status"]')!;
  const typed = input.value;
  sending = true;
  button.disabled = true;
  result.textContent = '';
  const answer = await sendRequest(typed);
  const { text, ok } = sendMessage(answer, cleanUsername(typed));
  result.textContent = text;
  result.classList.toggle('is-wrong', !ok);
  sending = false;
  button.disabled = false;
  // What was typed meanwhile is the next one.
  if (ok && input.value === typed) input.value = '';
  // «Ya sois amigos» may be news here, and a request whose answer got lost may have arrived.
  if (answer !== 'invalid') await refreshAfter();
  void suggest(form);
}
