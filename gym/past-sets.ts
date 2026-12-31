// «Tus últimas veces»: what was done with an exercise the last workouts and its record, to look at in the middle of
// another one. Only what is its own: the weights lent by a similar exercise are not here.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import type { GymData, Session } from './data';
import { formatSet, hasData, recordOf } from './progress';
import { lastLine } from './session-form';
import { isTimed } from './timed';

const SHOWN = 3;

function dateLabel(iso: string, now: Date): string {
  const date = new Date(iso);
  return date.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', ...(date.getFullYear() !== now.getFullYear() && { year: 'numeric' }) });
}

export const hasPast = (data: GymData, exerciseId: string): boolean => data.sessions.some((session) => hasData(session.entries[exerciseId]));

// Nothing the first time.
export function pastHtml(data: GymData, exerciseId: string, now = new Date()): string {
  const past = data.sessions.filter((session) => hasData(session.entries[exerciseId])).slice(-SHOWN).reverse();
  if (!past.length) return '';
  // With a single time there is nothing to compare it with.
  const best = past.length > 1 ? recordOf(data, exerciseId) : undefined;
  const line = (session: Session): string => escapeHtml(lastLine(session.entries[exerciseId], isTimed(data.exercises[exerciseId])).replace(/ × /g, '\u00a0kg\u00a0×\u00a0'));
  return `
    <h3 class="bank-title">${past.length === 1 ? 'Tu última vez' : 'Tus últimas veces'}</h3>
    <ul class="past">${past.map((session) => `<li><span>${dateLabel(session.date, now)}</span><b>${line(session)}</b></li>`).join('')}${
      best ? `<li class="is-best"><span>${icon('trophy')}Récord</span><b>${escapeHtml(formatSet(best.point, best.mode))}<small>${dateLabel(best.point.date, now)}</small></b></li>` : ''}</ul>`;
}
