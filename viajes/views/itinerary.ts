// Mi Itinerario: one collapsible section per day; activities drag within and between days (touch too).
import Sortable from 'sortablejs';
import { icon } from '../../shared/icons';
import { formatDay, todayIso } from '../data/dates';
import * as repo from '../data/repo';
import { ACTIVITY_CATEGORIES, type Day, type Destination } from '../data/types';
import { moveToDay, openActivityForm, openAddActivity } from '../ui/activityform';
import { changeDates, openDestinationForm } from '../ui/destform';
import { openFormSheet } from '../ui/form';
import { navigate } from '../ui/router';
import { confirmDelete } from '../ui/sheet';
import { esc, on, openMenu } from './common';

type Mode = 'days' | 'chrono';
let mode: Mode = 'days';
/** Open/closed state per day survives redraws; days not in the map use the default (first and today open). */
const openDays = new Map<string, boolean>();

function isOpen(day: Day, index: number): boolean {
  if (openDays.has(day.id)) return openDays.get(day.id)!;
  return index === 0 || day.date === todayIso();
}

function activityHtml(id: string, chrono = false): string {
  const a = repo.resolveActivity(repo.get('activities', id)!);
  const cat = ACTIVITY_CATEGORIES[a.category];
  const photo = repo.photoUrl(a.photoId);
  return `
    <li class="act ${a.place ? 'linked' : ''}" data-act="${a.id}">
      ${chrono ? '' : `<span class="grip" aria-label="Arrastrar para mover">${icon('grip')}</span>`}
      <button type="button" class="act-main" data-edit-act="${a.id}">
        <span class="act-time">${a.time ? esc(a.time) : '—'}</span>
        <span class="act-icon" style="--c:${cat.color}">${cat.emoji}</span>
        <span class="act-text">
          <strong>${esc(a.name || 'Sin nombre')}</strong>
          <small>${[a.location, a.price].filter(Boolean).map(esc).join(' · ')}${a.place ? `${a.location || a.price ? ' · ' : ''}<span class="from-guide">${icon('book')} guía</span>` : ''}</small>
          ${a.notes ? `<small class="act-notes">${esc(a.notes)}</small>` : ''}
        </span>
        ${photo ? `<span class="act-photo" style="background-image:url('${photo}')"></span>` : ''}
      </button>
      ${chrono ? '' : `<button type="button" class="icon-btn act-more" data-act-menu="${a.id}" aria-label="Opciones">${icon('more')}</button>`}
    </li>`;
}

function dayHtml(day: Day, index: number): string {
  const acts = repo.ordered('activities', day.id);
  return `
    <details class="day" data-day="${day.id}" ${isOpen(day, index) ? 'open' : ''}>
      <summary>
        <span class="day-num">${index + 1}</span>
        <span class="day-head">
          <small>${day.date ? esc(formatDay(day.date)) : 'Sin fecha'}</small>
          <strong>${esc(day.title || `Día ${index + 1}`)}</strong>
        </span>
        <span class="day-count">${acts.length || ''}</span>
        <span class="day-chevron">${icon('chevron')}</span>
      </summary>
      <div class="day-body">
        <div class="day-fields">
          <textarea class="input-inline day-notes" data-day-notes="${day.id}" rows="1" placeholder="Notas del día" aria-label="Notas del día ${index + 1}"></textarea>
        </div>
        <ul class="acts" data-day-list="${day.id}">${acts.map((a) => activityHtml(a.id)).join('')}</ul>
        <div class="day-actions">
          <button type="button" class="btn btn-small" data-add-act="${day.id}">${icon('plus')} Añadir</button>
          <button type="button" class="icon-btn" data-day-menu="${day.id}" aria-label="Opciones del día ${index + 1}">${icon('more')}</button>
        </div>
      </div>
    </details>`;
}

function chronoHtml(days: Day[]): string {
  return `<div class="chrono">${days.map((day, index) => {
    const acts = repo.ordered('activities', day.id)
      .sort((a, b) => (a.time ?? '99:99').localeCompare(b.time ?? '99:99'));
    return `<section class="chrono-day">
      <h3><span>Día ${index + 1}</span>${day.date ? ` · ${esc(formatDay(day.date))}` : ''}${day.title ? ` · ${esc(day.title)}` : ''}</h3>
      ${acts.length ? `<ul class="acts chrono-list">${acts.map((a) => activityHtml(a.id, true)).join('')}</ul>` : '<p class="muted chrono-empty">Día libre</p>'}
    </section>`;
  }).join('')}</div>`;
}

