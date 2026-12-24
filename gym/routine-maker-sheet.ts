// The sheet where the app makes a day or a whole routine. A day: what to train, on a body to tap; how many exercises, or
// how long; and with what. Then the workout proposed, to change what does not fit. A routine: how many days, how long and
// with what; then its days, each one to open and change as a day alone. The rules are in routine-maker.ts.

import { icon } from '../shared/icons';
import { escapeHtml } from '../shared/html';
import { animate, EASE_IOS } from '../shared/motion';
import { createStore } from '../shared/storage';
import { showToast } from '../shared/toast';
import { BANK_GROUPS, bankIfLoaded, loadBank, type BankIndex } from './bank';
import { groupColor, groupStyle, paintBank, photoSlot, watchPhotos } from './bank-rows';
import { bankInfoBody, watchBankPhotos } from './bank-sheet';
import { findRoutine, suggestDay, type GymData } from './data';
import { bodySvg } from './muscle-map';
import { formatRestLabel } from './progress';
import { KITS, type Kit } from './routine-pool';
import {
  availableGroups, canSwap, countFor, knownExercises, makeRoutine, makeWorkout, MAX_EXERCISES, maxCount, minutesFor, presetOf,
  PRESETS, ROUTINE_DAYS, swapExercise, TIMES, titleOf, withCount, type Made, type Options,
} from './routine-maker';
import { about, colorOfDay, exercisesOf, kitHint, kitRadios, lowerList, makerHead, routineAskHtml, timeRadios, weekHtml, weekNamesHtml } from './routine-maker-views';
import { openSheet } from './sheet';

// What is being made, and what to do with it once the person takes it.
export type MakerGoal =
  | { kind: 'day'; routineId: string; keep(day: Made, bank: BankIndex): void }
  | { kind: 'routine'; keep(days: readonly Made[], bank: BankIndex): void };

// How much and with what rarely change from one time to the next: this phone remembers them. `count` is there once the
// person picks the number themselves; until then it is the one that fits in `minutes`. `days` is for a whole routine.
const choices = createStore<{ minutes: number; kit: Kit; count?: number; days?: number }>('gym-maker', { minutes: 40, kit: 'gym' });

const sumOf = ({ exercises, minutes }: Made): string => `${exercises.length} ${exercisesOf(exercises.length)} · ${about(minutes)}`;

