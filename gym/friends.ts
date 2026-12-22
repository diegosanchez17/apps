// Friendships in Supabase (supabase/friends.sql): the list, sending a request, answering it and ending it. Nothing here
// throws: without a connection the rest of the app goes on as always.

import { readCard, type Card } from './card';
import { orTimeout, supabase } from './cloud';
import { isValidUsername, normalizeUsername } from './username';

export type FriendKind = 'friend' | 'received' | 'sent';
export interface Friend { id: string; username: string; kind: FriendKind; card: Card | null }

const SERVER_RESULTS = ['sent', 'accepted', 'already', 'not_found', 'self', 'limit', 'no_username'] as const;
export type SendResult = typeof SERVER_RESULTS[number] | 'invalid' | 'error';

const KINDS: readonly string[] = ['friend', 'received', 'sent'] satisfies FriendKind[];

// People write it as they see it on screen: «@marta», with capitals or a space the keyboard added.
export const cleanUsername = (raw: string): string => normalizeUsername(raw).replace(/^@/, '');

async function call(name: string, args?: Record<string, unknown>): Promise<{ data: unknown } | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;
  try {
    const { data, error } = await orTimeout(supabase().rpc(name, args));
    return error ? null : { data };
  } catch {
    return null;
  }
}

function readFriend(raw: unknown): Friend[] {
  const row = raw as { user_id?: unknown; username?: unknown; kind?: unknown; card?: unknown } | null;
  if (typeof row?.user_id !== 'string' || typeof row.kind !== 'string' || !KINDS.includes(row.kind)) return [];
  return [{ id: row.user_id, username: typeof row.username === 'string' ? row.username : 'Usuario', kind: row.kind as FriendKind, card: readCard(row.card) }];
}

const lastDay = (friend: Friend): string => friend.card?.last_workout ?? '';

// Everyone tied to the account, who trained last first; null when it could not be loaded.
export async function fetchFriends(): Promise<Friend[] | null> {
  const answer = await call('list_friends');
  if (!answer || !Array.isArray(answer.data)) return null;
  return answer.data.flatMap(readFriend)
    .sort((a, b) => lastDay(b).localeCompare(lastDay(a)) || a.username.localeCompare(b.username));
}

export async function sendRequest(raw: string): Promise<SendResult> {
  const username = cleanUsername(raw);
  if (!isValidUsername(username)) return 'invalid';
  const result = (await call('send_friend_request', { username }))?.data;
  return SERVER_RESULTS.find((known) => known === result) ?? 'error';
}

export const SEARCH_FROM = 2;
// Usernames that have `raw` in them, without those already in the list; null when they could not be asked for.
export async function searchUsers(raw: string): Promise<string[] | null> {
  const answer = await call('search_users', { term: cleanUsername(raw) });
  if (!answer || !Array.isArray(answer.data)) return null;
  return answer.data.flatMap((row: { username?: unknown } | null) => (typeof row?.username === 'string' ? [row.username] : []));
}

export const answerRequest = async (id: string, accept: boolean): Promise<boolean> => !!await call('answer_friend_request', { other: id, accept });
export const cancelRequest = async (id: string): Promise<boolean> => !!await call('cancel_friend_request', { other: id });
export const removeFriend = async (id: string): Promise<boolean> => !!await call('remove_friendship', { other: id });

export function sendMessage(result: SendResult, username: string): { text: string; ok: boolean } {
  const text: Record<SendResult, string> = {
    sent: `Solicitud enviada a ${username}`,
    accepted: `${username} ya te la había enviado: ahora sois amigos`,
    already: 'Ya sois amigos o ya se la habías enviado',
    not_found: 'No hay nadie con ese usuario',
    self: 'Ese eres tú',
    limit: 'Tienes demasiadas solicitudes sin responder. Cancela alguna',
    no_username: 'Tu cuenta no tiene nombre de usuario. Pide que te lo pongan',
    invalid: 'Escribe un usuario válido, de 3 a 20 letras o números',
    error: 'No se pudo. Revisa la conexión y prueba otra vez',
  };
  return { text: text[result], ok: result === 'sent' || result === 'accepted' };
}
