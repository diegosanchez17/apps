// The first screen of «Entreno»: the week, the workout that comes next (or the one under way, or the one done today)
// in a big block with the Minimi sitting on it, and the other days under it. What it shows is decided in today-home.ts.

import { bankEntryHtml } from './bank-views';
import { paintStyle } from '../shared/color';
import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import type { BankIndex } from './bank';
import { exercisePicture } from './bank-rows';
import { perchHtml, standingHtml } from './buddy';
import { coinMini } from './coin-art';
import { activeRoutine, draftKey, findDay, formatDuration, type GymData, type RoutineDay, type Session } from './data';
import { dayTimeLabel, findRecords, historyItems, lastTrainedLabel, weekDots } from './progress';
import { syncToday, todayDay } from './today';
import { homeState, otherDays, tomorrowDay, type HomeState } from './today-home';

const FIGURES = 5;

const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`;

// A day as it stands today: its exercises, with today's changes, and the sets ticked so far.
function progressOf(data: GymData, day: RoutineDay, now: Date): { exercises: RoutineDay['exercises']; done: number; total: number; finished: Set<string> } {
  const draft = data.drafts[draftKey(activeRoutine(data).id, day.id)];
  if (!draft) return { exercises: day.exercises, done: 0, total: 0, finished: new Set() };
  syncToday(draft, day, data.exercises, now);
  const { exercises } = todayDay(day, draft);
  const setsOf = (id: string): Session['entries'][string] => draft.entries[id] ?? [];
  const sets = exercises.flatMap((exercise) => setsOf(exercise.exerciseId));
  return {
    exercises, done: sets.filter((set) => set.done).length, total: sets.length,
    finished: new Set(exercises.map((exercise) => exercise.exerciseId).filter((id) => setsOf(id).length > 0 && setsOf(id).every((set) => set.done))),
  };
}

// Up to five figures: with more exercises, the fifth says how many are left out.
function figures(data: GymData, bank: BankIndex | undefined, exercises: RoutineDay['exercises'], finished: ReadonlySet<string>): string {
  const extra = exercises.length > FIGURES ? exercises.length - FIGURES : 0;
  return `<div class="hm-figs" aria-hidden="true">${exercises.slice(0, FIGURES).map(({ exerciseId }, i) => {
    const done = finished.has(exerciseId);
    const more = extra > 0 && i === FIGURES - 1;
    return `<span class="hm-fig${done ? ' is-done' : ''}"><span class="hm-pic" data-figure="${escapeHtml(exerciseId)}">${exercisePicture(data.exercises[exerciseId], bank)}</span>${
      more ? `<b class="hm-more">+${extra}</b>` : done ? `<i>${icon('check')}</i>` : ''}</span>`;
  }).join('')}</div>`;
}

const longestWord = (name: string): number => Math.max(...name.split(/\s+/).map((word) => word.length));

// What a day has: how far it got, or how long it is.
function detailOf(data: GymData, day: RoutineDay, { exercises, done, total }: { exercises: unknown[]; done: number; total: number }): string {
  if (done > 0) return `A medias, ${done} de ${total} series`;
  return [plural(exercises.length, 'ejercicio', 'ejercicios'), dayTimeLabel(data, activeRoutine(data).id, day)].filter(Boolean).join(' · ');
}

function dayBlock(data: GymData, bank: BankIndex | undefined, state: HomeState & { kind: 'going' | 'next' }, now: Date): string {
  const { day } = state;
  const progress = progressOf(data, day, now);
  const { exercises, finished } = progress;
  // However long ago it was begun: one left half done can also be the one that comes next.
  const going = progress.done > 0;
  return `
    <section class="hm-block is-day" style="${escapeHtml(paintStyle(day.color))};--word:${longestWord(day.name)}" aria-labelledby="hm-title">
      <h2 class="x" id="hm-title">${escapeHtml(day.name)}</h2>
      <p class="hm-detail">${detailOf(data, day, progress)}</p>
      ${figures(data, bank, exercises, finished)}
      <button type="button" class="go" data-pick-day="${escapeHtml(day.id)}">${icon('play')}${going ? 'Seguir' : 'Empezar'}</button>
    </section>`;
}

function doneBlock(data: GymData, session: Session): string {
  const day = session.day ?? findDay(data, session.routineId, session.dayId);
  const sets = historyItems(data, session).reduce((count, item) => count + item.sets.filter((set) => set.done || set.reps).length, 0);
  const records = findRecords(data).filter((record) => record.sessionId === session.id).length;
  const { durationSeconds, coins } = session;
  return `
    <section class="hm-block is-over" aria-labelledby="hm-title">
      <div class="hm-sum">
        <h2 class="x" id="hm-title">${escapeHtml(day?.name ?? 'Entreno')}, hecho</h2>
        <p class="hm-detail">${plural(sets, 'serie', 'series')}${durationSeconds !== undefined ? ` en ${formatDuration(durationSeconds)}` : ''}</p>
        ${records ? `<p class="hm-won">${plural(records, 'marca nueva', 'marcas nuevas')}</p>` : ''}
        ${coins ? `<p class="hm-won">${coinMini()}${plural(coins, 'moneda', 'monedas')} más</p>` : ''}
      </div>
      ${standingHtml(data, 'hm-stand')}
    </section>`;
}

// With today's done, the one that comes after it, in its colour: it stands out from the others without asking to start now.
const nextCard = (data: GymData, day: RoutineDay, now: Date): string => `
      <h2 class="hm-title">Lo siguiente</h2>
      <button type="button" class="hm-next" data-pick-day="${escapeHtml(day.id)}" style="${escapeHtml(paintStyle(day.color))}">
        <span class="li-main"><b>${escapeHtml(day.name)}</b><small>${detailOf(data, day, progressOf(data, day, now))}</small></span>${icon('chevron')}
      </button>`;

const blankBlock = (): string => `
    <section class="hm-block" aria-labelledby="hm-title">
      <h2 class="x" id="hm-title">Crea tu primera rutina</h2>
      <p class="hm-detail">Con ella, cada día verás aquí el entreno que toca.</p>
      <button type="button" class="go" data-action="rt-make" aria-haspopup="dialog">${icon('wand')}Que me la haga la app</button>
      <button type="button" class="go is-soft" data-action="edit-routine">${icon('edit')}La hago yo</button>
    </section>`;

const emptyBlock = (): string => `
    <section class="hm-block" aria-labelledby="hm-title">
      <h2 class="x" id="hm-title">Esta rutina aún no tiene ejercicios</h2>
      <button type="button" class="go" data-action="edit-routine">${icon('edit')}Editar rutina</button>
    </section>`;

function row(data: GymData, day: RoutineDay, now: Date): string {
  const routineId = activeRoutine(data).id;
  const last = data.sessions.filter((s) => s.routineId === routineId && s.dayId === day.id)
    .reduce<string | undefined>((latest, s) => (!latest || s.date > latest ? s.date : latest), undefined);
  const { done, total } = progressOf(data, day, now);
  // «A medias» only with a ticked set: typed-in values alone are not a workout under way.
  const when = done ? `A medias, ${done} de ${total} series` : day.exercises.length ? lastTrainedLabel(last, now.getTime()) : 'Sin ejercicios todavía';
  return `
      <li><button type="button" class="li" data-pick-day="${escapeHtml(day.id)}">
        <i class="hm-dot" style="background:${escapeHtml(day.color)}"></i><span class="li-main"><b>${escapeHtml(day.name)}</b></span><span class="li-end">${when}</span>${icon('chevron')}
      </button></li>`;
}

export function renderHome(data: GymData, bank: BankIndex | undefined, now: Date): string {
  const state = homeState(data, now);
  const next = state.kind === 'done' ? tomorrowDay(data, now) : undefined;
  const others = otherDays(data, state).filter((day) => day !== next);
  const isUnderWay = (state.kind === 'going' || state.kind === 'next') && progressOf(data, state.day, now).done > 0;
  const week = state.kind === 'blank' ? '' : `<ol class="hm-week blk" aria-label="Esta semana">${weekDots(data, now.getTime())}</ol>`;
  const block = state.kind === 'blank' ? blankBlock() : state.kind === 'empty' ? emptyBlock()
    : state.kind === 'done' ? doneBlock(data, state.session) : dayBlock(data, bank, state, now);
  return `
    <div class="hm">
      ${week}
      <div class="hm-seat${state.kind === 'done' ? ' is-over' : ''}">${state.kind === 'done' ? '' : perchHtml(data, now.getTime(), isUnderWay)}${block}</div>
      ${state.kind === 'blank' ? bankEntryHtml(bank?.list.length) : ''}
      ${next ? nextCard(data, next, now) : ''}
      ${others.length ? `<h2 class="hm-title">O elige otro</h2><ul class="hm-list blk">${others.map((day) => row(data, day, now)).join('')}</ul>` : ''}
    </div>`;
}