// The muscle under the finger, or the closest one: the arms are thinner than a fingertip.
function muscleAt(svg: Element, x: number, y: number): string | undefined {
  for (const radius of [0, 5, 10, 16]) {
    for (let turn = 0; turn < (radius ? 8 : 1); turn++) {
      const angle = (turn * Math.PI) / 4;
      const shape = document.elementFromPoint(x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
      if (shape instanceof SVGElement && shape.dataset.muscle && svg.contains(shape)) return shape.dataset.muscle;
    }
  }
  return undefined;
}

type View = { kind: 'ask' } | { kind: 'week' } | { kind: 'plan' } | { kind: 'info'; bankId: string };

export function openMaker(data: GymData, goal: MakerGoal): void {
  const isRoutine = goal.kind === 'routine';
  const saved = choices.load();
  let minutes: number = TIMES.find((time) => time === saved.minutes) ?? 40;
  let kit: Kit = saved.kit in KITS ? saved.kit : 'gym';
  let byHand: number | undefined = Number.isInteger(saved.count) ? saved.count : undefined;
  // What was tapped, kept even while the equipment cannot train it: changing the equipment back brings it back.
  let wanted: string[] = [];
  let bank: BankIndex | undefined = bankIfLoaded();
  let daysWanted: number = ROUTINE_DAYS.find((days) => days === saved.days) ?? 3;
  // The days proposed, one alone when that is what is being made, and the one on screen.
  let days: Made[] = [];
  let at = 0;
  let view: View = { kind: 'ask' };
  let photos: IntersectionObserver | undefined;
  let planScroll = 0;
  let weekScroll = 0;
  let body!: HTMLElement;

  const chosen = (): string[] => { const can = availableGroups(kit); return wanted.filter((group) => can.includes(group)); };
  // With nothing chosen yet, as for the whole body.
  const amount = (): { count: number; max: number; minutes: number } => {
    const groups = chosen().length ? chosen() : availableGroups(kit);
    const max = maxCount(groups, kit);
    const count = Math.max(1, Math.min(byHand ?? countFor(groups, kit, minutes), max));
    return { count, max, minutes: minutesFor(groups, kit, count) };
  };
  const options = (avoid?: ReadonlySet<string>): Options => ({ random: Math.random, ...knownExercises(data, bank!), avoid });
  const scroller = (): HTMLElement | null => body.querySelector<HTMLElement>('.bb-scroll');

  // ---- Views ----

  const stepsHtml = (inside: string): string => `
    <div class="rm-steps" role="group" aria-label="Número de ejercicios">
      <button type="button" class="ex-step" data-rm-step="-1" aria-label="Un ejercicio menos">−</button>
      <output class="rm-count" aria-live="polite">${inside}</output>
      <button type="button" class="ex-step" data-rm-step="1" aria-label="Un ejercicio más">+</button>
    </div>`;

  const askHtml = (): string => `
    ${makerHead('¿Qué entrenas?')}
    <div class="bb-scroll">
      <div class="rm-body">
        ${bodySvg([])}
        <div class="rm-chosen" aria-live="polite"></div>
      </div>
      <div class="rm-presets" role="group" aria-label="Combinaciones">
        ${PRESETS.map(({ label }) => `<button type="button" class="rm-preset" data-rm-preset="${escapeHtml(label)}">${escapeHtml(label)}</button>`).join('')}
      </div>
      <details class="rm-muscles">
        <summary>Elegir de una lista${icon('chevron')}</summary>
        <div class="rm-chips" role="group" aria-label="Músculos">
          ${BANK_GROUPS.map((group) => `<button type="button" class="ex-group" style="${groupStyle(group)}" data-rm-group="${escapeHtml(group)}">${escapeHtml(group)}</button>`).join('')}
        </div>
      </details>
      <div class="rm-amount">
        ${stepsHtml('')}
        ${timeRadios('aria-label="Según el tiempo que tengas"')}
      </div>
      <div class="bb-label"><h3 id="rm-kit">¿Con qué?</h3></div>
      ${kitRadios('aria-labelledby="rm-kit"')}
      <p class="rm-hint" aria-live="polite"></p>
    </div>
    <div class="rm-foot"><button type="button" class="btn-finish" data-rm="make"></button></div>`;

  function chosenHtml(groups: readonly string[]): string {
    if (!groups.length) return '<p>Toca los músculos que quieras trabajar.</p>';
    const inOrder = BANK_GROUPS.filter((group) => groups.includes(group));
    return `<ul>${inOrder.map((group) => `<li style="${groupStyle(group)}">${escapeHtml(group === 'Aductores y abductores' ? 'Aductores' : group)}</li>`).join('')}</ul>
      <button type="button" class="rm-clear" data-rm="clear">Quitar</button>`;
  }

  function markRadios(chosen: Record<string, string>): void {
    for (const [name, value] of Object.entries(chosen)) {
      const chips = [...body.querySelectorAll<HTMLElement>(`[data-rm-${name}]`)];
      const on = chips.findIndex((chip) => chip.getAttribute(`data-rm-${name}`) === value);
      chips.forEach((chip, index) => {
        chip.setAttribute('aria-checked', String(index === on));
        chip.tabIndex = index === Math.max(on, 0) ? 0 : -1;
      });
    }
  }

  function refreshRoutineAsk(): void {
    markRadios({ days: String(daysWanted), time: String(minutes), kit });
    body.querySelector('.rm-hint')!.textContent = kitHint(kit);
    body.querySelector('.rm-week')!.innerHTML = weekNamesHtml(daysWanted, kit);
    const go = body.querySelector<HTMLButtonElement>('[data-rm="make"]')!;
    go.disabled = false;
    go.textContent = 'Ver propuesta';
  }

  // Marks what is chosen, in place, so everything keeps its focus and its transition.
  function refreshAsk(): void {
    if (isRoutine) { refreshRoutineAsk(); return; }
    const can = availableGroups(kit);
    const now = chosen();
    body.querySelectorAll<SVGElement>('.rm-body [data-muscle]').forEach((shape) => {
      // Each muscle in the colour it has all over the bank, so two side by side are told apart.
      shape.style.setProperty('--g', groupColor(shape.dataset.muscle!));
      shape.classList.toggle('is-main', now.includes(shape.dataset.muscle!));
      shape.classList.toggle('is-off', !can.includes(shape.dataset.muscle!));
    });
    const list = body.querySelector<HTMLElement>('.rm-chosen')!;
    const text = chosenHtml(now);
    if (list.innerHTML !== text) list.innerHTML = text;
    list.classList.toggle('is-many', now.length > 6);
    body.querySelectorAll<HTMLButtonElement>('[data-rm-group]').forEach((chip) => {
      chip.disabled = !can.includes(chip.dataset.rmGroup!);
      chip.setAttribute('aria-pressed', String(now.includes(chip.dataset.rmGroup!)));
    });
    const preset = presetOf(wanted);
    body.querySelectorAll<HTMLButtonElement>('[data-rm-preset]').forEach((button) => {
      const { label, groups } = PRESETS.find((item) => item.label === button.dataset.rmPreset)!;
      button.disabled = !groups.some((group) => can.includes(group));
      button.setAttribute('aria-pressed', String(label === preset && !button.disabled));
    });
    // A number picked by hand is no longer any of the times.
    markRadios({ time: byHand === undefined ? String(minutes) : '', kit });
    const { count, max, minutes: time } = amount();
    body.querySelector('.rm-count')!.innerHTML = `<b>${count} ${exercisesOf(count)}</b><small>${about(time)}${count === max && max < MAX_EXERCISES ? ' · no hay más' : ''}</small>`;
    refreshSteps(count, max);
    const lost = can.length < BANK_GROUPS.length ? ' Lo que sale apagado necesita más material.' : '';
    body.querySelector('.rm-hint')!.textContent = KITS[kit].hint + lost;
    const go = body.querySelector<HTMLButtonElement>('[data-rm="make"]')!;
    go.disabled = !now.length;
    go.textContent = now.length ? 'Ver propuesta' : 'Elige qué entrenar';
  }

  function refreshSteps(count: number, max: number): void {
    body.querySelector<HTMLButtonElement>('[data-rm-step="-1"]')!.disabled = count <= 1;
    body.querySelector<HTMLButtonElement>('[data-rm-step="1"]')!.disabled = count >= max;
  }

  const rowHtml = (index: number): string => {
    const { bankId, sets, reps, restSeconds } = days[at].exercises[index];
    const exercise = bank!.byId.get(bankId)!;
    const name = escapeHtml(exercise.name);
    return `
      <li class="rm-row">
        <button type="button" class="bb-row" data-rm-open="${escapeHtml(bankId)}" aria-label="${name}, ${sets} series de ${escapeHtml(reps)}. Ver técnica">
          ${photoSlot(exercise, 'bb-photo')}
          <span class="bb-text"><b>${name}</b><small>${sets} × ${escapeHtml(reps)} · descanso ${formatRestLabel(restSeconds)}</small></span>
        </button>
        <button type="button" class="icon-act" data-rm-swap="${index}" aria-label="Cambiar ${name} por otro" title="Cambiar por otro"${canSwap(days[at], index, options().hidden) ? '' : ' disabled'}>${icon('swap')}</button>
      </li>`;
  };

  function planHtml(): string {
    const made = days[at];
    const { exercises, missing } = made;
    const count = exercises.length;
    const trained = [...new Set(exercises.map(({ group }) => group))];
    return `
      ${isRoutine ? makerHead(`Día ${at + 1} de ${days.length}`, 'Volver a la rutina') : makerHead('Tu día', 'Volver a elegir')}
      <div class="bb-scroll">
        <section class="rm-card" aria-labelledby="rm-name">
          <div><h3 id="rm-name">${escapeHtml(titleOf(made))}</h3><p>${sumOf(made)}</p></div>
          ${bodySvg(trained)}
          ${stepsHtml(`<b>${count}</b><span class="sr-only"> ${exercisesOf(count)}</span>`)}
        </section>
        ${missing.length ? `<p class="rm-hint">Con ${count} ${exercisesOf(count)} se queda${missing.length > 1 ? 'n' : ''} fuera ${escapeHtml(lowerList(missing))}.</p>` : ''}
        <ol class="rm-list" aria-label="Ejercicios">${exercises.map((_, index) => rowHtml(index)).join('')}</ol>
        <button type="button" class="btn rm-again" data-rm="again">${icon('restart')} Otra propuesta</button>
      </div>
      <div class="rm-foot">
        ${isRoutine ? '<button type="button" class="btn-finish" data-rm="back">Listo</button>'
          : `<button type="button" class="btn-finish" data-rm="keep">Añadir a ${escapeHtml(findRoutine(data, goal.routineId)?.name ?? 'la rutina')}</button>`}
      </div>`;
  }

  // Each day in the colour it will have; what is about the whole routine, in none.
  function paint(): void {
    if (goal.kind === 'day') paintBank(body, suggestDay(data, goal.routineId).color);
    else if (view.kind === 'plan' || view.kind === 'info') paintBank(body, colorOfDay(at));
    else for (const name of ['--day', '--day-from', '--day-to', '--day-on']) body.style.setProperty(name, name === '--day-on' ? 'var(--bg)' : 'var(--text)');
  }

  function show(direction?: 'forward' | 'back'): void {
    photos?.disconnect();
    const exercise = view.kind === 'info' ? bank?.byId.get(view.bankId) : undefined;
    paint();
    body.innerHTML = exercise ? `${makerHead(exercise.name, 'Volver a la propuesta')}<div class="bb-scroll">${bankInfoBody(exercise)}</div>`
      : view.kind === 'plan' ? planHtml() : view.kind === 'week' ? weekHtml(days, bank!) : isRoutine ? routineAskHtml() : askHtml();
    body.classList.toggle('is-info', view.kind === 'info');
    if (view.kind === 'ask') refreshAsk();
    if (view.kind === 'plan' || view.kind === 'week') photos = watchPhotos(body, scroller(), bank);
    if (view.kind === 'plan') {
      const { exercises, request } = days[at];
      refreshSteps(exercises.length, maxCount(request.groups, request.kit, options().hidden));
    }
    if (direction) {
      const x = direction === 'forward' ? 40 : -40;
      animate(body, [{ opacity: 0, transform: `translateX(${x}px)` }, { opacity: 1, transform: 'none' }], { duration: 380, easing: EASE_IOS });
      body.querySelector<HTMLElement>('.ex-back, .sheet-x')?.focus({ preventScroll: true });
    }
  }

  // ---- What the buttons do ----

  async function make(button: HTMLButtonElement): Promise<void> {
    if (!bank) {
      button.disabled = true;
      button.textContent = 'Cargando ejercicios…';
      try {
        bank = await loadBank();
      } catch {
        if (!body.isConnected) return;
        refreshAsk();
        showToast('Sin conexión', 'La primera vez hace falta para cargar los ejercicios.', { icon: icon('close'), color: '#d6422b' });
        return;
      }
      // Closed, or moved on, meanwhile.
      if (!body.isConnected || view.kind !== 'ask') return;
    }
    remember();
    // The whole wish, not only what this equipment can train: a leg day without calves is still called one.
    days = isRoutine ? makeRoutine({ days: daysWanted, minutes, kit }, bank, options())
      : [makeWorkout({ groups: wanted, count: amount().count, kit }, bank, options())].filter(({ exercises }) => exercises.length);
    at = 0;
    if (!days.length) {
      refreshAsk();
      showToast('No hay ejercicios', isRoutine ? 'Los tienes todos ocultos.' : 'Tienes ocultos todos los de ese músculo.', { icon: icon('close'), color: '#d6422b' });
      return;
    }
    view = { kind: isRoutine ? 'week' : 'plan' };
    show('forward');
  }

  function remember(): void {
    choices.save({ minutes, kit, days: daysWanted, ...(byHand !== undefined && { count: byHand }) });
  }

  // Draws the proposal again where it was, with the focus still on the button tapped; the rows in `fresh` come in.
  function redraw(focus: string, fresh: (bankId: string) => boolean): void {
    const top = scroller()?.scrollTop ?? 0;
    show();
    scroller()?.scrollTo({ top });
    const ids = view.kind === 'week' ? days.map(({ exercises }) => exercises[0].bankId) : days[at].exercises.map(({ bankId }) => bankId);
    let delay = 0;
    ids.forEach((bankId, index) => {
      if (!fresh(bankId)) return;
      const row = body.querySelectorAll('.rm-row, [data-rm-day]')[index];
      animate(row, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay, fill: 'backwards' });
      delay += 30;
    });
    const button = body.querySelector<HTMLButtonElement>(focus);
    (button?.disabled ? button.parentElement!.querySelector<HTMLElement>('button:not(:disabled)') : button)?.focus({ preventScroll: true });
  }

  const idsOf = (some: readonly Made[]): Set<string> => new Set(some.flatMap(({ exercises }) => exercises.map(({ bankId }) => bankId)));

  // Another whole routine, or another day; inside a routine, not with what the other days have.
  function again(): void {
    if (view.kind === 'week') days = makeRoutine({ days: daysWanted, minutes, kit }, bank!, options(idsOf(days)));
    else days[at] = makeWorkout(days[at].request, bank!, options(idsOf(days)));
    redraw('[data-rm="again"]', () => true);
  }

  // The number, before the proposal or on it: there, the exercises already seen stay.
  function step(by: number): void {
    if (view.kind === 'ask') {
      byHand = amount().count + by;
      refreshAsk();
      return;
    }
    const before = idsOf([days[at]]);
    const count = days[at].exercises.length + by;
    days[at] = withCount(days[at], count, bank!, options());
    // How many a day alone has is remembered; inside a routine it is only about that day.
    if (!isRoutine) { byHand = count; remember(); }
    redraw(`[data-rm-step="${by}"]`, (bankId) => !before.has(bankId));
  }

  function swap(index: number): void {
    const next = swapExercise(days[at], index, bank!, options());
    if (!next) return;
    days[at] = next;
    const row = body.querySelectorAll<HTMLElement>('.rm-row')[index];
    row.outerHTML = rowHtml(index);
    const fresh = body.querySelectorAll<HTMLElement>('.rm-row')[index];
    animate(fresh.querySelector('.bb-row')!, [{ opacity: 0, transform: 'translateX(12px)' }, { opacity: 1, transform: 'none' }], { duration: 220 });
    fresh.querySelector<HTMLElement>('[data-rm-swap]')?.focus({ preventScroll: true });
    body.querySelector('.rm-card p')!.textContent = sumOf(next);
    photos?.disconnect();
    photos = watchPhotos(body, scroller(), bank);
  }

  function keep(): void {
    if (goal.kind === 'routine') goal.keep(days, bank!); else goal.keep(days[0], bank!);
  }

  // From an exercise to its day, from a day to the routine it is in, and from what was proposed to what was asked.
  function back(): void {
    const from = view.kind === 'info' ? view.bankId : undefined;
    const isDayDone = view.kind === 'plan' && isRoutine;
    view = { kind: from ? 'plan' : isDayDone ? 'week' : 'ask' };
    show('back');
    if (from) {
      scroller()?.scrollTo({ top: planScroll });
      body.querySelector<HTMLElement>(`[data-rm-open="${CSS.escape(from)}"]`)?.focus({ preventScroll: true });
    } else if (isDayDone) {
      scroller()?.scrollTo({ top: weekScroll });
      body.querySelector<HTMLElement>(`[data-rm-day="${at}"]`)?.focus({ preventScroll: true });
    }
  }

  // What the equipment cannot train is not on screen as chosen, so it does not come along with a new choice.
  function toggle(muscle: string): void {
    const now = chosen();
    wanted = now.includes(muscle) ? now.filter((group) => group !== muscle) : [...now, muscle];
    refreshAsk();
  }

  openSheet('', {
    initialFocus: () => null,
    returnFocus: () => document.querySelector<HTMLElement>(isRoutine ? '[data-action="rt-new"], [data-action="rt-make"]' : '[data-action="rt-add-day"]'),
    onClose: () => photos?.disconnect(),
    setup(element) {
      body = element;
      body.classList.add('is-pinned', 'is-maker');
      show();
      // Ready by the time the muscles are chosen; without connection it is tried again on «Ver propuesta».
      if (!bank) void loadBank().then((index) => { bank ??= index; }, () => {});
      watchBankPhotos(body);

      body.addEventListener('click', (event) => {
        const svg = (event.target as Element).closest('.rm-body .muscle-body');
        if (svg) {
          const muscle = muscleAt(svg, event.clientX, event.clientY);
          if (muscle && availableGroups(kit).includes(muscle)) toggle(muscle);
          return;
        }
        const button = (event.target as HTMLElement).closest<HTMLButtonElement>('button');
        if (!button) return;
        const { rm, rmPreset, rmGroup, rmDays, rmTime, rmKit, rmStep, rmSwap, rmOpen, rmDay } = button.dataset;
        if (rmPreset) {
          wanted = presetOf(wanted) === rmPreset ? [] : [...PRESETS.find(({ label }) => label === rmPreset)!.groups];
          refreshAsk();
        } else if (rmGroup) {
          toggle(rmGroup);
        } else if (rmDays) {
          daysWanted = Number(rmDays);
          refreshAsk();
        } else if (rmTime) {
          minutes = Number(rmTime);
          if (!isRoutine) byHand = undefined;
          refreshAsk();
        } else if (rmKit) {
          kit = rmKit as Kit;
          refreshAsk();
        } else if (rmStep) {
          step(Number(rmStep));
        } else if (rmSwap) {
          swap(Number(rmSwap));
        } else if (rmDay) {
          weekScroll = scroller()?.scrollTop ?? 0;
          at = Number(rmDay);
          view = { kind: 'plan' };
          show('forward');
        } else if (rmOpen) {
          planScroll = scroller()?.scrollTop ?? 0;
          view = { kind: 'info', bankId: rmOpen };
          show('forward');
        } else if (rm === 'back') {
          back();
        } else if (rm === 'clear') {
          wanted = [];
          refreshAsk();
          body.querySelector<HTMLElement>('[data-rm-preset]:not(:disabled)')?.focus({ preventScroll: true });
        } else if (rm === 'make') {
          void make(button);
        } else if (rm === 'again') {
          again();
        } else if (rm === 'keep') {
          keep();
        }
      });

      // Arrow keys move through the days, the times and the equipment, as in a native radio group.
      body.addEventListener('keydown', (event) => {
        const chip = (event.target as HTMLElement).closest<HTMLElement>('.is-maker [role="radio"]');
        const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
        if (!chip || !step) return;
        event.preventDefault();
        const all = [...chip.parentElement!.querySelectorAll<HTMLElement>('[role="radio"]')];
        const next = all[(all.indexOf(chip) + step + all.length) % all.length];
        next.click();
        next.focus();
      });
    },
  });
}
