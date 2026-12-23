// How a Minimi is at home, on the cards of the friends and in «Perfil»: asleep in bed at night, moping about after five
// days without training and, otherwise, as each card draws it.

import { escapeHtml } from '../shared/html';
import { bedSvg, walkerSvg } from './character-art';
import { homeBed } from './home-art';
import type { HomeId } from './homes';
import { petInBed, petSvg } from './pet-art';
import { FACE, isBedtime, moodOf, type Person } from './plaza';

export type HomeState = 'asleep' | 'sad' | 'up';

export const homeState = (person: Person, now: number): HomeState => (isBedtime(now) ? 'asleep' : moodOf(person, now) === 'sad' ? 'sad' : 'up');

const petFor = (person: Person) => person.card?.character?.pet;

// Undefined when it is up and about: nothing special to draw.
export function homeFigure(person: Person, now: number, home: HomeId, bedClass = ''): string | undefined {
  switch (homeState(person, now)) {
    case 'asleep': {
      const pet = petFor(person);
      return bedSvg(person.character, homeBed(home), bedClass, pet && petInBed(pet));
    }
    case 'sad': return `<span class="hm-pace">${walkerSvg({ ...person.character, mood: FACE.sad }, { sad: true })}</span>`;
    default: return undefined;
  }
}

// Its pet, sitting beside it (home.css). At night there is nothing to add: it sleeps on the bed.
export function homePet(person: Person, now: number): string {
  const pet = petFor(person);
  return pet && !isBedtime(now) ? petSvg(pet, 'hm-pet') : '';
}

// What it says, in a bubble beside its head; asleep, it dreams it.
export const saysClass = (now: number): string => `hm-says${isBedtime(now) ? ' is-dream' : ''}`;
export function homeSays(person: Person, now: number): string {
  const status = person.card?.character?.status;
  return status ? `<span class="${saysClass(now)}">${escapeHtml(status)}</span>` : '';
}
