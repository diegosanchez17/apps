// The card friends see: the Minimi, its name and how the training goes, never the workouts themselves. Pure;
// card-sync.ts uploads it and supabase/friends.sql decides who reads it.

import { DEFAULT_CHARACTER, fixCharacter, fixName, type Character } from './character';
import type { GymData } from './data';
import { DEFAULT_HOME, fixHome, homeOf, type HomeId } from './homes';
import { levelFor } from './level';
import { lastTrainedLabel, weekStart, weekStreak } from './progress';

export interface Card {
  // Its home travels inside: every key of the card is a column, and this one is free-form. Older versions ignore it.
  character: (Character & { home?: HomeId }) | null;
  name: string | null;
  level: number;
  streak: number;
  // A calendar day of the person's own clock (YYYY-MM-DD), without the hour.
  last_workout: string | null;
}

const two = (n: number): string => String(n).padStart(2, '0');
const localDay = (time: number): string => {
  const date = new Date(time);
  return `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
};
// Midnight of that day here: a bare YYYY-MM-DD would be read as UTC and could land on the day before.
const startOf = (day: string): string => `${day}T00:00:00`;

// The usual bedroom is left out, so whoever never chose keeps the same card as before.
function characterFrom(data: GymData): Card['character'] {
  const home = homeOf(data);
  return home === DEFAULT_HOME ? data.character ?? null : { ...(data.character ?? DEFAULT_CHARACTER), home };
}

export function cardFrom(data: GymData, now = Date.now()): Card {
  const last = data.sessions.reduce((newest, session) => Math.max(newest, Date.parse(session.date) || 0), 0);
  return {
    character: characterFrom(data),
    name: data.characterName ?? null,
    level: levelFor(data.sessions.length).level,
    streak: weekStreak(data.sessions, now),
    last_workout: last ? localDay(last) : null,
  };
}

const whole = (raw: unknown, min: number): number => (typeof raw === 'number' && Number.isFinite(raw) ? Math.max(min, Math.floor(raw)) : min);

// Someone else's card as it came from the server: anything broken, or from a newer version, falls back to a default.
export function readCard(raw: unknown): Card | null {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const from = raw as Record<string, unknown>;
  const day = from.last_workout;
  const character = fixCharacter(from.character);
  const home = character && fixHome((from.character as { home?: unknown }).home);
  return {
    character: character ? { ...character, ...(home && { home }) } : null,
    name: fixName(from.name) ?? null,
    level: whole(from.level, 1),
    streak: whole(from.streak, 0),
    last_workout: typeof day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(startOf(day))) ? day : null,
  };
}

// Weeks in a row, as counted when the card was sent: only while they still hold (trained this week or the last one)
// and from two on; otherwise 0.
export function liveStreak(card: Card, now = Date.now()): number {
  const lastWeek = weekStart(weekStart(now) - 1);
  const holds = !!card.last_workout && Date.parse(startOf(card.last_workout)) >= lastWeek;
  return holds && card.streak >= 2 ? card.streak : 0;
}

// «Hoy», «Ayer», «Hace 4 días» or «Aún sin entrenar».
export const lastTrained = (card: Card, now = Date.now()): string => lastTrainedLabel(card.last_workout ? startOf(card.last_workout) : undefined, now);
