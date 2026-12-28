// What they do together in the plaza, step by step. It knows nothing of the page: plaza-stage.ts lends it whoever takes
// part, and plaza-acts.css has the movements.

import './plaza-acts.css';
import type { SceneKind } from './plaza-meet';

export interface Actor {
  x: number; // Where it stands, to know who is on the left.
  hasPet: boolean;
  // To its place in the scene. It resolves too when the scene is called off.
  arrive(): Promise<void>;
  // `side`: which of its arms, as it is seen, for the movements that use one.
  act(name: string, options?: { face?: string; side?: 'l' | 'r' }): void;
  // A little drawing in a bubble over its head; nothing takes it away.
  say(what?: Topic): void;
  // Whoever was sad is not for a while.
  cheerUp(): void;
}
export interface Stage {
  signal: AbortSignal;
  // Resolves to whether the scene goes on.
  wait(ms: number): Promise<boolean>;
  // Something for a moment between them all.
  show(what: 'clap' | 'flash' | 'heart'): void;
  playPets(): void;
}

const TOPICS = ['kettle', 'shake', 'pizza', 'music', 'laugh', 'heart', 'bolt', 'sun'] as const;
export type Topic = (typeof TOPICS)[number];

const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

export async function playScene(kind: SceneKind, actors: readonly Actor[], set: Stage): Promise<void> {
  if (kind !== 'comfort' && kind !== 'dance') {
    await Promise.all(actors.map((one) => one.arrive()));
    if (set.signal.aborted) return;
  }
  if (actors.filter((one) => one.hasPet).length > 1 && kind !== 'dance') set.playPets();
  // With the arm next to the other one, or with the one on the outside.
  const [left] = [...actors].sort((a, b) => a.x - b.x);
  const inner = (one: Actor): 'l' | 'r' => (one === left ? 'r' : 'l');
  const outer = (one: Actor): 'l' | 'r' => (one === left ? 'l' : 'r');
  const all = (name: string, face?: string): void => { for (const one of actors) one.act(name, { face }); };

  switch (kind) {
    case 'five': {
      for (const one of actors) one.act('wave', { face: 'sonrisa', side: outer(one) });
      if (!await set.wait(1520)) return;
      for (const one of actors) one.act('five', { face: 'carcajada', side: inner(one) });
      if (!await set.wait(FIVE_MS)) return;
      set.show('clap');
      if (!await set.wait(900)) return;
      all('laugh');
      await set.wait(1300);
      return;
    }
    case 'chat': {
      let topic: Topic | undefined;
      const first = Math.random() < 0.5 ? 0 : 1;
      for (let turn = 0; turn < 4; turn++) {
        const speaker = actors[(first + turn) % 2];
        const listener = actors[(first + turn + 1) % 2];
        topic = pick(TOPICS.filter((one) => one !== topic));
        listener.say();
        listener.act('listen', { face: 'sonrisa', side: inner(listener) });
        speaker.act('talk', { face: 'sonrisa', side: outer(speaker) });
        speaker.say(topic);
        if (!await set.wait(1800)) return;
      }
      for (const one of actors) one.say();
      all('laugh', 'carcajada');
      await set.wait(1500);
      return;
    }
    case 'photo': {
      const faces = ['guino', 'lengua', 'carcajada', 'beso'];
      for (let shot = 0; shot < 2; shot++) {
        for (const one of actors) one.act(shot ? 'cheese' : 'pose', { face: pick(faces), side: outer(one) });
        if (!await set.wait(1300)) return;
        set.show('flash');
        if (!await set.wait(900)) return;
      }
      return;
    }
    case 'comfort': {
      const [sad, friend] = actors;
      await Promise.all(actors.map((one) => one.arrive()));
      if (set.signal.aborted) return;
      friend.act('hug', { face: 'sonrisa', side: inner(friend) });
      if (!await set.wait(1600)) return;
      sad.cheerUp();
      sad.act('hugged', { face: 'sonrisa', side: inner(sad) });
      set.show('heart');
      if (!await set.wait(2600)) return;
      all('laugh', 'carcajada');
      await set.wait(1300);
      return;
    }
    case 'dance': {
      // One starts, and each of the others joins in on arriving.
      await Promise.all(actors.map(async (one) => { await one.arrive(); if (!set.signal.aborted) one.act('dance', { face: 'carcajada' }); }));
      if (!await set.wait(7000)) return;
      all('cheer');
      await set.wait(1120);
      return;
    }
    case 'squats': {
      all('dip', 'seria');
      if (!await set.wait(6800)) return;
      all('cheer', 'carcajada');
      await set.wait(1680);
    }
  }
}

// From setting off to the hands meeting (plaza-acts.css: pa-five).
const FIVE_MS = 420;

