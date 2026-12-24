// The sheet of «Crear automáticamente» (Rutinas): what to train, on a body to tap; how many exercises, or how long; and
// with what. Then the workout proposed, to change what does not fit and keep it as a routine or as one more day of the
// active one. The rules are in routine-maker.ts.

import { icon } from '../shared/icons';
import { escapeHtml } from '../shared/html';
import { animate, EASE_IOS } from '../shared/motion';
import { createStore } from '../shared/storage';
import { showToast } from '../shared/toast';
import { BANK_GROUPS, bankIfLoaded, loadBank, type BankIndex } from './bank';
import { groupColor, groupStyle, paintBank, photoSlot, watchPhotos } from './bank-rows';
import { bankInfoBody, watchBankPhotos } from './bank-sheet';
import { activeRoutine, isBlankStart, suggestDay, type GymData, type Routine } from './data';
import { bodySvg } from './muscle-map';
import { formatRestLabel } from './progress';
import { KITS, type Kit } from './routine-pool';
import {
  availableGroups, canSwap, countFor, keepAsDay, keepAsRoutine, knownExercises, makeWorkout, MAX_EXERCISES, maxCount, minutesFor, presetOf,
  PRESETS, swapExercise, TIMES, titleOf, withCount, type Made, type Options,
} from './routine-maker';
import { closeSheet, openSheet } from './sheet';

export interface MakerContext {
  data: GymData;
  persist(): void;
  rerender(animate?: boolean): void;
  // The person taps «Activar» in the notice of the routine just created.
  activate(routine: Routine): void;
}

// How much and with what rarely change from one day to the next: this phone remembers them. `count` is there once the
// person picks the number themselves; until then it is the one that fits in `minutes`.
const choices = createStore<{ minutes: number; kit: Kit; count?: number }>('gym-maker', { minutes: 40, kit: 'gym' });

// A guess, so in round numbers.
const about = (minutes: number): string => `unos ${Math.max(5, Math.round(minutes / 5) * 5)} min`;
const exercisesOf = (count: number): string => (count === 1 ? 'ejercicio' : 'ejercicios');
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

const lowerList = (groups: readonly string[]): string => {
  const names = groups.map((group) => group.toLowerCase());
  return names.length > 1 ? `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}` : names.join('');
};

type View = { kind: 'ask' } | { kind: 'plan' } | { kind: 'info'; bankId: string };

