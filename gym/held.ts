// What the Minimi holds. The first ones, and nothing at all, are free; the rest come from «Tienda» (shop.ts, same ids).
// Pure; character-items.ts draws them.

import { OPTIONS, type Character } from './character';
import type { GymData } from './data';
import { owns, shopItem } from './shop';

const isFree = (id: string): boolean => shopItem(id)?.kind !== 'item';

export const ownedItems = (data: GymData): string[] => OPTIONS.item.map(({ id }) => id).filter((id) => isFree(id) || owns(data, id));

// The Minimi as it is seen. As with the homes, an object whose purchase is missing (an older backup) waits, and until it
// is owned again the hands are empty.
export const minimiOf = (data: GymData): Character | undefined =>
  data.character && !isFree(data.character.item) && !owns(data, data.character.item) ? { ...data.character, item: 'nada' } : data.character;
