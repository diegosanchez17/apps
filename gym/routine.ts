// Routine 03 (December 2026), option B (4 days) from Rutina_3_Empuje_Tiron_Pierna.pdf,
// with two swaps on push day: incline dumbbell press → pec deck, skull crushers → triceps on the dip machine.
// Days are listed in the recommended training order; the app suggests them in that sequence.
// Now only the migration seed: the live routines and catalog live in gym/data.ts (GymData).

import type { ExerciseDef, Routine, RoutineExercise } from './data';

export interface Exercise {
  id: string;
  name: string;
  sets: number;
  reps: string;
  restSeconds: number;
  notes?: string;
}

export interface Day {
  id: string;
  name: string;
  shortName: string;
  focus: string;
  color: string;
  exercises: Exercise[];
}

const HEAVY_REST = 150;  // 2-3 min on the main lift (first exercise of each day)
const REST = 75;         // 1-1:30 min on the rest

const ex = (id: string, name: string, sets: number, reps: string, notes: string, heavy = false): Exercise =>
  ({ id, name, sets, reps, notes, restSeconds: heavy ? HEAVY_REST : REST });

const DAYS: Day[] = [
  {
    id: 'quads', name: 'Cuádriceps y femoral', shortName: 'Cuádriceps', focus: 'Pierna',
    color: '#10b981',
    exercises: [
      ex('hack-squat', 'Sentadilla hack profunda', 4, '6-8', 'Básico pesado del día', true),
      ex('smith-bulgarian', 'Búlgaras en Smith', 3, '8-10', 'Por pierna'),
      ex('lying-leg-curl', 'Curl femoral tumbado', 3, '10-12', 'Femoral'),
      ex('single-leg-extension', 'Extensión de cuádriceps unilateral', 3, '12-15', 'Por pierna'),
      ex('adductor', 'Aductores', 3, '12-15', 'Interior del muslo'),
    ],
  },
  {
    id: 'push', name: 'Empuje', shortName: 'Empuje', focus: 'Pecho · hombro · tríceps',
    color: '#84cc16',
    exercises: [
      ex('bench', 'Press banca plano con barra', 4, '6-8', 'Básico pesado del día', true),
      ex('pec-deck', 'Pec deck', 3, '8-10', 'Pecho'),
      ex('ohp', 'Press militar', 3, '8-10', 'Hombro anterior'),
      ex('cable-lateral', 'Elevación lateral en polea', 3, '12-15', 'Hombro lateral · controla la bajada'),
      ex('dip-machine-triceps', 'Tríceps en máquina de dominada', 3, '8-10', 'Tríceps'),
    ],
  },
  {
    id: 'glutes', name: 'Glúteo', shortName: 'Glúteo', focus: 'Glúteo · cadena posterior',
    color: '#ef4444',
    exercises: [
      ex('hip-thrust', 'Hip thrust', 4, '6-8', 'Básico pesado del día', true),
      ex('rdl', 'Peso muerto rumano', 3, '8-10', 'Femoral y glúteo'),
      ex('glute-hyperextension', 'Hiperextensión de glúteo', 3, '10-12', 'Espalda redondeada, aprieta glúteo'),
      ex('glute-kickback', 'Patada de glúteo en máquina', 3, '12-15', 'Por pierna'),
      ex('abductor', 'Abductores', 3, '12-15', 'Glúteo medio'),
    ],
  },
  {
    id: 'pull', name: 'Tirón', shortName: 'Tirón', focus: 'Espalda · hombro post. · bíceps',
    color: '#eab308',
    exercises: [
      ex('assisted-pullup', 'Dominada asistida · agarre neutro', 4, '6-8', 'Básico pesado del día · palmas enfrentadas', true),
      ex('t-row', 'Remo en T', 3, '8-10', 'Grosor de espalda · espalda neutra'),
      ex('lat-pulldown', 'Jalón en polea · agarre prono ancho', 3, '10-12', 'Anchura de espalda'),
      ex('reverse-pec-deck', 'Pec deck inverso', 3, '12-15', 'Hombro posterior'),
      ex('bayesian-curl', 'Curl bayesian en polea', 3, '10-12', 'Bíceps en estiramiento'),
    ],
  },
];

export const ROUTINE: Day[] = DAYS;

export const SEED_EXERCISES: ExerciseDef[] = DAYS.flatMap((day) => day.exercises.map(({ id, name }) => ({ id, name })));

export const SEED_ROUTINE: Routine = {
  id: 'rutina-03',
  name: 'Rutina 03',
  createdAt: '2026-12-01T00:00:00.000Z',
  days: DAYS.map(({ exercises, ...day }) => ({
    ...day,
    exercises: exercises.map(({ id, sets, reps, restSeconds, notes }): RoutineExercise => ({ exerciseId: id, sets, reps, restSeconds, notes })),
  })),
};