function dayMenu(day: Day, index: number, dest: Destination): void {
  openMenu(`Día ${index + 1}`, [
    { label: 'Añadir actividad', icon: 'plus', run: () => openAddActivity(day.id, dest.id) },
    {
      label: 'Cambiar título', icon: 'edit', run: () => openFormSheet({
        title: `Día ${index + 1}`,
        fields: [{ key: 'title', label: 'Título del día', type: 'text', placeholder: 'Snorkel en el sur' }],
        values: { title: day.title },
        onChange: (_key, value) => void repo.update('days', day.id, { title: String(value ?? '') }),
      }),
    },
    {
      label: 'Duplicar día', icon: 'copy', run: async () => {
        const copy = await repo.duplicateDay(day.id);
        openDays.set(copy.id, true);
      },
    },
    {
      label: 'Borrar día', icon: 'trash', danger: true, run: async () => {
        const counts = repo.cascadeCount('days', day.id);
        if (!(await confirmDelete(`el día ${index + 1}`, counts))) return;
        await repo.remove('days', day.id);
        // Keep the stay dates honest: deleting the first or last dated day shortens the stay.
        const left = repo.ordered('days', dest.id).filter((d) => d.date).map((d) => d.date!).sort();
        if (day.date && left.length && (day.date < left[0] || day.date > left.at(-1)!)) {
          await repo.update('destinations', dest.id, { startDate: left[0], endDate: left.at(-1) });
        }
      },
    },
  ]);
}

