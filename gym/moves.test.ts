// Which exercises have a recorded figure: whatever is in gym/moves/, with no list to keep by hand.
import { describe, expect, it } from 'vitest';
import bankData from './bank-data.json';
import startBack from './moves/start-back.json';
import type { BankExercise } from './bank';
import { bankImages } from './bank';
import { allMoves, buildMoves, moveFor, previewOf } from './moves';

const files = {
  './moves/A.front.mp4': 'a1', './moves/A.front.webp': 'a2', './moves/A.back.mp4': 'a3', './moves/A.back.webp': 'a4',
  './moves/B.front.mp4': 'b1', './moves/B.front.webp': 'b2',
  './moves/C.front.mp4': 'c1',
};

describe('recorded exercises', () => {
  it('pairs each view with its still picture', () => {
    expect(buildMoves(files, ['A']).get('A')).toEqual({
      start: 'back', views: { front: { video: 'a1', poster: 'a2' }, back: { video: 'a3', poster: 'a4' } } });
  });

  it('opens on the front unless told otherwise', () => {
    expect(buildMoves(files, []).get('A')?.start).toBe('front');
  });

  it('opens on the view there is when the preferred one is missing', () => {
    expect(buildMoves(files, ['B']).get('B')).toEqual({ start: 'front', views: { front: { video: 'b1', poster: 'b2' } } });
    const back = { './moves/D.back.mp4': 'd1', './moves/D.back.webp': 'd2' };
    expect(buildMoves(back, []).get('D')?.start).toBe('back');
  });

  it('leaves out a video without its picture', () => {
    expect(buildMoves(files, []).has('C')).toBe(false);
  });

  it('reads ids with dashes and dots whole', () => {
    const odd = { './moves/Bench_-_Medium.v2.front.mp4': 'x', './moves/Bench_-_Medium.v2.front.webp': 'y' };
    expect([...buildMoves(odd, []).keys()]).toEqual(['Bench_-_Medium.v2']);
  });

  it('only has exercises of the bank', () => {
    const ids = new Set((bankData as BankExercise[]).map((e) => e.id));
    expect([...allMoves.keys(), ...(startBack as string[])].filter((id) => !ids.has(id))).toEqual([]);
    expect(moveFor('no-such-exercise')).toBeUndefined();
  });
});

// The small picture in lists, tiles and the exercise cards of «Entreno».
describe('preview picture', () => {
  const bank = bankData as BankExercise[];

  it('is the figure, from its starting side, when the exercise is recorded', () => {
    for (const [id, move] of allMoves) {
      expect(previewOf(bank.find((e) => e.id === id)!)).toBe(move.views[move.start]!.poster);
    }
  });

  it('is still the first photo when it is not', () => {
    // The whole bank is recorded, so this one is made up.
    const plain = { ...bank[0], id: 'Not_Recorded' };
    expect(previewOf(plain)).toBe(bankImages(plain)[0]);
  });
});
