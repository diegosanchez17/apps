// Every saved workout as a spreadsheet: a row per set. Written for a Spanish Excel (semicolons, decimal commas and the
// mark that says it is UTF-8), which Numbers and Google Sheets read just as well.

import type { GymData } from './data';
import { historyItems, isAssisted, parseNumber, sessionDay } from './progress';
import { isTimed } from './timed';

const COLUMNS = ['Fecha', 'Hora', 'Entreno', 'Duración (min)', 'Ejercicio', 'Serie', 'Lado', 'Peso (kg)', 'Ayuda (kg)', 'Repeticiones', 'Tiempo (s)', 'Nota'];

// What the person wrote. A spreadsheet takes a cell that begins like a formula for one, and would run it.
const text = (value: string): string => {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[";\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

const number = (value: string): string => {
  const parsed = value.trim() ? parseNumber(value) : NaN;
  return Number.isFinite(parsed) ? String(parsed).replace('.', ',') : '';
};

const two = (n: number): string => String(n).padStart(2, '0');

export function workoutsCsv(data: GymData): string {
  const sessions = [...data.sessions].sort((a, b) => Date.parse(a.date) - Date.parse(b.date));
  const rows = sessions.flatMap((session) => {
    const date = new Date(session.date);
    const start = [
      `${two(date.getDate())}/${two(date.getMonth() + 1)}/${date.getFullYear()}`, `${two(date.getHours())}:${two(date.getMinutes())}`,
      text(sessionDay(data, session).name), session.durationSeconds === undefined ? '' : String(Math.round(session.durationSeconds / 60)),
    ];
    return historyItems(data, session).flatMap(({ id, name, sets }) => {
      const helped = isAssisted(data.exercises[id]);
      const timed = isTimed(data.exercises[id]);
      return sets.flatMap((set, index) => {
        if (!set.weight && !set.reps) return [];
        const weight = number(set.weight);
        return [[
          ...start, text(name), String((set.side ? Math.floor(index / 2) : index) + 1), set.side ? (set.side === 'R' ? 'Derecho' : 'Izquierdo') : '',
          helped ? '' : weight, helped ? weight : '', timed ? '' : number(set.reps), timed ? number(set.reps) : '', text(session.notes?.[id] ?? ''),
        ].join(';')];
      });
    });
  });
  return `\uFEFF${[COLUMNS.join(';'), ...rows].join('\r\n')}\r\n`;
}