export function renderItinerary(root: HTMLElement, dest: Destination): () => void {
  const days = repo.ordered('days', dest.id);
  root.innerHTML = `
    <div class="itin-toolbar">
      <div class="tabs tabs-small" role="group" aria-label="Vista">
        <button type="button" data-mode="days" aria-pressed="${mode === 'days'}">${icon('list')} Días</button>
        <button type="button" data-mode="chrono" aria-pressed="${mode === 'chrono'}">${icon('clock')} Cronológico</button>
      </div>
    </div>
    ${days.length ? '' : `<div class="empty"><span class="empty-emoji">🗓️</span>
      <p>Pon las fechas de tu estancia y crearé un día por cada fecha.</p>
      <div class="dates-quick">
        <label>Llegada<input class="input" type="date" data-quick="start" value="${dest.startDate ?? ''}"></label>
        <label>Salida<input class="input" type="date" data-quick="end" value="${dest.endDate ?? ''}"></label>
      </div>
      <button class="btn btn-ghost" data-add-day>O añade un día sin fecha</button></div>`}
    ${days.length && mode === 'days' ? `<div class="days">${days.map((day, index) => dayHtml(day, index)).join('')}</div>
      <button class="btn btn-block" data-add-day style="margin-top:14px">${icon('plus')} Añadir día</button>` : ''}
    ${days.length && mode === 'chrono' ? chronoHtml(days) : ''}`;

  // Inline day title and notes.
  root.querySelectorAll<HTMLInputElement>('[data-day-title]').forEach((input) => {
    input.value = repo.get('days', input.dataset.dayTitle)?.title ?? '';
  });
  root.querySelectorAll<HTMLTextAreaElement>('[data-day-notes]').forEach((area) => {
    area.value = repo.get('days', area.dataset.dayNotes)?.notes ?? '';
    const grow = (): void => {
      area.style.height = 'auto';
      area.style.height = `${area.scrollHeight}px`;
    };
    requestAnimationFrame(grow);
    area.addEventListener('input', grow);
  });
  const timers = new Map<HTMLElement, number>();
  const saveField = (el: HTMLInputElement | HTMLTextAreaElement, now: boolean): void => {
    const id = el.dataset.dayTitle ?? el.dataset.dayNotes!;
    const key = el.dataset.dayTitle ? 'title' : 'notes';
    window.clearTimeout(timers.get(el));
    const run = (): void => void repo.update('days', id, { [key]: el.value });
    if (now) run();
    else timers.set(el, window.setTimeout(run, 400));
  };
  root.addEventListener('input', (event) => {
    const el = event.target as HTMLInputElement;
    if (el.matches('[data-day-title], [data-day-notes]')) saveField(el, false);
  });
  root.addEventListener('change', (event) => {
    const el = event.target as HTMLInputElement;
    if (el.matches('[data-day-title], [data-day-notes]')) saveField(el, true);
  });
  // Keep space in a summary from toggling the day while typing.
  root.querySelectorAll('.day-fields').forEach((box) => box.addEventListener('keydown', (event) => event.stopPropagation()));

  root.querySelectorAll<HTMLDetailsElement>('details.day').forEach((details) => {
    details.addEventListener('toggle', () => openDays.set(details.dataset.day!, details.open));
  });

  // Quick dates when the destination has no days yet.
  const quickStart = root.querySelector<HTMLInputElement>('[data-quick="start"]');
  const quickEnd = root.querySelector<HTMLInputElement>('[data-quick="end"]');
  const quick = async (): Promise<void> => {
    if (!quickStart?.value || !quickEnd?.value) return;
    if (quickEnd.value < quickStart.value) {
      quickEnd.setCustomValidity('La salida no puede ser anterior a la llegada');
      quickEnd.reportValidity();
      return;
    }
    quickEnd.setCustomValidity('');
    await changeDates(dest.id, quickStart.value, quickEnd.value);
  };
  quickStart?.addEventListener('change', quick);
  quickEnd?.addEventListener('change', quick);

  on(root, '[data-mode]', (button) => {
    mode = button.dataset.mode as Mode;
    navigate(location.hash.slice(1) || '/');
  });
  on(root, '[data-add-day]', async () => {
    const day = await repo.addDay(dest.id);
    openDays.set(day.id, true);
  });
  on(root, '[data-add-act]', (button) => openAddActivity(button.dataset.addAct!, dest.id));
  on(root, '[data-edit-act]', (button) => {
    const activity = repo.get('activities', button.dataset.editAct);
    if (activity) openActivityForm(activity.dayId, activity);
  });
  on(root, '[data-act-menu]', (button) => {
    const activity = repo.get('activities', button.dataset.actMenu);
    if (!activity) return;
    const name = repo.resolveActivity(activity).name || 'Actividad';
    openMenu(name, [
      { label: 'Editar', icon: 'edit', run: () => openActivityForm(activity.dayId, activity) },
      { label: 'Mover a otro día', icon: 'move', run: () => moveToDay(activity, dest.id) },
      {
        label: 'Quitar del itinerario', icon: 'trash', danger: true, run: async () => {
          if (await confirmDelete(`«${name}» del itinerario`, undefined, 'Quitar')) await repo.remove('activities', activity.id);
        },
      },
    ]);
  });
  on(root, '[data-day-menu]', (button) => {
    const index = days.findIndex((d) => d.id === button.dataset.dayMenu);
    if (index >= 0) dayMenu(days[index], index, dest);
  });

  const sortables = [...root.querySelectorAll<HTMLElement>('[data-day-list]')].map((list) => Sortable.create(list, {
    group: 'activities',
    handle: '.grip',
    animation: 180,
    delay: 120,
    delayOnTouchOnly: true,
    fallbackTolerance: 4,
    ghostClass: 'drag-ghost',
    chosenClass: 'drag-chosen',
    emptyInsertThreshold: 24,
    onEnd: (event) => {
      const id = event.item.dataset.act!;
      const toDay = (event.to as HTMLElement).dataset.dayList!;
      if (event.from === event.to && event.oldIndex === event.newIndex) return;
      void repo.moveActivity(id, toDay, event.newIndex ?? 0);
    },
  }));

  if (!days.length && !dest.startDate) {
    root.insertAdjacentHTML('beforeend', `<p class="field-hint" style="text-align:center;margin-top:10px">
      También puedes <button class="link-btn" data-edit-dest>editar el destino</button>.</p>`);
    on(root, '[data-edit-dest]', () => openDestinationForm(dest.tripId, dest));
  }
  return () => sortables.forEach((s) => s.destroy());
}
