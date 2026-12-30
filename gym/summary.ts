// What a workout and a month add up to: the figures of the sheet at the end, of the picture to share and of «Tu mes».
// Only ever the person's own, the month beside their month before.

import { bankForDef, type BankIndex } from './bank';
import type { GymData, Session } from './data';
import { volumeBetween } from './muscles';
import { findRecords, historyItems, sessionDay, sessionVolume, type RecordEvent } from './progress';

export interface WorkoutSummary {
  name: string;
  color: string;
  date: string;
  sets: number;
  seconds?: number;
  kilos: number;
  records: RecordEvent[];
  // The bank's muscles it worked, the main ones over the rest.
  muscles: Map<string, 'main' | 'secondary'>;
}

export function workoutSummary(data: GymData, session: Session, bank?: BankIndex): WorkoutSummary {
  const items = historyItems(data, session).map(({ id, sets }) => ({ id, count: sets.filter((set) => set.done || set.reps).length })).filter(({ count }) => count > 0);
  const muscles: WorkoutSummary['muscles'] = new Map();
  for (const { id } of items) {
    const def = data.exercises[id];
    const exercise = bank && def ? bankForDef(def, bank) : undefined;
    for (const muscle of exercise?.primary ?? []) muscles.set(muscle, 'main');
    for (const muscle of exercise?.secondary ?? []) if (!muscles.has(muscle)) muscles.set(muscle, 'secondary');
  }
  return {
    ...sessionDay(data, session), date: session.date, sets: items.reduce((sum, { count }) => sum + count, 0),
    ...(session.durationSeconds !== undefined && { seconds: session.durationSeconds }),
    kilos: sessionVolume(data, session), records: findRecords(data).filter((record) => record.sessionId === session.id), muscles,
  };
}

export interface Totals { workouts: number; seconds: number; kilos: number; records: number }

export interface MonthSummary extends Totals {
  // «diciembre», and with its year when it is not this one's.
  name: string;
  label: string;
  isNow: boolean;
  // The month before; one still under way is measured against the same days of it. None when nothing was done in it.
  before?: Totals & { name: string };
  // Sets of each muscle, as an average week of the month has them.
  muscles: { name: string; sets: number }[];
  // The best one of each exercise that broke its record, the latest first.
  best: RecordEvent[];
}

const DAY_MS = 86_400_000;
const MONTH = new Intl.DateTimeFormat('es-ES', { month: 'long' });

// `back`: 0 is this month, -1 the one before.
export function monthSummary(data: GymData, back: number, now: number, bank?: BankIndex): MonthSummary {
  const today = new Date(now);
  const first = (offset: number): Date => new Date(today.getFullYear(), today.getMonth() + offset, 1);
  const start = first(back);
  const end = first(back + 1);
  const earlier = first(back - 1);
  const isNow = back === 0;
  const all = findRecords(data);
  const within = (date: string, from: Date, to: Date): boolean => { const time = Date.parse(date); return time >= from.getTime() && time < to.getTime(); };
  const totals = (from: Date, to: Date): Totals => {
    const sessions = data.sessions.filter(({ date }) => within(date, from, to));
    return {
      workouts: sessions.length, seconds: sessions.reduce((sum, { durationSeconds = 0 }) => sum + durationSeconds, 0),
      kilos: sessions.reduce((sum, session) => sum + sessionVolume(data, session), 0), records: all.filter(({ date }) => within(date, from, to)).length,
    };
  };
  // Up to the end of the same day, or of the month before when it is shorter.
  const sameDay = new Date(earlier.getFullYear(), earlier.getMonth(), today.getDate() + 1);
  const before = totals(earlier, isNow && sameDay < start ? sameDay : start);
  const days = isNow ? today.getDate() : Math.round((end.getTime() - start.getTime()) / DAY_MS);
  const weeks = Math.max(1, days / 7);
  const best = new Map<string, RecordEvent>();
  for (const record of all) if (within(record.date, start, end)) { best.delete(record.exercise.id); best.set(record.exercise.id, record); }
  const name = MONTH.format(start);
  return {
    ...totals(start, end), name, label: start.getFullYear() === today.getFullYear() ? name : `${name} de ${start.getFullYear()}`, isNow,
    ...(before.workouts > 0 && { before: { ...before, name: MONTH.format(earlier) } }),
    muscles: bank ? volumeBetween(data, bank, start.getTime() - 1, end.getTime() - 1).muscles.map((muscle) => ({ ...muscle, sets: Math.round((muscle.sets / weeks) * 10) / 10 })) : [],
    best: [...best.values()].reverse(),
  };
}
