// Editing a saved workout, or adding one that was done without the app (a forgotten phone, another gym).
// A sheet with the day, the date, how long it took, and each exercise's sets with last time's next to them;
// nothing is saved until «Listo».
import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { showToast } from '../shared/toast';
import { askConfirm } from '../shared/confirm';
import { paintFor } from '../shared/color';
import { closeSheet, openSheet } from './sheet';
import { isUnilateral, syncRows } from './sides';
import { isTimed } from './timed';
import {
  activeRoutine, exerciseName, findDay, MAX_NOTE_LENGTH, MAX_SETS_PER_EXERCISE, sortSessions,
  type GymData, type Session, type SetLog,
} from './data';
import {
  cleanNumber, dayLabel, lastLine, durationFrom, fillFromLast, hasData, hintsFor, lastBefore, localDate, resizeRows, shiftDays,
  weightAbove, withDay,
} from './session-form';

export interface SessionEditorContext {
  data: GymData;
  persist(): void;
  rerender(): void;
}

interface Form {
  dayId: string;
  date: string;  // YYYY-MM-DD, local.
  minutes: string;
  entries: Record<string, SetLog[]>;
  notes: Record<string, string>;
}

// Rows of a new workout: what the routine asks for that day, empty.
function freshEntries(data: GymData, routineId: string, dayId: string): Record<string, SetLog[]> {
  const day = findDay(data, routineId, dayId);
  return Object.fromEntries((day?.exercises ?? []).map((exercise) => {
    const rows: SetLog[] = [];
    syncRows(rows, exercise.sets, isUnilateral(data.exercises[exercise.exerciseId], exercise.notes));
    return [exercise.exerciseId, rows];
  }));
}

// The day's exercises in routine order, then anything else the workout logged.
function exerciseOrder(data: GymData, routineId: string, dayId: string, entries: Record<string, SetLog[]>): string[] {
  const routine = (findDay(data, routineId, dayId)?.exercises ?? []).map((exercise) => exercise.exerciseId).filter((id) => id in entries);
  return [...routine, ...Object.keys(entries).filter((id) => !routine.includes(id))];
}

const shortDate = (iso: string): string => new Date(iso).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }).replace('.', '');

