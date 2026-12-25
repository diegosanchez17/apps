// The outfits saved for the Minimi: what it wears and carries, never its face, its hair or its body. Pure; profile.ts draws them.

import { DEFAULT_CHARACTER, fixCharacter, type Character, type Trait } from './character';

const WORN = ['top', 'topColor', 'bottom', 'bottomColor', 'shoes', 'shoesColor', 'head', 'headColor', 'glasses', 'earrings', 'item'] as const satisfies readonly Trait[];

export type Outfit = Record<typeof WORN[number], string>;

// As many as fit in a row.
export const MAX_OUTFITS = 4;

export const outfitOf = (character: Character): Outfit => Object.fromEntries(WORN.map((trait) => [trait, character[trait]])) as Outfit;
export const wear = (character: Character, outfit: Outfit): Character => ({ ...character, ...outfit });

export const sameOutfit = (a: Outfit, b: Outfit): boolean => WORN.every((trait) => a[trait] === b[trait]);

// Which of the saved ones it has on; -1 for none of them.
export const wornIndex = (outfits: readonly Outfit[], character: Character = DEFAULT_CHARACTER): number =>
  outfits.findIndex((outfit) => sameOutfit(outfit, outfitOf(character)));

// What a backup or the phone holds: options that do not exist fall back one by one, and none is there twice.
export function fixOutfits(raw: unknown): Outfit[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((one) => { const character = fixCharacter(one); return character ? [outfitOf(character)] : []; })
    .filter((outfit, i, all) => all.findIndex((other) => sameOutfit(other, outfit)) === i)
    .slice(0, MAX_OUTFITS);
}
