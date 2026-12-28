// What the stretching screen shows at each moment. Pure; stretch-screen.ts puts it on the page.
import { escapeHtml } from '../shared/html';
import { holdOf, lengthOf, type Run, type Turn } from './stretch-run';
import type { Stretch } from './stretches';

const SIDE_NAMES = { left: 'Izquierda', right: 'Derecha' } as const;

export const clockText = (ms: number): string => {
  const seconds = Math.ceil(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};

export const minutesLabel = (list: readonly Stretch[]): string => `${Math.max(1, Math.round(lengthOf(list) / 60))} min`;

// The side to stretch, and what to do now: get into place, hold or keep moving.
export const sideText = ({ side }: Turn): string => (side ? SIDE_NAMES[side] : 'Los dos lados');
export const phaseText = (run: Run): string => (run.paused ? 'En pausa' : run.phase === 'ready' ? 'Colócate' : run.turns[run.at].stretch.moving ? 'Muévete' : 'Aguanta');

// Read out by screen readers when the posture or the side changes.
export const spokenTurn = ({ stretch, side }: Turn): string => `${stretch.name}${side ? `, lado ${side === 'left' ? 'izquierdo' : 'derecho'}` : ''}`;

export const stretchText = (stretch: Stretch): string => `
  <h2 class="x">${escapeHtml(stretch.name)}</h2>
  <ol class="st-steps">${stretch.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
  <p class="st-mistake"><b>Evita:</b> ${escapeHtml(stretch.mistake.charAt(0).toLowerCase() + stretch.mistake.slice(1))}</p>`;

// How full each posture's step of the bar is, from 0 to 1; both sides of one share it.
export function barOf(run: Run): number[] {
  const count = (run.turns.at(-1)?.index ?? -1) + 1;
  return Array.from({ length: count }, (_, index) => {
    const own = run.turns.flatMap((turn, at) => (turn.index === index ? [at] : []));
    const filled = own.reduce((sum, at) => sum + (run.phase === 'done' || at < run.at ? 1 : at === run.at && run.phase === 'hold' ? 1 - run.left / holdOf(run.turns[at].stretch) : 0), 0);
    return filled / own.length;
  });
}
