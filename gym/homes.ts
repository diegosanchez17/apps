// Where the Minimi lives: the room behind it in «Perfil» and in the sheet friends open. Pure; home-art.ts draws it.
// Four are free and the rest come from «Tienda» (shop.ts, same ids). Kept apart from the character: choosing a home is
// not making a Minimi.

import type { GymData } from './data';

export const HOMES = [
  { id: 'habitacion', name: 'Habitación' },
  { id: 'garaje', name: 'Garaje' },
  { id: 'patio', name: 'Patio andaluz' },
  { id: 'vestuario', name: 'Vestuario' },
  { id: 'cabana', name: 'Cabaña' },
  { id: 'playa', name: 'Casa en la playa' },
  { id: 'loft', name: 'Loft' },
  { id: 'dojo', name: 'Dojo' },
  { id: 'gamer', name: 'Cuarto gamer' },
  { id: 'castillo', name: 'Castillo' },
  { id: 'atico', name: 'Ático de noche' },
  { id: 'submarino', name: 'Submarino' },
  { id: 'nave', name: 'Nave espacial' },
] as const;

export type HomeId = typeof HOMES[number]['id'];

export const DEFAULT_HOME: HomeId = 'habitacion';
const FREE: readonly string[] = [DEFAULT_HOME, 'garaje', 'patio', 'vestuario'];

// Only known ids are ever kept, from a backup or from a friend's card.
export const fixHome = (raw: unknown): HomeId | undefined => HOMES.find(({ id }) => id === raw)?.id;

export const ownedHomes = (data: GymData): HomeId[] =>
  HOMES.filter(({ id }) => FREE.includes(id) || data.shop.owned.includes(id)).map(({ id }) => id);

// The one in use. A choice whose purchase is missing (an older backup) waits, unseen, until it is owned again.
export const homeOf = (data: GymData): HomeId => (data.home && ownedHomes(data).includes(data.home) ? data.home : DEFAULT_HOME);