export function openRoutineMaker(ctx: MakerContext): void {
  const { data } = ctx;
  const saved = choices.load();
  let minutes: number = TIMES.find((time) => time === saved.minutes) ?? 40;
  let kit: Kit = saved.kit in KITS ? saved.kit : 'gym';
  let byHand: number | undefined = Number.isInteger(saved.count) ? saved.count : undefined;
  // What was tapped, kept even while the equipment cannot train it: changing the equipment back brings it back.
  let wanted: string[] = [];
  let bank: BankIndex | undefined = bankIfLoaded();
  let made: Made | undefined;
  let view: View = { kind: 'ask' };
  let photos: IntersectionObserver | undefined;
  let planScroll = 0;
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

  const head = (title: string, back?: string): string => `
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      ${back ? `<button type="button" class="ex-back" data-rm="back" aria-label="${back}">${icon('back')}</button>` : ''}
      <div class="ex-titles"><h2 id="sheet-title">${escapeHtml(title)}</h2></div>
      <button type="button" class="sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
    </div>`;

  const radios = (name: string, label: string, items: { value: string; text: string }[]): string => `
    <div class="ex-chips" role="radiogroup" ${label}>
      ${items.map((item) => `<button type="button" class="ex-chip" role="radio" data-rm-${name}="${item.value}">${item.text}</button>`).join('')}
    </div>`;

  const stepsHtml = (inside: string): string => `
    <div class="rm-steps" role="group" aria-label="Número de ejercicios">
      <button type="button" class="ex-step" data-rm-step="-1" aria-label="Un ejercicio menos">−</button>
      <output class="rm-count" aria-live="polite">${inside}</output>
      <button type="button" class="ex-step" data-rm-step="1" aria-label="Un ejercicio más">+</button>
    </div>`;

  const askHtml = (): string => `
    ${head('¿Qué entrenas?')}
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
        ${radios('time', 'aria-label="Según el tiempo que tengas"', TIMES.map((time) => ({ value: String(time), text: `${time} min` })))}
      </div>
      <div class="bb-label"><h3 id="rm-kit">¿Con qué?</h3></div>
      ${radios('kit', 'aria-labelledby="rm-kit"', (Object.keys(KITS) as Kit[]).map((value) => ({ value, text: KITS[value].label })))}
      <p class="rm-hint" aria-live="polite"></p>
    </div>
    <div class="rm-foot"><button type="button" class="btn-finish" data-rm="make"></button></div>`;

  function chosenHtml(groups: readonly string[]): string {
    if (!groups.length) return '<p>Toca los músculos que quieras trabajar.</p>';
    const inOrder = BANK_GROUPS.filter((group) => groups.includes(group));
    return `<ul>${inOrder.map((group) => `<li style="${groupStyle(group)}">${escapeHtml(group === 'Aductores y abductores' ? 'Aductores' : group)}</li>`).join('')}</ul>
      <button type="button" class="rm-clear" data-rm="clear">Quitar</button>`;
  }

  // Marks what is chosen, in place, so everything keeps its focus and its transition.
  function refreshAsk(): void {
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
    for (const [name, value] of [['time', byHand === undefined ? String(minutes) : ''], ['kit', kit]] as const) {
      const chips = [...body.querySelectorAll<HTMLElement>(`[data-rm-${name}]`)];
      const on = chips.findIndex((chip) => chip.getAttribute(`data-rm-${name}`) === value);
      chips.forEach((chip, at) => {
        chip.setAttribute('aria-checked', String(at === on));
        chip.tabIndex = at === Math.max(on, 0) ? 0 : -1;
      });
    }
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
    const { bankId, sets, reps, restSeconds } = made!.exercises[index];
    const exercise = bank!.byId.get(bankId)!;
    const name = escapeHtml(exercise.name);
    return `
      <li class="rm-row">
        <button type="button" class="bb-row" data-rm-open="${escapeHtml(bankId)}" aria-label="${name}, ${sets} series de ${escapeHtml(reps)}. Ver técnica">
          ${photoSlot(exercise, 'bb-photo')}
          <span class="bb-text"><b>${name}</b><small>${sets} × ${escapeHtml(reps)} · descanso ${formatRestLabel(restSeconds)}</small></span>
        </button>
        <button type="button" class="icon-act" data-rm-swap="${index}" aria-label="Cambiar ${name} por otro" title="Cambiar por otro"${canSwap(made!, index, options().hidden) ? '' : ' disabled'}>${icon('swap')}</button>
      </li>`;
  };

  function planHtml(): string {
    const { exercises, missing } = made!;
    const count = exercises.length;
    const trained = [...new Set(exercises.map(({ group }) => group))];
    return `
      ${head('Tu entreno', 'Volver a elegir')}
      <div class="bb-scroll">
        <section class="rm-card" aria-labelledby="rm-name">
          <div><h3 id="rm-name">${escapeHtml(titleOf(made!))}</h3><p>${sumOf(made!)}</p></div>
          ${bodySvg(trained)}
          ${stepsHtml(`<b>${count}</b><span class="sr-only"> ${exercisesOf(count)}</span>`)}
        </section>
        ${missing.length ? `<p class="rm-hint">Con ${count} ${exercisesOf(count)} se queda${missing.length > 1 ? 'n' : ''} fuera ${escapeHtml(lowerList(missing))}.</p>` : ''}
        <ol class="rm-list" aria-label="Ejercicios">${exercises.map((_, index) => rowHtml(index)).join('')}</ol>
        <button type="button" class="btn rm-again" data-rm="again">${icon('restart')} Otra propuesta</button>
      </div>
      <div class="rm-foot">
        ${isBlankStart(data) ? '' : '<button type="button" class="btn rm-day" data-rm="day">Añadir a mi rutina</button>'}
        <button type="button" class="btn-finish" data-rm="routine">Crear rutina</button>
      </div>`;
  }

  function show(direction?: 'forward' | 'back'): void {
    photos?.disconnect();
    const exercise = view.kind === 'info' ? bank?.byId.get(view.bankId) : undefined;
    body.innerHTML = exercise ? `${head(exercise.name, 'Volver a la propuesta')}<div class="bb-scroll">${bankInfoBody(exercise)}</div>`
      : view.kind === 'plan' ? planHtml() : askHtml();
    body.classList.toggle('is-info', view.kind === 'info');
    if (view.kind === 'ask') refreshAsk();
    if (view.kind === 'plan') {
      photos = watchPhotos(body, scroller(), bank);
      refreshSteps(made!.exercises.length, maxCount(made!.request.groups, made!.request.kit, options().hidden));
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
    choices.save({ minutes, kit, ...(byHand !== undefined && { count: byHand }) });
    // The whole wish, not only what this equipment can train: a leg day without calves is still called one.
    made = makeWorkout({ groups: wanted, count: amount().count, kit }, bank, options());
    if (!made.exercises.length) {
      refreshAsk();
      showToast('No hay ejercicios', 'Tienes ocultos todos los de ese músculo.', { icon: icon('close'), color: '#d6422b' });
      return;
    }
    view = { kind: 'plan' };
    show('forward');
  }

  // Draws the proposal again where it was, with the focus still on the button tapped; the rows in `fresh` come in.
  function redraw(focus: string, fresh: (bankId: string) => boolean): void {
    const top = scroller()?.scrollTop ?? 0;
    show();
    scroller()?.scrollTo({ top });
    let delay = 0;
    made!.exercises.forEach(({ bankId }, at) => {
      if (!fresh(bankId)) return;
      const row = body.querySelectorAll('.rm-row')[at];
      animate(row, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, delay, fill: 'backwards' });
      delay += 30;
    });
    const button = body.querySelector<HTMLButtonElement>(focus);
    (button?.disabled ? button.parentElement!.querySelector<HTMLElement>('button:not(:disabled)') : button)?.focus({ preventScroll: true });
  }

  function again(): void {
    made = makeWorkout(made!.request, bank!, options(new Set(made!.exercises.map(({ bankId }) => bankId))));
    redraw('[data-rm="again"]', () => true);
  }

  // The number, before the proposal or on it: there, the exercises already seen stay.
  function step(by: number): void {
    if (view.kind === 'ask') {
      byHand = amount().count + by;
      refreshAsk();
      return;
    }
    const before = new Set(made!.exercises.map(({ bankId }) => bankId));
    byHand = made!.exercises.length + by;
    made = withCount(made!, byHand, bank!, options());
    choices.save({ minutes, kit, count: byHand });
    redraw(`[data-rm-step="${by}"]`, (bankId) => !before.has(bankId));
  }

  function swap(index: number): void {
    const next = swapExercise(made!, index, bank!, options());
    if (!next) return;
    made = next;
    const row = body.querySelectorAll<HTMLElement>('.rm-row')[index];
    row.outerHTML = rowHtml(index);
    const fresh = body.querySelectorAll<HTMLElement>('.rm-row')[index];
    animate(fresh.querySelector('.bb-row')!, [{ opacity: 0, transform: 'translateX(12px)' }, { opacity: 1, transform: 'none' }], { duration: 220 });
    fresh.querySelector<HTMLElement>('[data-rm-swap]')?.focus({ preventScroll: true });
    body.querySelector('.rm-card p')!.textContent = sumOf(next);
    photos?.disconnect();
    photos = watchPhotos(body, scroller(), bank);
  }

  function keep(as: 'day' | 'routine'): void {
    const first = isBlankStart(data);
    if (as === 'day') {
      const day = keepAsDay(data, made!, bank!);
      ctx.persist();
      closeSheet();
      ctx.rerender();
      showToast('Día añadido', `${day.name}, en ${activeRoutine(data).name}`, { color: day.color });
      return;
    }
    const routine = keepAsRoutine(data, made!, bank!);
    ctx.persist();
    closeSheet();
    ctx.rerender();
    showToast('Rutina creada', routine.name, {
      color: routine.days[0].color,
      ...(!first && { action: { label: 'Activar', onClick: () => ctx.activate(routine) } }),
    });
  }

  // What the equipment cannot train is not on screen as chosen, so it does not come along with a new choice.
  function toggle(muscle: string): void {
    const now = chosen();
    wanted = now.includes(muscle) ? now.filter((group) => group !== muscle) : [...now, muscle];
    refreshAsk();
  }

  openSheet('', {
    initialFocus: () => null,
    returnFocus: () => document.querySelector<HTMLElement>('[data-action="rt-make"]'),
    onClose: () => photos?.disconnect(),
    setup(element) {
      body = element;
      body.classList.add('is-pinned', 'is-maker');
      // The colour its day will have.
      paintBank(body, suggestDay(data, activeRoutine(data).id).color);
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
        const { rm, rmPreset, rmGroup, rmTime, rmKit, rmStep, rmSwap, rmOpen } = button.dataset;
        if (rmPreset) {
          wanted = presetOf(wanted) === rmPreset ? [] : [...PRESETS.find(({ label }) => label === rmPreset)!.groups];
          refreshAsk();
        } else if (rmGroup) {
          toggle(rmGroup);
        } else if (rmTime) {
          minutes = Number(rmTime);
          byHand = undefined;
          refreshAsk();
        } else if (rmKit) {
          kit = rmKit as Kit;
          refreshAsk();
        } else if (rmStep) {
          step(Number(rmStep));
        } else if (rmSwap) {
          swap(Number(rmSwap));
        } else if (rmOpen) {
          planScroll = scroller()?.scrollTop ?? 0;
          view = { kind: 'info', bankId: rmOpen };
          show('forward');
        } else if (rm === 'back') {
          const from = view.kind === 'info' ? view.bankId : undefined;
          view = { kind: from ? 'plan' : 'ask' };
          show('back');
          if (from) {
            scroller()?.scrollTo({ top: planScroll });
            body.querySelector<HTMLElement>(`[data-rm-open="${CSS.escape(from)}"]`)?.focus({ preventScroll: true });
          }
        } else if (rm === 'clear') {
          wanted = [];
          refreshAsk();
          body.querySelector<HTMLElement>('[data-rm-preset]:not(:disabled)')?.focus({ preventScroll: true });
        } else if (rm === 'make') {
          void make(button);
        } else if (rm === 'again') {
          again();
        } else if (rm === 'day' || rm === 'routine') {
          keep(rm);
        }
      });

      // Arrow keys move through the times and the equipment, as in a native radio group.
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
