// The pet that lives with the Minimi: seen in «Perfil», in the editor and by friends. Pure; pet-art.ts draws it.
// All of them come from «Tienda» (shop.ts, same ids), and nobody has to have one.

import type { GymData } from './data';

export const PETS = [
  { id: 'tortuga', name: 'Tortuga' },
  { id: 'conejo', name: 'Conejo' },
  { id: 'gato', name: 'Gato' },
  { id: 'perro', name: 'Perro' },
  { id: 'loro', name: 'Loro' },
  { id: 'dragon', name: 'Dragón' },
] as const;

export type PetId = typeof PETS[number]['id'];

// Only known ids are ever kept, from a backup or from a friend's card.
export const fixPet = (raw: unknown): PetId | undefined => PETS.find(({ id }) => id === raw)?.id;

export const petName = (id: PetId): string => PETS.find((pet) => pet.id === id)!.name;

export const ownedPets = (data: GymData): PetId[] => PETS.filter(({ id }) => data.shop.owned.includes(id)).map(({ id }) => id);

// The one at home. As with the homes, a choice whose purchase is missing waits, unseen, until it is owned again.
export const petOf = (data: GymData): PetId | undefined => (data.pet && ownedPets(data).includes(data.pet) ? data.pet : undefined);