// `sessionId`: edit that workout; without it, a new one on a day of the active routine.
export function openSessionEditor(ctx: SessionEditorContext, sessionId?: string): void {
  const { data } = ctx;
  const original = sessionId ? data.sessions.find((session) => session.id === sessionId) : undefined;
  if (sessionId && !original) return;
  const routineId = original?.routineId ?? activeRoutine(data).id;
  const days = activeRoutine(data).days;
  const firstDay = original?.dayId ?? days[0]?.id;
  if (!firstDay) { showToast('Tu rutina no tiene días', 'Añade uno para apuntar entrenos'); return; }
  const today = localDate(new Date());

  const form: Form = {
    dayId: firstDay,
    date: original ? localDate(new Date(original.date)) : today,
    minutes: original?.durationSeconds ? String(Math.round(original.durationSeconds / 60)) : '',
    entries: original ? structuredClone(original.entries) : freshEntries(data, routineId, firstDay),
    notes: { ...original?.notes },
  };
  const initial = JSON.stringify(form);
  // Switching day and back keeps what was typed for each one.
  const byDay = new Map<string, Pick<Form, 'entries' | 'notes'>>();
  const dayOf = (id: string) => findDay(data, routineId, id);
  const color = (): string => original?.day?.color ?? dayOf(form.dayId)?.color ?? '#888';

  const dayTabs = (): string => days.map((day) => `
        <button type="button" class="day-tab se-day${day.id === form.dayId ? ' active' : ''}" data-se-day="${escapeHtml(day.id)}"
                style="--c:${escapeHtml(day.color)}" aria-pressed="${day.id === form.dayId}"><strong>${escapeHtml(day.name)}</strong></button>`).join('');

  const whenHtml = (): string => {
    const yesterday = shiftDays(today, -1);
    const other = form.date !== today && form.date !== yesterday;
    return `
        <button type="button" class="metric-btn" data-se-when="${today}" aria-pressed="${form.date === today}">Hoy</button>
        <button type="button" class="metric-btn" data-se-when="${yesterday}" aria-pressed="${form.date === yesterday}">Ayer</button>
        <label class="metric-btn se-pick" aria-pressed="${other}">
          ${icon('calendar')}<span>${other ? escapeHtml(dayLabel(form.date, today)) : 'Otro día'}</span>
          <input type="date" data-se-date value="${form.date}" max="${today}" aria-label="Fecha del entreno" />
        </label>`;
  };

  const rowsHtml = (id: string, sets: SetLog[], previous: SetLog[] | undefined): string => {
    const sided = sets.some((set) => set.side);
    const timed = isTimed(data.exercises[id]);
    const hints = hintsFor(sets, previous);
    const name = escapeHtml(exerciseName(data, id));
    return sets.map((set, index) => {
      const number = sided ? `${Math.floor(index / 2) + 1} ${set.side === 'R' ? 'Der' : 'Izq'}` : String(index + 1);
      const label = `serie ${number} de ${name}`;
      return `
        <div class="set se-set${hasData(set) ? ' done' : ''}">
          <span class="set-num">${number}</span>
          ${timed ? '' : `<input inputmode="decimal" placeholder="${escapeHtml(weightAbove(sets, index) || hints[index].weight || 'kg')}" value="${escapeHtml(set.weight)}"
                 data-hint="${escapeHtml(hints[index].weight)}" data-se-ex="${escapeHtml(id)}" data-se-set="${index}" data-se-field="weight" aria-label="Peso, ${label}" />`}
          <input inputmode="numeric" placeholder="${escapeHtml(hints[index].reps || (timed ? 'segundos' : 'reps'))}" value="${escapeHtml(set.reps)}"
                 data-se-ex="${escapeHtml(id)}" data-se-set="${index}" data-se-field="reps" aria-label="${timed ? 'Segundos' : 'Repeticiones'}, ${label}" />
        </div>`;
    }).join('');
  };

  const exerciseHtml = (id: string): string => {
    const sets = form.entries[id];
    const last = lastBefore(data, id, form.date, original?.id);
    const sided = sets.some((set) => set.side);
    const timed = isTimed(data.exercises[id]);
    const count = sets.length / (sided ? 2 : 1);
    const note = form.notes[id];
    const exId = escapeHtml(id);
    const name = escapeHtml(exerciseName(data, id));
    const canFill = !!last && sets.some((set) => !hasData(set));
    return `
      <section class="card se-ex" data-se-block="${exId}">
        <div class="se-ex-head">
          <div class="se-ex-title">
            <h3>${name}</h3>
            <p>${last ? `<b>${shortDate(last.date)}:</b> ${escapeHtml(lastLine(last.sets, timed))}` : 'Primera vez que lo apuntas'}</p>
          </div>
          ${canFill ? `<button type="button" class="ex-tool se-fill" data-se-fill="${exId}" aria-label="Copiar la última vez en ${name}">${icon('copy')}Copiar</button>` : ''}
        </div>
        <div class="sets se-sets${sided ? ' is-sided' : ''}${timed ? ' is-timed' : ''}">
          <div class="set set-head"><span></span>${timed ? '<span>segundos</span>' : '<span>kg</span><span>reps</span>'}</div>
          ${rowsHtml(id, sets, last?.sets)}
        </div>
        <div class="ex-tools">
          <button type="button" class="ex-tool" data-se-note-open="${exId}"${note === undefined ? '' : ' hidden'}>${icon('note')}Nota</button>
          <div class="ex-sets-today" role="group" aria-label="Series de ${name}">
            <span class="ex-sets-count">${count} ${count === 1 ? 'serie' : 'series'}</span>
            <button type="button" class="set-step" data-se-step="-1" data-se-id="${exId}" ${count <= 1 ? 'disabled' : ''} aria-label="Quitar la última serie de ${name}">${icon('minus')}</button>
            <button type="button" class="set-step" data-se-step="1" data-se-id="${exId}" ${count >= MAX_SETS_PER_EXERCISE ? 'disabled' : ''} aria-label="Añadir una serie a ${name}">${icon('plus')}</button>
          </div>
        </div>
        <textarea class="ex-note" data-se-note="${exId}" rows="2" maxlength="${MAX_NOTE_LENGTH}" placeholder="Algo para recordar la próxima vez…"
                  aria-label="Nota de ${name}"${note === undefined ? ' hidden' : ''}>${escapeHtml(note ?? '')}</textarea>
      </section>`;
  };

  const listHtml = (): string => {
    const ids = exerciseOrder(data, routineId, form.dayId, form.entries);
    if (ids.length === 0) return '<p class="pc-hint">Este día no tiene ejercicios.</p>';
    const fillable = ids.some((id) => lastBefore(data, id, form.date, original?.id) && form.entries[id].some((set) => !hasData(set)));
    return `
      ${fillable ? `<button type="button" class="finish-early-btn se-fill-all" data-se-fill-all>${icon('copy')}Copiar todo de la última vez</button>` : ''}
      ${ids.map(exerciseHtml).join('')}`;
  };

  const html = `
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      <button type="button" class="ex-back" data-sheet-close aria-label="Salir sin guardar">${icon('close')}</button>
      <h2 id="sheet-title">${original ? 'Editar entreno' : 'Añadir entreno'}</h2>
      <button type="button" class="btn sheet-done" data-se-save>Listo</button>
    </div>
    ${original
      ? `<div class="se-day-head"><p class="se-day-name">${escapeHtml(original.day?.name ?? dayOf(original.dayId)?.name ?? '')}</p>
         <button type="button" class="icon-act" data-se-delete aria-label="Borrar entreno">${icon('trash')}</button></div>`
      : `<div class="se-days" role="group" aria-label="Entreno">${dayTabs()}</div>`}
    <div class="se-meta">
      <div class="field"><span>Fecha</span><div class="metric-seg se-when" role="group" aria-label="Fecha">${whenHtml()}</div></div>
      <label class="field se-minutes"><span>Duración</span>
        <div class="se-minutes-box"><input inputmode="numeric" data-se-minutes value="${escapeHtml(form.minutes)}" placeholder="–" aria-label="Duración en minutos" /><i>min</i></div>
      </label>
    </div>
    <div class="se-list">${listHtml()}</div>`;

  const save = (): void => {
    const logged = Object.values(form.entries).flat().filter(hasData).length;
    if (logged === 0) { showToast('Apunta alguna serie', 'Un entreno necesita al menos un peso o unas repeticiones'); return; }
    if (!form.date || form.date > today) { showToast('Revisa la fecha', 'No puede ser posterior a hoy'); return; }
    if (form.minutes.trim() && durationFrom(form.minutes) === undefined) { showToast('Revisa la duración', 'Entre 1 y 360 minutos'); return; }
    const entries = Object.fromEntries(Object.entries(form.entries).map(([id, sets]) =>
      [id, sets.map((set) => ({ ...set, weight: set.weight.trim(), reps: set.reps.trim(), done: hasData(set) }))]));
    const notes = Object.fromEntries(Object.entries(form.notes)
      .map(([id, text]) => [id, text.trim().slice(0, MAX_NOTE_LENGTH)] as const).filter(([id, text]) => text && id in entries));
    const durationSeconds = durationFrom(form.minutes);
    const target: Session = original ?? (() => {
      const day = dayOf(form.dayId)!;
      const session: Session = { id: crypto.randomUUID(), date: '', routineId, dayId: form.dayId, day: { name: day.name, color: day.color }, entries };
      data.sessions.push(session);
      return session;
    })();
    Object.assign(target, { entries, date: withDay(original?.date, form.date), edited: true });
    if (Object.keys(notes).length) target.notes = notes; else delete target.notes;
    if (durationSeconds) target.durationSeconds = durationSeconds; else delete target.durationSeconds;
    sortSessions(data);
    ctx.persist();
    ctx.rerender();
    closeSheet();
    showToast(original ? 'Entreno actualizado' : 'Entreno añadido',
      `${dayLabel(form.date, today)} · ${logged} ${logged === 1 ? 'serie' : 'series'}`, { color: color() });
  };

  const remove = async (): Promise<void> => {
    if (!original) return;
    const name = original.day?.name ?? dayOf(original.dayId)?.name ?? 'Entreno';
    if (!await askConfirm({ title: '¿Borrar este entreno?', detail: `${name} · ${dayLabel(localDate(new Date(original.date)), today)}`, action: 'Borrar' })) return;
    const index = data.sessions.indexOf(original);
    if (index < 0) return;
    data.sessions.splice(index, 1);
    ctx.persist();
    ctx.rerender();
    closeSheet();
    showToast('Entreno borrado', name, {
      icon: icon('trash'), color: color(),
      action: {
        label: 'Deshacer',
        onClick: () => {
          if (data.sessions.includes(original)) return;
          data.sessions.push(original);
          sortSessions(data);
          ctx.persist();
          ctx.rerender();
        },
      },
    });
  };

  openSheet(html, {
    draft: {
      isChanged: () => JSON.stringify(form) !== initial,
      detail: () => (original ? 'Los cambios no se guardarán. Para guardarlos, pulsa Listo.' : 'El entreno no se añadirá. Para guardarlo, pulsa Listo.'),
    },
    setup(body) {
      const list = body.querySelector<HTMLElement>('.se-list')!;
      const paint = (): void => {
        const value = color();
        const tone = paintFor(value);
        body.style.setProperty('--day', value);
        body.style.setProperty('--day-on', tone.on);
        body.style.setProperty('--day-from', tone.from);
      };
      paint();
      // Redraws the exercises (or one), keeping the focus on the control that was used.
      const redraw = (id?: string, focus?: string): void => {
        const block = id ? list.querySelector<HTMLElement>(`[data-se-block="${CSS.escape(id)}"]`) : null;
        if (block) block.outerHTML = exerciseHtml(id!); else list.innerHTML = listHtml();
        if (focus) list.querySelector<HTMLElement>(focus)?.focus();
      };
      const refreshWhen = (): void => { body.querySelector('.se-when')!.innerHTML = whenHtml(); };
      const setDate = (value: string): void => {
        if (!value || value > today) return;
        form.date = value;
        refreshWhen();
        redraw();  // «Última vez» depends on the date.
      };

      body.addEventListener('input', (event) => {
        const field = event.target as HTMLInputElement | HTMLTextAreaElement;
        if (field.dataset.seEx) {
          const id = field.dataset.seEx;
          const rows = form.entries[id];
          const index = Number(field.dataset.seSet);
          const set = rows?.[index];
          if (!set) return;
          const which = field.dataset.seField as 'weight' | 'reps';
          const clean = cleanNumber(field.value, which === 'weight');
          if (clean !== field.value) field.value = clean;
          set[which] = clean;
          // The rows below on the same side suggest this weight now.
          if (which === 'weight') {
            const step = rows.some((row) => row.side) ? 2 : 1;
            for (let next = index + step; next < rows.length; next += step) {
              const input = field.closest('.se-sets')?.querySelector<HTMLInputElement>(`[data-se-set="${next}"][data-se-field="weight"]`);
              if (input) input.placeholder = weightAbove(rows, next) || input.dataset.hint || 'kg';
            }
          }
          // Reps typed with no weight: the weight above, as sets usually repeat it.
          if (which === 'reps' && clean && !set.weight && !isTimed(data.exercises[id])) {
            const above = weightAbove(rows, index);
            if (above) {
              set.weight = above;
              const weight = field.parentElement?.querySelector<HTMLInputElement>('[data-se-field="weight"]');
              if (weight) weight.value = above;
            }
          }
          field.closest('.set')?.classList.toggle('done', hasData(set));
        } else if (field.hasAttribute('data-se-minutes')) {
          field.value = cleanNumber(field.value, false);
          form.minutes = field.value;
        } else if (field.dataset.seNote !== undefined) {
          form.notes[field.dataset.seNote] = field.value;
        }
      });
      body.addEventListener('change', (event) => {
        const field = event.target as HTMLInputElement;
        if (field.hasAttribute('data-se-date')) setDate(field.value);
      });
      body.addEventListener('focusout', (event) => {
        const field = event.target as HTMLTextAreaElement;
        const id = field.dataset?.seNote;
        if (id === undefined || form.notes[id]?.trim()) return;
        delete form.notes[id];
        field.hidden = true;
        const opener = field.closest('.se-ex')?.querySelector<HTMLElement>('[data-se-note-open]');
        if (opener) opener.hidden = false;
      });
      body.addEventListener('keydown', (event) => {
        if (event.key === 'Enter' && event.target instanceof HTMLInputElement) event.target.blur();
      });
      body.addEventListener('click', (event) => {
        const target = event.target as HTMLElement;
        const day = target.closest<HTMLElement>('[data-se-day]');
        const when = target.closest<HTMLElement>('[data-se-when]');
        const step = target.closest<HTMLElement>('[data-se-step]');
        const fill = target.closest<HTMLElement>('[data-se-fill]');
        const noteOpen = target.closest<HTMLElement>('[data-se-note-open]');
        if (day && day.dataset.seDay !== form.dayId) {
          byDay.set(form.dayId, { entries: form.entries, notes: form.notes });
          form.dayId = day.dataset.seDay!;
          const kept = byDay.get(form.dayId);
          form.entries = kept?.entries ?? freshEntries(data, routineId, form.dayId);
          form.notes = kept?.notes ?? {};
          body.querySelector('.se-days')!.innerHTML = dayTabs();
          paint();
          redraw(undefined);
          body.querySelector<HTMLElement>(`[data-se-day="${CSS.escape(form.dayId)}"]`)?.focus();
        } else if (when) {
          setDate(when.dataset.seWhen!);
          body.querySelector<HTMLElement>(`[data-se-when="${CSS.escape(form.date)}"]`)?.focus();
        } else if (step) {
          const id = step.dataset.seId!;
          if (resizeRows(form.entries[id], step.dataset.seStep === '1' ? 1 : -1, MAX_SETS_PER_EXERCISE)) {
            redraw(id, `[data-se-id="${CSS.escape(id)}"][data-se-step="${step.dataset.seStep}"]:not(:disabled)`);
          }
        } else if (fill) {
          const id = fill.dataset.seFill!;
          const last = lastBefore(data, id, form.date, original?.id);
          if (last) fillFromLast(form.entries[id], last.sets);
          redraw(undefined);
        } else if (target.closest('[data-se-fill-all]')) {
          let filled = 0;
          for (const id of Object.keys(form.entries)) {
            const last = lastBefore(data, id, form.date, original?.id);
            if (last) filled += fillFromLast(form.entries[id], last.sets);
          }
          redraw(undefined);
          showToast('Copiado de la última vez', `${filled} ${filled === 1 ? 'serie' : 'series'} · cambia lo que no cuadre`, { color: color() });
        } else if (noteOpen) {
          const field = noteOpen.closest('.se-ex')?.querySelector<HTMLTextAreaElement>('.ex-note');
          if (!field) return;
          noteOpen.hidden = true;
          field.hidden = false;
          form.notes[noteOpen.dataset.seNoteOpen!] ??= '';
          field.focus();
        } else if (target.closest('[data-se-delete]')) {
          void remove();
        } else if (target.closest('[data-se-save]')) {
          save();
        }
      });
    },
  });
}
