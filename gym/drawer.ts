// What the side menu says each time it opens: the person's character next to this week, and one live fact per section.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { DEFAULT_CHARACTER } from './character';
import { characterSvg } from './character-art';
import { activeRoutine, draftKey, type GymData, type RoutineDay } from './data';
import { lastTrainedLabel, thisWeek, weekDots, weeklyGoal } from './progress';
import { balance } from './shop';
import { coins } from './shop-view';

// The painted card at the top of the menu.
export function drawerHead(data: GymData, now = Date.now()): string {
  const { count } = thisWeek(data, now);
  const goal = weeklyGoal(data);
  return `
    <div class="dw-top">
      <div class="dw-text">
        <p class="dw-count"><b>${count}</b> de ${goal}</p>
        <p class="dw-label">${goal === 1 ? 'entreno' : 'entrenos'} esta semana</p>
      </div>
      <button type="button" class="dw-me" data-character aria-label="${data.character ? 'Editar tu personaje' : 'Crear tu personaje'}">
        ${characterSvg(data.character ?? DEFAULT_CHARACTER, { view: '65 87 75 99', className: 'dw-guy', stature: 0.5 })}
      </button>
    </div>
    <ol class="wn-days dw-days">${weekDots(data, now)}</ol>
    ${data.character ? '' : `<button type="button" class="dw-create" data-character>Crea tu personaje ${icon('chevron')}</button>`}`;
}

// The line under each section's name, as HTML. `day` is the workout on screen; undefined while choosing one.
export function drawerNotes(data: GymData, day: RoutineDay | undefined, now = Date.now()): Record<string, string> {
  const routine = activeRoutine(data);
  const last = data.sessions.reduce<string | undefined>((latest, { date }) => (!latest || date > latest ? date : latest), undefined);
  const ago = lastTrainedLabel(last, now);

  let workout = ago === 'Hoy' ? 'Hoy ya has entrenado' : 'Elige qué entrenas hoy';
  if (day) {
    const entries = data.drafts[draftKey(routine.id, day.id)]?.entries;
    const sets = day.exercises.flatMap((exercise) => entries?.[exercise.exerciseId] ?? []);
    const done = sets.filter((set) => set.done).length;
    workout = done ? `${day.name} · ${done}/${sets.length}` : day.name;
  }
  return {
    workout: escapeHtml(workout),
    routines: escapeHtml(routine.name),
    stats: last ? `Último entreno: ${ago.toLowerCase()}` : ago,
    shop: coins(balance(data)),
  };
}
