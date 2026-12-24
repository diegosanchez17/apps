// The first screen of «Entreno»: the week, the workout that comes next (or the one under way, or the one done today)
// in a big block with the Minimi sitting on it, and the other days under it. What it shows is decided in today-home.ts.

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
import { homeState, otherDays, type HomeState } from './today-home';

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

function dayBlock(data: GymData, bank: BankIndex | undefined, state: HomeState & { kind: 'going' | 'next' }, now: Date): string {
  const { day } = state;
  const { exercises, done, total, finished } = progressOf(data, day, now);
  const going = state.kind === 'going';
  const time = dayTimeLabel(data, activeRoutine(data).id, day);
  const detail = going ? `A medias, ${done} de ${total} series` : [plural(exercises.length, 'ejercicio', 'ejercicios'), time].filter(Boolean).join(' · ');
  return `
    <section class="hm-block is-day" style="${escapeHtml(paintStyle(day.color))}" aria-labelledby="hm-title">
      <h2 class="x" id="hm-title">${escapeHtml(day.name)}</h2>
      <p class="hm-detail">${detail}</p>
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

const bankButton = (bank: BankIndex | undefined): string => `
    <button type="button" class="hm-bank" data-action="rt-bank" aria-haspopup="dialog">
      <span><b>Banco de ejercicios</b><small data-bank-count>${bank ? `${bank.list.length}, con` : 'Con'} vídeo y técnica</small></span>${icon('chevron')}
    </button>`;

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
  const others = otherDays(data, state);
  const week = state.kind === 'blank' ? '' : `<ol class="hm-week" aria-label="Esta semana">${weekDots(data, now.getTime())}</ol>`;
  const block = state.kind === 'blank' ? blankBlock() : state.kind === 'empty' ? emptyBlock()
    : state.kind === 'done' ? doneBlock(data, state.session) : dayBlock(data, bank, state, now);
  return `
    <div class="hm">
      ${week}
      <div class="hm-seat${state.kind === 'done' ? ' is-over' : ''}">${state.kind === 'done' ? '' : perchHtml(data, now.getTime())}${block}</div>
      ${state.kind === 'blank' ? bankButton(bank) : ''}
      ${others.length ? `<h2 class="hm-title">${state.kind === 'done' ? 'Lo siguiente' : 'O elige otro'}</h2><ul class="hm-list">${others.map((day) => row(data, day, now)).join('')}</ul>` : ''}
    </div>`;
}
