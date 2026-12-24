// The screens of the app: what each one is called and which one it was opened from. The sections are the four tabs of
// the bar (nav.ts); «Progreso» holds three tabs of its own, the summary (`stats`), each workout day (`days`) and the
// list of workouts (`history`). Everything else hangs from a section, and its arrow goes back to it.

import { PLAZA_NAME } from './plaza-view';

export type View = 'workout' | 'history' | 'stats' | 'days' | 'routines' | 'shop' | 'profile' | 'settings' | 'medals' | 'friends' | 'plaza';

const PARENTS: Partial<Record<View, View>> = {
  routines: 'workout',
  shop: 'profile', settings: 'profile', medals: 'profile',
  plaza: 'friends',
};

const TITLES: Record<View, string> = {
  workout: 'Entreno', routines: 'Rutinas',
  stats: 'Progreso', days: 'Progreso', history: 'Progreso',
  profile: 'Minimi', shop: 'Tienda', settings: 'Ajustes', medals: 'Logros',
  friends: 'Amigos', plaza: PLAZA_NAME,
};

export const parentOf = (view: View): View | undefined => PARENTS[view];

// The first screen of its tab.
export const rootOf = (view: View): View => PARENTS[view] ?? (view === 'days' || view === 'history' ? 'stats' : view);

export const titleOf = (view: View): string => TITLES[view];
