// "Rutinas" view: the list of routines (activate, duplicate, delete) and, for now, a placeholder editor screen.

import { icon } from '../shared/icons';
import { escapeHtml } from '../shared/html';
import { showToast } from '../shared/toast';
import {
  activateRoutine, activeRoutine, createRoutine, duplicateRoutine, findRoutine, removeRoutine,
  type GymData, type Routine,
} from './data';

export type RoutinesState = { screen: 'list' } | { screen: 'edit'; routineId: string; dayId?: string };

export interface RoutinesContext {
  data: GymData;
  state: RoutinesState;
  persist(): void;
  rerender(animate?: boolean): void;
  goWorkout(): void;
}

const FALLBACK_COLOR = '#84cc16';

// UI state that must survive the re-renders triggered by the list itself.
let menuId: string | undefined;
let archivedOpen = false;

export function setArchivedOpen(open: boolean): void {
  archivedOpen = open;
}

// Escape closes the open menu; returns whether there was one.
export function closeRoutinesMenu(): boolean {
  const was = menuId !== undefined;
  menuId = undefined;
  return was;
}

const monthYear = (iso: string): string => new Date(iso).toLocaleDateString('es-ES', { month: 'short', year: 'numeric' });
const month = (iso: string): string => new Date(iso).toLocaleDateString('es-ES', { month: 'short' });

// "ago–nov 2026", "dic 2025–feb 2026" or just "nov 2026" for the sessions logged with a routine.
function sessionRange(data: GymData, routine: Routine): string | undefined {
  const dates = data.sessions.filter((s) => s.routineId === routine.id).map((s) => s.date).sort();
  if (dates.length === 0) return undefined;
  const first = dates[0];
  const last = dates[dates.length - 1];
  if (monthYear(first) === monthYear(last)) return monthYear(last);
  const sameYear = new Date(first).getFullYear() === new Date(last).getFullYear();
  return `${sameYear ? month(first) : monthYear(first)}–${monthYear(last)}`;
}

function summary(data: GymData, routine: Routine, active: boolean): string {
  const days = `${routine.days.length} ${routine.days.length === 1 ? 'día' : 'días'}`;
  if (active) return `${days} · desde ${monthYear(routine.activatedAt ?? routine.createdAt)}`;
  const count = data.sessions.filter((s) => s.routineId === routine.id).length;
  const range = sessionRange(data, routine);
  return range ? `${range} · ${count} ${count === 1 ? 'entreno' : 'entrenos'}` : days;
}

function renderCard(data: GymData, routine: Routine, kind: 'active' | 'other' | 'archived'): string {
  const color = routine.days[0]?.color ?? FALLBACK_COLOR;
  const dots = routine.days.map((day) => `<i class="dot" style="--c:${day.color}"></i>`).join('');
  const name = escapeHtml(routine.name);
  const id = routine.id;
  const open = menuId === id;
  const edit = `<button class="btn rt-btn" data-action="rt-edit" data-id="${id}" aria-label="Editar ${name}">${icon('edit')} Editar</button>`;
  const activate = `<button class="btn rt-btn rt-activate" data-action="rt-activate" data-id="${id}" aria-label="Activar ${name}">Activar</button>`;
  const duplicate = `<button class="btn rt-btn" data-action="rt-dup" data-id="${id}" aria-label="Duplicar ${name}">${icon('copy')} Duplicar</button>`;
  const more = `<button class="btn rt-btn rt-more" data-action="rt-menu" data-id="${id}" aria-expanded="${open}" aria-controls="rt-menu-${id}" aria-label="Más acciones de ${name}">${icon('more')}</button>`;
  const menu = open ? `
      <div class="rt-menu" id="rt-menu-${id}">
        ${duplicate}
        <button class="btn rt-btn rt-danger" data-action="rt-delete" data-id="${id}" aria-label="Borrar ${name}">${icon('trash')} Borrar</button>
      </div>` : '';
  const actions = kind === 'active' ? edit + duplicate : kind === 'other' ? edit + activate + more : activate;
  return `
    <section class="card routine ${kind === 'active' ? 'is-active' : ''}" style="--c:${color}">
      <div class="rt-head">
        <h3>${name}</h3>
        ${kind === 'active' ? '<span class="rt-badge">Activa</span>' : ''}
      </div>
      <p class="rt-meta">${summary(data, routine, kind === 'active')}</p>
      <div class="rt-dots" aria-hidden="true">${dots}</div>
      <div class="rt-actions">${actions}</div>${kind === 'other' ? menu : ''}
    </section>`;
}

