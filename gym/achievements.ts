// The medals of «Perfil»: all worked out from the saved workouts, so nothing about them is stored but what was seen.

import type { IconName } from '../shared/icons';
import type { GymData, Session } from './data';
import { GAME_IDS, type GameId } from './games/state';
import { findRecords, parseNumber, weeklyGoal, weekStart } from './progress';

export type MedalGroup = 'entrenos' | 'constancia' | 'fuerza' | 'tiempo' | 'curiosas' | 'minimi';

export const MEDAL_GROUPS: readonly { id: MedalGroup; label: string }[] = [
  { id: 'entrenos', label: 'Entrenos' },
  { id: 'constancia', label: 'Constancia' },
  { id: 'fuerza', label: 'Fuerza' },
  { id: 'tiempo', label: 'Tiempo' },
  { id: 'curiosas', label: 'Curiosas' },
  { id: 'minimi', label: 'Minimi y tienda' },
];

export interface Medal {
  id: string;
  group: MedalGroup;
  // Bronze, silver, gold.
  tier: 1 | 2 | 3;
  glyph: IconName;
  title: string;
  detail: string;
  unlocked: boolean;
  // When it was earned, when the data tells (the Minimi and the shop keep no dates).
  at?: string;
  // How far along: `have` of `need`, in `unit` when it is not a plain count.
  have: number;
  need: number;
  unit?: string;
}

const DAY_MS = 86_400_000;
const byDate = (data: GymData): Session[] => [...data.sessions].sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
const startHour = (session: Session): number => new Date(session.startedAt ?? session.date).getHours();

function sessionTonnes(session: Session): number {
  let kg = 0;
  for (const sets of Object.values(session.entries)) {
    for (const set of sets) {
      if (!set.done) continue;
      const weight = parseNumber(set.weight);
      const reps = parseNumber(set.reps);
      if (weight > 0 && reps > 0) kg += weight * reps;
    }
  }
  return kg / 1000;
}

// The date of the session at which a running total first reaches `need`.
function reachedAt(sessions: Session[], amount: (session: Session) => number, need: number): string | undefined {
  let total = 0;
  for (const session of sessions) {
    total += amount(session);
    if (total >= need - 1e-9) return session.date;
  }
  return undefined;
}

// Weeks in a row with at least one workout: the best run, and when each length was first reached.
function streaks(sessions: Session[]): { best: number; reached: Map<number, string> } {
  const reached = new Map<number, string>();
  let best = 0;
  let run = 0;
  let lastWeek: number | undefined;
  for (const session of sessions) {
    const week = weekStart(Date.parse(session.date));
    if (week === lastWeek) continue;
    // A week later by the calendar, not by 7×24 h, so summer time never breaks a run.
    run = lastWeek !== undefined && weekStart(lastWeek + 8 * DAY_MS) === week ? run + 1 : 1;
    lastWeek = week;
    if (!reached.has(run)) reached.set(run, session.date);
    best = Math.max(best, run);
  }
  return { best, reached };
}

export function lifetimeStats(data: GymData): { workouts: number; hours: number; bestStreak: number; tonnes: number } {
  const seconds = data.sessions.reduce((sum, session) => sum + (session.durationSeconds ?? 0), 0);
  return {
    workouts: data.sessions.length,
    hours: Math.floor(seconds / 3600),
    bestStreak: streaks(byDate(data)).best,
    tonnes: data.sessions.reduce((sum, session) => sum + sessionTonnes(session), 0),
  };
}

// Games added after the medal for playing them all.
const GAMES_SINCE: Partial<Record<GameId, string>> = { crowns: '2026-12-24', munch: '2026-12-24', fit: '2027-01-01' };

type Def = Omit<Medal, 'unlocked' | 'at' | 'have'> & { progress(): { have: number; at?: string } };

