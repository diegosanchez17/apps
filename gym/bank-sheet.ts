// Technical sheet of a bank exercise (the figure or its photos, muscles, technique). The routine picker shows it as one of its
// views; the workout opens it on its own sheet from the info button of the exercise in progress.

import { icon } from '../shared/icons';
import { escapeHtml } from '../shared/html';
import { prefersReducedMotion } from '../shared/motion';
import { openSheet } from './sheet';
import { bankImages, type BankExercise } from './bank';
import { muscleMapSvg } from './muscle-map';
import { focusTones } from './figure-muscles';
import { moveHtml, watchMoves } from './move-player';
import { moveFor, type Move } from './moves';

type Phase = 'start' | 'end';
// Time each photo stays before the other one fades in.
const PHASE_MS = 1800;

// «Qué trabaja»: the muscle map, then the specific muscles and parts, the main one first and marked. «Pectoral mayor: parte superior»
// shows the muscle in bold and the part after it. With the figure, the map gives way to a dot per row, in its blue.
function focusList(focus: string[], hasFigure: boolean): string {
  if (!focus.length) return '';
  const tones = hasFigure ? focusTones(focus) : [];
  const dot = (index: number): string => (tones[index] ? `<i class="bank-tone is-${tones[index]}" aria-hidden="true"></i>` : '');
  const item = (text: string, index: number): string => {
    const split = text.indexOf(': ');
    const body = split < 0 ? `<b>${escapeHtml(text)}</b>`
      : `<b>${escapeHtml(text.slice(0, split))}</b><span>${escapeHtml(text.slice(split + 2))}</span>`;
    return `<li${index === 0 ? ' class="is-main"' : ''}>${dot(index)}${body}${index === 0 ? '<small>Principal</small>' : ''}</li>`;
  };
  return `<h3 class="bank-title">Qué trabaja</h3>${spare(muscleMapSvg(focus), hasFigure)}<ul class="bank-focus">${focus.map(item).join('')}</ul>`;
}

// What the figure replaces, kept aside (a template downloads nothing) in case it cannot load.
const spare = (html: string, hasFigure: boolean): string => (hasFigure ? `<template data-move-fallback>${html}</template>` : html);

// Everything under the sheet header. `action` is optional markup placed after the technique (an «Añadir» button).
// `past` is what the person did with it the last times (past-sets.ts). `move` is its recorded figure, when it has one (null: none).
export function bankInfoBody(
  exercise: BankExercise,
  { action = '', past = '', move = moveFor(exercise.id) ?? null }: { action?: string; past?: string; move?: Move | null } = {},
): string {
  const name = escapeHtml(exercise.name);
  const [start, end] = bankImages(exercise);
  const photos = `<figure class="bank-media" data-phase="start">
      <button type="button" class="bank-photos" data-bank-pause aria-pressed="false" aria-label="Pausar la animación">
        <img src="${start}" alt="${name}: posición inicial" decoding="async" crossorigin="anonymous" />
        <img src="${end}" alt="${name}: posición final" decoding="async" crossorigin="anonymous" />
      </button>
      <figcaption class="bank-phases" role="group" aria-label="Foto">
        <button type="button" class="bank-phase" data-bank-phase="start" aria-pressed="true">Inicio</button>
        <button type="button" class="bank-phase" data-bank-phase="end" aria-pressed="false">Final</button>
      </figcaption>
    </figure>
    <p class="ex-hint bank-offline" hidden>Las fotos se verán cuando tengas conexión.</p>`;
  return `
    ${move ? moveHtml(exercise, move) : ''}${spare(photos, !!move)}
    <ul class="bank-muscles" aria-label="Grupo y material">
      <li class="bank-muscle is-main">${escapeHtml(exercise.group)}</li>
      ${exercise.equipment === 'Otro' ? '' : `<li class="bank-equipment">${escapeHtml(exercise.equipment)}</li>`}
    </ul>${past}
    ${focusList(exercise.focus, !!move)}
    <h3 class="bank-title">Técnica</h3>
    <ol class="bank-steps">${exercise.steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
    ${action}
`;
}

function showPhase(figure: HTMLElement, phase: Phase): void {
  figure.dataset.phase = phase;
  figure.querySelectorAll<HTMLElement>('[data-bank-phase]')
    .forEach((button) => button.setAttribute('aria-pressed', String(button.dataset.bankPhase === phase)));
}

function setPaused(figure: HTMLElement, paused: boolean): void {
  figure.toggleAttribute('data-paused', paused);
  const photos = figure.querySelector<HTMLElement>('[data-bank-pause]');
  photos?.setAttribute('aria-pressed', String(paused));
  photos?.setAttribute('aria-label', paused ? 'Reanudar la animación' : 'Pausar la animación');
}

// Wires the sheet body once (its views may be redrawn): the photos alternate start and end on their own until
// tapped (pause) or a phase is picked; a photo that cannot load gives way to a short note.
export function watchBankPhotos(body: HTMLElement): void {
  watchMoves(body);
  body.addEventListener('error', (event) => {
    const figure = (event.target as HTMLElement).closest?.('.bank-media');
    if (!(figure instanceof HTMLElement)) return;
    figure.hidden = true;
    body.querySelector<HTMLElement>('.bank-offline')?.removeAttribute('hidden');
  }, true);

  body.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const figure = target.closest<HTMLElement>('.bank-media');
    if (!figure) return;
    const pick = target.closest<HTMLElement>('[data-bank-phase]');
    if (pick) {
      showPhase(figure, pick.dataset.bankPhase as Phase);
      setPaused(figure, true);
    } else if (target.closest('[data-bank-pause]')) {
      setPaused(figure, !figure.hasAttribute('data-paused'));
    }
  });

  const timer = window.setInterval(() => {
    if (!body.isConnected) { window.clearInterval(timer); return; }
    // With reduced motion the photos never change on their own: the person picks one.
    if (prefersReducedMotion()) return;
    const figure = body.querySelector<HTMLElement>('.bank-media:not([data-paused]):not([hidden])');
    if (figure) showPhase(figure, figure.dataset.phase === 'start' ? 'end' : 'start');
  }, PHASE_MS);
}

// From the workout, with what the person did the last times. An exercise of their own has no sheet: only that is shown.
export function openBankSheet(exercise: BankExercise | undefined, { name = '', past = '' }: { name?: string; past?: string } = {}): void {
  openSheet(`
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      <div class="ex-titles"><h2 id="sheet-title">${escapeHtml(exercise?.name ?? name)}</h2></div>
      <button type="button" class="sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
    </div>
    ${exercise ? bankInfoBody(exercise, { past }) : `<div class="past-only">${past}</div>`}`, {
    initialFocus: (body) => body.querySelector<HTMLElement>('[data-sheet-close]'),
    setup(body) {
      body.classList.add('is-info');
      watchBankPhotos(body);
    },
  });
}