function renderList(data: GymData): string {
  const active = activeRoutine(data);
  const others = data.routines.filter((r) => r.id !== active.id && !r.archived);
  const archived = data.routines.filter((r) => r.id !== active.id && r.archived);
  return `
    <div class="routines">
      ${renderCard(data, active, 'active')}
      ${others.map((r) => renderCard(data, r, 'other')).join('')}
      ${archived.length ? `
        <details class="rt-archived" ${archivedOpen ? 'open' : ''}>
          <summary>Archivadas (${archived.length})${icon('chevron')}</summary>
          ${archived.map((r) => renderCard(data, r, 'archived')).join('')}
        </details>` : ''}
      <button class="btn rt-new" data-action="rt-new">${icon('plus')} Nueva rutina</button>
    </div>`;
}

// Placeholder until the real editor lands.
function renderEdit(data: GymData, routineId: string): string {
  const routine = findRoutine(data, routineId);
  return `
    <div class="routines">
      <button class="rt-back" data-action="rt-back">${icon('back')}${escapeHtml(routine?.name ?? 'Rutinas')}</button>
      <div class="card empty">${icon('edit')}Editor en construcción</div>
    </div>`;
}

export function renderRoutines(state: RoutinesState, data: GymData): string {
  return state.screen === 'edit' ? renderEdit(data, state.routineId) : renderList(data);
}

function setScreen(ctx: RoutinesContext, next: RoutinesState): void {
  for (const key of Object.keys(ctx.state)) delete (ctx.state as unknown as Record<string, unknown>)[key];
  Object.assign(ctx.state, next);
  menuId = undefined;
  ctx.rerender(true);
  window.scrollTo(0, 0);
}

export function handleRoutinesClick(target: HTMLElement, ctx: RoutinesContext): boolean {
  const button = target.closest<HTMLElement>('[data-action^="rt-"]');
  if (!button) return false;
  const { action, id } = button.dataset;
  const { data } = ctx;
  const routine = id ? findRoutine(data, id) : undefined;

  if (action === 'rt-back') {
    setScreen(ctx, { screen: 'list' });
  } else if (action === 'rt-new') {
    const created = createRoutine(data, 'Rutina nueva');
    ctx.persist();
    setScreen(ctx, { screen: 'edit', routineId: created.id });
  } else if (!routine) {
    return false;
  } else if (action === 'rt-edit') {
    setScreen(ctx, { screen: 'edit', routineId: routine.id });
  } else if (action === 'rt-dup') {
    const copy = duplicateRoutine(data, routine.id);
    ctx.persist();
    setScreen(ctx, { screen: 'edit', routineId: copy.id });
  } else if (action === 'rt-menu') {
    menuId = menuId === routine.id ? undefined : routine.id;
    ctx.rerender();
    const selector = menuId
      ? `#rt-menu-${CSS.escape(routine.id)} button`
      : `[data-action="rt-menu"][data-id="${CSS.escape(routine.id)}"]`;
    document.querySelector<HTMLElement>(selector)?.focus();
  } else if (action === 'rt-activate') {
    activateRoutine(data, routine.id);
    menuId = undefined;
    ctx.persist();
    ctx.goWorkout();
    showToast('Rutina activada', routine.name, { color: routine.days[0]?.color });
  } else if (action === 'rt-delete') {
    if (!confirm(`¿Borrar la rutina «${routine.name}»? Si tiene entrenos guardados se archivará y no los perderás.`)) return true;
    const result = removeRoutine(data, routine.id);
    menuId = undefined;
    ctx.persist();
    ctx.rerender();
    showToast(result === 'archived' ? 'Rutina archivada' : 'Rutina borrada', routine.name);
  } else {
    return false;
  }
  return true;
}