export function medalsFor(data: GymData): Medal[] {
  const sessions = byDate(data);
  const records = findRecords({ ...data, sessions });
  const run = streaks(sessions);
  const hours = (session: Session) => (session.durationSeconds ?? 0) / 3600;

  const count = (need: number) => () => ({ have: sessions.length, at: sessions[need - 1]?.date });
  const streak = (need: number) => () => ({ have: Math.min(run.best, need), at: run.reached.get(need) });
  const record = (need: number) => () => ({ have: records.length, at: records[need - 1]?.date });
  const tonnes = (need: number) => () => ({ have: sessions.reduce((sum, s) => sum + sessionTonnes(s), 0), at: reachedAt(sessions, sessionTonnes, need) });
  const time = (need: number) => () => ({ have: sessions.reduce((sum, s) => sum + hours(s), 0), at: reachedAt(sessions, hours, need) });
  const first = (match: (session: Session) => boolean) => () => {
    const found = sessions.find(match);
    return { have: found ? 1 : 0, at: found?.date };
  };
  const weekFull = () => {
    const goal = weeklyGoal(data);
    const perWeek = new Map<number, number>();
    for (const session of sessions) {
      const week = weekStart(Date.parse(session.date));
      const done = (perWeek.get(week) ?? 0) + 1;
      perWeek.set(week, done);
      if (done >= goal) return { have: 1, at: session.date };
    }
    return { have: 0 };
  };
  const games = () => {
    const played = new Set<GameId>();
    // Won with the games there were on the day, it stays won when new ones come.
    const missing = (date: string): boolean => GAME_IDS.some((id) => !played.has(id) && date >= (GAMES_SINCE[id] ?? ''));
    const days = (data.plays ?? []).map(({ day, games }) => ({ date: new Date(`${day}T12:00`).toISOString(), games }));
    for (const { date, games: passed } of [...sessions, ...days].sort((a, b) => (a.date < b.date ? -1 : 1))) {
      for (const game of passed ?? []) played.add(game);
      if (!missing(date)) return { have: GAME_IDS.length, at: date };
    }
    return { have: played.size };
  };
  const flag = (on: boolean) => () => ({ have: on ? 1 : 0 });

  const defs: Def[] = [
    { id: 'entrenos-1', group: 'entrenos', tier: 1, glyph: 'dumbbell', title: 'Primer entreno', detail: 'Guarda tu primer entreno.', need: 1, progress: count(1) },
    { id: 'entrenos-10', group: 'entrenos', tier: 1, glyph: 'dumbbell', title: '10 entrenos', detail: 'Guarda 10 entrenos.', need: 10, progress: count(10) },
    { id: 'entrenos-25', group: 'entrenos', tier: 2, glyph: 'kettlebell', title: '25 entrenos', detail: 'Guarda 25 entrenos.', need: 25, progress: count(25) },
    { id: 'entrenos-50', group: 'entrenos', tier: 2, glyph: 'kettlebell', title: '50 entrenos', detail: 'Guarda 50 entrenos.', need: 50, progress: count(50) },
    { id: 'entrenos-100', group: 'entrenos', tier: 3, glyph: 'medal', title: '100 entrenos', detail: 'Guarda 100 entrenos.', need: 100, progress: count(100) },
    { id: 'entrenos-250', group: 'entrenos', tier: 3, glyph: 'trophy', title: '250 entrenos', detail: 'Guarda 250 entrenos. Pocos llegan.', need: 250, progress: count(250) },
    { id: 'racha-2', group: 'constancia', tier: 1, glyph: 'calendar', title: '2 semanas seguidas', detail: 'Entrena al menos una vez 2 semanas seguidas.', need: 2, unit: 'sem', progress: streak(2) },
    { id: 'racha-4', group: 'constancia', tier: 2, glyph: 'calendar', title: '4 semanas seguidas', detail: 'Un mes sin fallar ni una semana.', need: 4, unit: 'sem', progress: streak(4) },
    { id: 'racha-8', group: 'constancia', tier: 2, glyph: 'sparkle', title: '8 semanas seguidas', detail: 'Dos meses sin fallar ni una semana.', need: 8, unit: 'sem', progress: streak(8) },
    { id: 'racha-12', group: 'constancia', tier: 3, glyph: 'sparkle', title: '12 semanas seguidas', detail: 'Tres meses sin fallar ni una semana.', need: 12, unit: 'sem', progress: streak(12) },
    { id: 'semana', group: 'constancia', tier: 2, glyph: 'target', title: 'Semana completa', detail: 'Haz en una misma semana tantos entrenos como días tiene tu rutina.', need: 1, progress: weekFull },
    { id: 'record-1', group: 'fuerza', tier: 1, glyph: 'arrowUp', title: 'Primer récord', detail: 'Supera tu mejor marca en un ejercicio.', need: 1, progress: record(1) },
    { id: 'record-10', group: 'fuerza', tier: 2, glyph: 'arrowUp', title: '10 récords', detail: 'Bate 10 marcas personales.', need: 10, progress: record(10) },
    { id: 'record-25', group: 'fuerza', tier: 3, glyph: 'trophy', title: '25 récords', detail: 'Bate 25 marcas personales.', need: 25, progress: record(25) },
    { id: 'toneladas-1', group: 'fuerza', tier: 1, glyph: 'plate', title: '1 tonelada', detail: 'Suma 1.000 kg levantados (peso × repeticiones).', need: 1, unit: 't', progress: tonnes(1) },
    { id: 'toneladas-10', group: 'fuerza', tier: 2, glyph: 'plate', title: '10 toneladas', detail: 'Suma 10.000 kg levantados, como un camión cargado.', need: 10, unit: 't', progress: tonnes(10) },
    { id: 'toneladas-50', group: 'fuerza', tier: 3, glyph: 'plate', title: '50 toneladas', detail: 'Suma 50.000 kg levantados: unos 8 elefantes.', need: 50, unit: 't', progress: tonnes(50) },
    { id: 'horas-10', group: 'tiempo', tier: 1, glyph: 'timer', title: '10 horas', detail: 'Pasa 10 horas entrenando.', need: 10, unit: 'h', progress: time(10) },
    { id: 'horas-50', group: 'tiempo', tier: 2, glyph: 'timer', title: '50 horas', detail: 'Pasa 50 horas entrenando.', need: 50, unit: 'h', progress: time(50) },
    { id: 'horas-100', group: 'tiempo', tier: 3, glyph: 'clock', title: '100 horas', detail: 'Pasa 100 horas entrenando.', need: 100, unit: 'h', progress: time(100) },
    { id: 'madrugador', group: 'curiosas', tier: 2, glyph: 'sunrise', title: 'Madrugador', detail: 'Empieza un entreno antes de las 8 de la mañana.', need: 1, progress: first((s) => startHour(s) < 8) },
    { id: 'buho', group: 'curiosas', tier: 2, glyph: 'moon', title: 'Búho', detail: 'Empieza un entreno a partir de las 10 de la noche.', need: 1, progress: first((s) => startHour(s) >= 22) },
    { id: 'juegos', group: 'curiosas', tier: 3, glyph: 'ball', title: 'Todos los juegos', detail: 'Supera cada uno de los juegos.', need: GAME_IDS.length, progress: games },
    { id: 'minimi', group: 'minimi', tier: 1, glyph: 'heart', title: 'Tu Minimi', detail: 'Crea tu propio Minimi.', need: 1, progress: flag(!!data.character) },
    { id: 'nombre', group: 'minimi', tier: 1, glyph: 'idcard', title: 'Con nombre', detail: 'Ponle nombre a tu Minimi.', need: 1, progress: flag(!!data.characterName) },
    { id: 'compra', group: 'minimi', tier: 2, glyph: 'coin', title: 'Primera compra', detail: 'Compra algo en la Tienda.', need: 1, progress: flag(data.shop.owned.length > 0) },
  ];

  return defs.map(({ progress, ...def }) => {
    const { have, at } = progress();
    const unlocked = have >= def.need - 1e-9;
    return { ...def, have, unlocked, ...(unlocked && at && { at }) };
  });
}