// ---------- Drawings ----------

const DRAWINGS: Record<Topic, string> = {
  kettle: '<path d="M18 17q-2-8 6-8t6 8" fill="none" stroke="#39455c" stroke-width="3.4" stroke-linecap="round"/><path d="M14 25a10 9.5 0 0 1 20 0q0 5-4 7H18q-4-2-4-7Z" fill="#39455c"/><path d="M17.5 24q.5-4 4-5.5" fill="none" stroke="#8794ad" stroke-width="2" stroke-linecap="round"/>',
  shake: '<path d="M26 14l3-7 4-1" fill="none" stroke="#e4568c" stroke-width="2.2" stroke-linecap="round"/><path d="M16 15h16l-2 17q-.3 2-2 2h-8q-1.7 0-2-2Z" fill="#7fd6d0"/><path d="M16.7 21h14.600l-.8 7H17.500Z" fill="#fff" opacity=".75"/><rect x="14.5" y="12.5" width="19" height="4" rx="2" fill="#2f8f8b"/>',
  pizza: '<path d="M11 14q13-7 26 0L24 35Z" fill="#ffcf5c"/><path d="M11 14q13-7 26 0l-1.5 3q-11.5-6-23 0Z" fill="#c9803f"/><circle cx="20" cy="20" r="2.7" fill="#d9473f"/><circle cx="28" cy="20.5" r="2.7" fill="#d9473f"/><circle cx="24" cy="27" r="2.4" fill="#d9473f"/>',
  music: '<path d="M19 30V13l13-3v17" fill="none" stroke="#6a4fc0" stroke-width="3" stroke-linejoin="round"/><ellipse cx="16" cy="30" rx="4.2" ry="3.3" fill="#6a4fc0"/><ellipse cx="29" cy="27" rx="4.2" ry="3.3" fill="#6a4fc0"/>',
  laugh: '<circle cx="24" cy="21" r="12.5" fill="#ffd25c"/><path d="M16.5 19q2.2-3.5 4.5 0M27 19q2.2-3.5 4.5 0" fill="none" stroke="#5b3a16" stroke-width="2" stroke-linecap="round"/><path d="M17 23h14q-1 7-7 7t-7-7Z" fill="#7a2f22"/><path d="M20 28q4-2.5 8 0-1.7 2-4 2t-4-2Z" fill="#ff8a8a"/>',
  heart: '<path d="M24 33C14 26 11 21.5 12.5 16.500S21 11 24 16.500C27 11 34 11.5 35.5 16.500S34 26 24 33Z" fill="#ef4f67"/><path d="M16 18q.5-3 3.5-3" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="2" stroke-linecap="round"/>',
  bolt: '<path d="M27 7 15 23h7l-2 12 13-17h-8Z" fill="#ffb52e"/><path d="M27 7 15 23h4l8-16Z" fill="#ffd25c"/>',
  sun: '<circle cx="24" cy="21" r="7" fill="#ffc63d"/><path d="M24 7.500v3.500M24 31v3.500M10.5 21H14M34 21h3.500M14.5 11.500l2.5 2.500M31 28l2.5 2.500M33.5 11.5 31 14M17 28l-2.5 2.5" stroke="#ffb01f" stroke-width="2.6" stroke-linecap="round"/>',
};
export const topicSvg = (what: Topic): string => `<svg viewBox="0 0 48 52" aria-hidden="true"><path d="M10 2h28q8 0 8 8v22q0 8-8 8H28l-4 9-4-9H10q-8 0-8-8V10q0-8 8-8Z" fill="#fff"/>${DRAWINGS[what]}</svg>`;

export const SHOWN = {
  clap: '<svg viewBox="-40 -40 80 80" aria-hidden="true"><path d="M0-14V-34M12-8 28-24M-12-8-28-24M15 4 33 9M-15 4-33 9" stroke="#fff" stroke-width="9" stroke-linecap="round"/><path d="M0-14V-34M12-8 28-24M-12-8-28-24M15 4 33 9M-15 4-33 9" stroke="#ffb52e" stroke-width="4.6" stroke-linecap="round"/></svg>',
  flash: '<svg viewBox="-60 -60 120 120" aria-hidden="true"><path d="M0-58 9-9 58 0 9 9 0 58-9 9-58 0-9-9Z" fill="#fff"/><circle r="26" fill="#fff" opacity=".7"/></svg>',
  heart: '<svg viewBox="-40 -40 80 80" aria-hidden="true"><path d="M0 20C-19 7-25-2-22-12S-6-22 0-11C6-22 19-22 22-12S19 7 0 20Z" fill="#ef4f67" stroke="#fff" stroke-width="4" stroke-linejoin="round"/></svg>',
} as const;
