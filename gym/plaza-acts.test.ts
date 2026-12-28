import { describe, expect, it } from 'vitest';
import { playScene, type Actor } from './plaza-acts';
import type { SceneKind } from './plaza-meet';

// Actors that only write down what they are asked to do. `stopAt`: the scene is called off at that wait.
async function play(kind: SceneKind, count: number, stopAt = Infinity) {
  const log: string[] = [];
  const off = new AbortController();
  let waits = 0;
  let ms = 0;
  const actors: Actor[] = Array.from({ length: count }, (_, i) => ({
    x: i * 70, hasPet: true,
    arrive: async () => { log.push(`${i} arrives`); },
    act: (name) => { log.push(`${i} ${name}`); },
    say: (what) => { log.push(`${i} says ${what ?? 'nothing'}`); },
    cheerUp: () => { log.push(`${i} cheers up`); },
  }));
  await playScene(kind, actors, {
    signal: off.signal,
    wait: async (time) => { ms += time; if (++waits >= stopAt) off.abort(); return !off.signal.aborted; },
    show: (what) => { log.push(`shows ${what}`); },
    playPets: () => { log.push('pets play'); },
  });
  return { log, ms };
}

describe('the scenes of the plaza', () => {
  it('wait for everybody before starting, and are over in a while', async () => {
    for (const [kind, count] of [['five', 2], ['chat', 2], ['photo', 2], ['squats', 3]] as const) {
      const { log, ms } = await play(kind, count);
      expect(log.slice(0, count).every((line) => line.endsWith('arrives'))).toBe(true);
      expect(ms).toBeGreaterThan(2000);
      expect(ms).toBeLessThan(12_000);
    }
  });

  it('cheer up only the sad one, once there is somebody beside', async () => {
    const { log } = await play('comfort', 2);
    expect(log.indexOf('0 cheers up')).toBeGreaterThan(log.indexOf('1 hug'));
    expect(log).not.toContain('1 cheers up');
    expect((await play('comfort', 2, 1)).log).not.toContain('0 cheers up');
  });

  it('have them talk in turns', async () => {
    const talk = (await play('chat', 2)).log.filter((line) => /says (?!nothing)/.test(line)).map((line) => line[0]);
    expect(talk.length).toBeGreaterThanOrEqual(4);
    talk.forEach((who, i) => { if (i) expect(who).not.toBe(talk[i - 1]); });
  });

  it('do nothing else once they are called off', async () => {
    const whole = (await play('five', 2)).log.length;
    expect((await play('five', 2, 1)).log.length).toBeLessThan(whole);
    expect((await play('dance', 4, 1)).log).not.toContain('0 cheer');
  });
});
