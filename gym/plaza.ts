// The plaza: who comes out, how each one is after their last workout, what they say and the sky over them. Pure;
// plaza-view.ts draws it and plaza-stage.ts moves it.

import { cardFrom, liveStreak, type Card } from './card';
import { DEFAULT_CHARACTER, type Character } from './character';
import type { GymData } from './data';
import type { Friend } from './friends';
import { minimiOf } from './held';

// `unknown`: a friend without a card yet, who has not opened the version that sends it.
// `sad`: five days or more without training.
export type Mood = 'today' | 'recent' | 'resting' | 'sad' | 'unknown';
export interface Person { id: string; name: string; isMe: boolean; character: Character; card: Card | null }
export type Sky = 'dia' | 'tarde' | 'noche';

export const ME = 'me';
const MAX_FRIENDS = 9;
const ALWAYS = 6; // Who trained last; the other places go by turns.
const DAY_MS = 86_400_000;

const midnight = (time: number): number => { const date = new Date(time); date.setHours(0, 0, 0, 0); return date.getTime(); };

// Calendar days since then; a day ahead (another time zone) counts as today.
export function daysSince(day: string | null, now: number): number | undefined {
  return day ? Math.max(0, Math.round((midnight(now) - Date.parse(`${day}T00:00:00`)) / DAY_MS)) : undefined;
}

export function moodOf(person: Person, now: number): Mood {
  if (!person.card) return 'unknown';
  const days = daysSince(person.card.last_workout, now);
  if (days === undefined || days >= 5) return 'sad';
  return days === 0 ? 'today' : days <= 2 ? 'recent' : 'resting';
}

export const FACE: Record<Mood, string> = { today: 'carcajada', recent: 'sonrisa', resting: 'seria', sad: 'cansada', unknown: 'sonrisa' };

// The phrase they wrote, before how the training goes.
export const statusOf = (person: Person): string | undefined => person.card?.character?.status;

export function lineOf(person: Person, now: number): string {
  if (!person.card) return 'Aún no he abierto la versión nueva.';
  const days = daysSince(person.card.last_workout, now);
  if (days === undefined) return 'Mi primer entreno está por llegar.';
  if (days >= 5) return `Jo… ${days} días sin entrenar.`;
  const streak = liveStreak(person.card, now);
  const line = days === 0 ? '¡Hoy ya está!' : days === 1 ? 'Entrené ayer.' : days === 2 ? 'Entrené hace 2 días.' : `Llevo ${days} días de descanso.`;
  return streak ? `${line} ${streak} semanas seguidas.` : line;
}

export function labelOf(person: Person, now: number): string {
  const days = person.card ? daysSince(person.card.last_workout, now) : undefined;
  const did = person.isMe ? 'entrenaste' : 'entrenó';
  const state = !person.card ? 'sin datos todavía' : days === undefined ? 'aún sin entrenar'
    : days === 0 ? `${person.isMe ? 'has' : 'ha'} entrenado hoy` : days === 1 ? `${did} ayer` : `${did} hace ${days} días`;
  return `${person.name}, ${state}`;
}

export const meFrom = (data: GymData, now: number): Person =>
  ({ id: ME, name: 'Tú', isMe: true, character: minimiOf(data) ?? DEFAULT_CHARACTER, card: cardFrom(data, now) });

const onlyFriends = (friends: Friend[]): Friend[] => friends.filter((friend) => friend.kind === 'friend');

// Up to nine, from a list with who trained last first. With more, the last places turn with each visit.
export function pickIds(friends: Friend[], visit: number): string[] {
  const ids = onlyFriends(friends).map((friend) => friend.id);
  if (ids.length <= MAX_FRIENDS) return ids;
  const others = ids.slice(ALWAYS);
  const turns = MAX_FRIENDS - ALWAYS;
  return [...ids.slice(0, ALWAYS), ...Array.from({ length: turns }, (_, i) => others[(visit * turns + i) % others.length])];
}

// The same people while the visit lasts: only who is no longer a friend leaves, and the free places are filled.
export function keepIds(current: string[], friends: Friend[], visit: number): string[] {
  const all = onlyFriends(friends).map((friend) => friend.id);
  const kept = current.filter((id) => all.includes(id));
  const next = [...pickIds(friends, visit), ...all].filter((id) => !kept.includes(id));
  return [...new Set([...kept, ...next])].slice(0, MAX_FRIENDS);
}

export const personOf = ({ id, username, card }: Friend): Person =>
  ({ id, name: card?.name ?? username, isMe: false, character: card?.character ?? DEFAULT_CHARACTER, card });

export function peopleOf(me: Person, friends: Friend[], ids: string[]): Person[] {
  const found = ids.flatMap((id) => onlyFriends(friends).filter((friend) => friend.id === id));
  return [me, ...found.map(personOf)];
}

export function todayCount(me: Person, friends: Friend[], now: number): { today: number; total: number } {
  const cards = [me.card, ...onlyFriends(friends).map((friend) => friend.card)];
  return { today: cards.filter((card) => card && daysSince(card.last_workout, now) === 0).length, total: cards.length };
}

// At home everyone goes to bed, whatever they did that day; in the plaza nobody does.
export function isBedtime(now: number): boolean {
  const hour = new Date(now).getHours();
  return hour >= 22 || hour < 7;
}

export function skyAt(now: number): Sky {
  const hour = new Date(now).getHours();
  return hour >= 21 || hour < 7 ? 'noche' : hour >= 18 ? 'tarde' : 'dia';
}
