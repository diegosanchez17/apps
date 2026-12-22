// Recorded exercises: a looping video of the figure for each view, and the still picture shown before it plays.
// The files in gym/moves/ are the list: `<bank id>.<front|back>.<mp4|webp>`. They come from scripts/gym-figure, and only
// once approved. An exercise without them keeps its two photos.

import { bankImages, type BankExercise } from './bank';
import startBack from './moves/start-back.json';

export type Side = 'front' | 'back';
export interface MoveView { video: string; poster: string }
export interface Move { start: Side; views: Partial<Record<Side, MoveView>> }

const FILE = /([^/]+)\.(front|back)\.(mp4|webp)$/;

// `files`: path → URL. `startBack`: exercises whose main muscle is seen best from behind.
export function buildMoves(files: Record<string, string>, startBack: string[]): Map<string, Move> {
  const found = new Map<string, Partial<Record<Side, Partial<MoveView>>>>();
  for (const [path, url] of Object.entries(files)) {
    const [, id, side, type] = path.match(FILE) ?? [];
    if (!id) continue;
    const views = found.get(id) ?? {};
    found.set(id, views);
    views[side as Side] = { ...views[side as Side], [type === 'mp4' ? 'video' : 'poster']: url };
  }
  const moves = new Map<string, Move>();
  for (const [id, parts] of found) {
    const views: Move['views'] = {};
    for (const side of ['front', 'back'] as const) {
      const { video, poster } = parts[side] ?? {};
      if (video && poster) views[side] = { video, poster };
    }
    const wanted: Side = startBack.includes(id) ? 'back' : 'front';
    const start = views[wanted] ? wanted : wanted === 'back' ? 'front' : 'back';
    if (views[start]) moves.set(id, { start, views });
  }
  return moves;
}

export const allMoves = buildMoves(
  import.meta.glob<string>('./moves/*.{mp4,webp}', { eager: true, query: '?url', import: 'default' }), startBack as string[]);

export const moveFor = (bankId: string): Move | undefined => allMoves.get(bankId);

// The small picture of an exercise in lists and cards: its figure when it has one, else its first photo.
export function previewOf(exercise: BankExercise): string {
  const move = moveFor(exercise.id);
  return move?.views[move.start]?.poster ?? bankImages(exercise)[0];
}
