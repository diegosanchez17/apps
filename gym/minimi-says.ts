// What the Minimí says in the side menu: one short line about how things are going, never about who the person is.

import { DEFAULT_CHARACTER } from './character';
import { activeRoutine, draftKey, type GymData, type RoutineDay } from './data';
import { findRecords, thisWeek, weekStreak, weeklyGoal } from './progress';

const DAY_MS = 86_400_000;
const midnight = (time: number): number => new Date(time).setHours(0, 0, 0, 0);
// A long name would not fit in the bubble.
const NAME_FITS = 22;

// The sets of the workout on screen; nothing until the first one is done.
function unfinished(data: GymData, day: RoutineDay): string | undefined {
  const entries = data.drafts[draftKey(activeRoutine(data).id, day.id)]?.entries;
  const sets = day.exercises.flatMap((exercise) => entries?.[exercise.exerciseId] ?? []);
  const left = sets.filter((set) => !set.done).length;
  if (left === sets.length) return undefined;
  if (!left) return '¡Todo hecho! Solo queda guardarlo';
  return left === 1 ? '¡Venga, que solo queda una serie!' : `¡Venga, que quedan ${left} series!`;
}

// Everything that could be said right now. What matters most leaves no room for the rest.
export function thingsToSay(data: GymData, day: RoutineDay | undefined, now: number): string[] {
  const working = day && unfinished(data, day);
  if (working) return [working];
  if (!data.sessions.length) return ['¡Hola! ¿Empezamos con el primero?', '¿Estrenamos la rutina?'];

  const last = Math.max(...data.sessions.map((session) => Date.parse(session.date)));
  const days = Math.round((midnight(now) - midnight(last)) / DAY_MS);
  const records = findRecords(data).filter((record) => midnight(Date.parse(record.date)) === midnight(last));
  const record = records.find(({ exercise }) => exercise.name.length <= NAME_FITS);
  const { count } = thisWeek(data, now);
  const left = weeklyGoal(data) - count;
  const streak = weekStreak(data.sessions, now);

  if (days <= 0) {
    return [
      ...(record ? [`¡Récord en ${record.exercise.name}!`] : records.length ? ['¡Hoy ha caído un récord!'] : []),
      ...(left <= 0 ? ['¡Semana completa! Qué nivel'] : []),
      '¡Hecho! Ahora, a descansar', 'Hoy ya has cumplido. ¡Bien!',
    ];
  }
  if (days >= 14) return ['¡Cuánto tiempo! ¿Volvemos poco a poco?', 'Te guardaba el sitio. ¿Vamos?'];
  if (days >= 5) return ['Te echo de menos… ¿vamos hoy?', `${days} días de descanso. ¿Le damos?`];
  if (left <= 0) return ['¡Semana completa! Qué nivel', 'Has cumplido la semana. ¡Disfruta!'];
  return [
    ...(left === 1 ? ['¡Solo te falta un entreno esta semana!'] : []),
    ...(streak >= 2 ? [`¡${streak} semanas seguidas! No pares ahora`] : []),
    ...(record && days <= 2 ? [`Aún pienso en tu récord en ${record.exercise.name}`] : []),
    '¿Qué toca hoy?', ...((data.character ?? DEFAULT_CHARACTER).item === 'batido' ? ['Yo ya tengo el batido listo'] : []), 'Una serie más que ayer, ¿no?',
  ];
}

// A different one each time the menu opens, while there is more than one.
export function minimiSays(data: GymData, day: RoutineDay | undefined, now: number, turn: number): string {
  const things = thingsToSay(data, day, now);
  return things[turn % things.length];
}
