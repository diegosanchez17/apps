// Diario: past trips as a journal, and the diary sections of each trip (photos, spending, memories, rating).
import { icon, type IconName } from '../../shared/icons';
import { navigate as transition } from '../../shared/motion';
import { dayCount, formatRange, formatShort, todayIso, yearOf } from '../data/dates';
import * as repo from '../data/repo';
import type { Expense, Trip } from '../data/types';
import { openFormSheet, type Field } from '../ui/form';
import { confirmDelete } from '../ui/sheet';
import {
  cover, emptyState, esc, flags, isSmallView, money, on, photoTile, setSmallView, starsView, topbar, tripDates, tripDestinations, zoomButton,
} from './common';
import { bindTripDocuments, tripDocumentsSection } from './documents';

const EXPENSE_CATEGORIES = ['Transporte', 'Alojamiento', 'Comida', 'Actividades', 'Compras', 'Otros'];

export function spent(tripId: string): number {
  return repo.state().expenses.filter((e) => e.tripId === tripId).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
}

function expenseFields(trip: Trip): Field[] {
  return [
    { key: 'concept', label: 'Concepto', type: 'text', required: true, placeholder: 'Vuelos' },
    { key: 'amount', label: 'Importe', type: 'number', required: true, half: true },
    { key: 'category', label: 'Categoría', type: 'select', half: true, options: EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c })) },
    { key: 'date', label: 'Fecha', type: 'date', dates: () => {
      // Opens on the trip unless it is happening now.
      const today = todayIso();
      const during = (!trip.startDate || today >= trip.startDate) && (!trip.endDate || today <= trip.endDate);
      return { min: trip.startDate, max: trip.endDate, open: during ? undefined : trip.startDate };
    } },
  ];
}

function openExpenseForm(trip: Trip, expense?: Expense): void {
  if (!expense) {
    openFormSheet({
      title: 'Nuevo gasto',
      fields: expenseFields(trip),
      values: { category: 'Otros' },
      createLabel: 'Añadir',
      onCreate: async (values) => {
        await repo.create('expenses', {
          tripId: trip.id, concept: String(values.concept).trim(), amount: Number(values.amount) || 0,
          category: String(values.category ?? 'Otros'), date: (values.date as string) || undefined,
        });
      },
    });
    return;
  }
  openFormSheet({
    title: 'Editar gasto',
    fields: expenseFields(trip),
    values: { ...expense },
    actions: [{
      label: 'Borrar', danger: true, quiet: true, onClick: async () => {
        if (!(await confirmDelete(`el gasto «${expense.concept}»`))) return false;
        await repo.remove('expenses', expense.id);
      },
    }],
    onChange: (key, value) => {
      if (key === 'concept' && !String(value).trim()) return;
      void repo.update('expenses', expense.id, { [key]: key === 'amount' ? Number(value) || 0 : value || undefined } as Partial<Expense>);
    },
  });
}

/** Colour and glyph of each spending category, for its tile, its bar segment and its rows. */
const EXPENSE_STYLE: Record<string, { icon: IconName; color: string }> = {
  Transporte: { icon: 'plane', color: '#2f86d6' },
  Alojamiento: { icon: 'bed', color: '#a855f7' },
  Comida: { icon: 'utensils', color: '#f2583e' },
  Actividades: { icon: 'ticket', color: '#e8a317' },
  Compras: { icon: 'wallet', color: '#16a36b' },
  Otros: { icon: 'coin', color: '#776d60' },
};
const expenseStyle = (category: string): { icon: IconName; color: string } => EXPENSE_STYLE[category] ?? EXPENSE_STYLE.Otros;

function budgetHtml(trip: Trip): string {
  const expenses = repo.state().expenses.filter((e) => e.tripId === trip.id)
    .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '') || b.createdAt.localeCompare(a.createdAt));
  const total = spent(trip.id);
  const budget = trip.budget ?? 0;
  const over = budget > 0 && total > budget;
  const left = budget - total;
  const byCategory = [...expenses.reduce((map, e) => map.set(e.category || 'Otros', (map.get(e.category || 'Otros') ?? 0) + (Number(e.amount) || 0)), new Map<string, number>())]
    .sort((a, b) => b[1] - a[1]);
  // Before the trip, what is left per day of it.
  const { start, end } = tripDates(trip);
  const days = dayCount(start, end);
  const perDay = budget && !over && days && trip.status !== 'done' ? left / days : 0;
  // The bar is the budget (or what was spent, when over or without one); each category takes its share.
  const scale = Math.max(budget, total) || 1;

  return `
    <div class="panel budget">
      <div class="budget-top">
        <div class="budget-spent">
          <small>${trip.status === 'done' ? 'Gastaste' : 'Llevas gastado'}</small>
          <b>${money(total, trip.currency)}</b>
        </div>
        <button type="button" class="budget-cap" data-set-budget aria-label="${budget ? 'Cambiar el presupuesto' : 'Poner un presupuesto'}">
          <small>Presupuesto</small>
          <span>${budget ? money(budget, trip.currency) : 'Ponlo'} ${icon('edit')}</span>
        </button>
      </div>
      <div class="budget-bar ${over ? 'over' : ''}" ${budget ? `role="meter" aria-valuemin="0" aria-valuemax="${budget}" aria-valuenow="${total}" aria-label="Gastado frente a presupuesto"` : 'aria-hidden="true"'}>
        ${byCategory.map(([cat, sum]) => `<i style="--c:${expenseStyle(cat).color};width:${(sum / scale) * 100}%"></i>`).join('')}
      </div>
      <p class="budget-note ${over ? 'over' : ''}">${budget
        ? over
          ? `Te has pasado ${money(-left, trip.currency)}`
          : `Quedan <b>${money(left, trip.currency)}</b>${perDay ? ` · unos ${money(perDay, trip.currency)} al día` : ''}`
        : total ? 'Sin presupuesto: pon uno para ver cuánto te queda.' : 'Apunta lo que gastas y, si quieres, un presupuesto.'}</p>
      ${byCategory.length ? `<div class="budget-legend">${byCategory.map(([cat, sum]) => `
        <span style="--c:${expenseStyle(cat).color}">${esc(cat)} <b>${money(sum, trip.currency)}</b></span>`).join('')}
      </div>` : ''}
      ${expenses.length ? `<div class="expense-list">${expenses.map((e) => `
        <button type="button" class="expense" data-expense="${e.id}">
          <i class="cat-dot" style="--c:${expenseStyle(e.category).color}"></i>
          <span class="row-main"><strong>${esc(e.concept)}</strong><small>${esc(e.category)}${e.date ? ` · ${esc(formatShort(e.date))}` : ''}</small></span>
          <b>${money(e.amount, trip.currency)}</b>
        </button>`).join('')}</div>` : ''}
      <button class="btn btn-block" data-add-expense style="margin-top:14px">${icon('plus')} Añadir gasto</button>
    </div>`;
}

function openBudgetForm(trip: Trip): void {
  openFormSheet({
    title: 'Presupuesto',
    fields: [{ key: 'budget', label: `Para todo el viaje (${trip.currency})`, type: 'number', placeholder: '0' }],
    values: { budget: trip.budget },
    onChange: (_key, value) => {
      const n = Number(value);
      void repo.update('trips', trip.id, { budget: n > 0 ? n : undefined });
    },
  });
}

/** Sections appended to the trip page. Past trips get the whole diary; others, photos and budget. */
export function renderTripDiary(root: HTMLElement, trip: Trip): void {
  const done = trip.status === 'done';
  const stays = repo.tripPlaces(trip.id).filter((p) => p.category === 'alojamiento');
  root.innerHTML = `
    ${done ? `<section class="section">
      <div class="section-head"><h2>Recuerdos</h2></div>
      <div class="panel">
        <div class="stars stars-input" data-rating aria-label="Valoración">${[1, 2, 3, 4, 5].map((n) => `<button type="button" class="star ${n <= trip.rating ? 'on' : ''}" data-star="${n}" aria-label="${n} estrella${n > 1 ? 's' : ''}">${icon('star')}</button>`).join('')}</div>
        <textarea class="input memories" rows="4" placeholder="¿Qué no quieres olvidar de este viaje?" aria-label="Recuerdos"></textarea>
      </div>
    </section>` : ''}
    ${done && stays.length ? `<section class="section"><div class="section-head"><h2>Alojamientos</h2></div><div class="panel">${stays.map((p) => `
      <div class="row"><span class="thumb">${icon('bed')}</span><span class="row-main"><strong>${esc(p.name)}</strong><small>${esc(repo.placeDestinations(p).map((d) => d.name).join(' · '))}${p.price ? ` · ${esc(p.price)}` : ''}</small></span>${starsView(p.rating)}</div>`).join('')}</div></section>` : ''}
    ${tripDocumentsSection(trip)}
    <section class="section">
      <div class="section-head"><h2>${done ? 'Gastos' : 'Presupuesto'}</h2></div>
      ${budgetHtml(trip)}
    </section>`;

  const memories = root.querySelector<HTMLTextAreaElement>('.memories');
  if (memories) {
    memories.value = trip.memories;
    let timer = 0;
    const grow = (): void => {
      memories.style.height = 'auto';
      memories.style.height = `${memories.scrollHeight + 2}px`;
    };
    requestAnimationFrame(grow);
    memories.addEventListener('input', () => {
      grow();
      window.clearTimeout(timer);
      timer = window.setTimeout(() => void repo.update('trips', trip.id, { memories: memories.value }), 400);
    });
    memories.addEventListener('change', () => {
      window.clearTimeout(timer);
      void repo.update('trips', trip.id, { memories: memories.value });
    });
  }
  on(root, '[data-star]', (star) => {
    const n = Number(star.dataset.star);
    void repo.update('trips', trip.id, { rating: n === trip.rating ? 0 : n });
  });
  bindTripDocuments(root, trip);
  on(root, '[data-add-expense]', () => openExpenseForm(trip));
  on(root, '[data-set-budget]', () => openBudgetForm(trip));
  on(root, '[data-expense]', (row) => {
    const expense = repo.get('expenses', row.dataset.expense);
    if (expense) openExpenseForm(trip, expense);
  });
}

// Diary zoom: large cards with the memories, or small covers grouped by year.
function journalCard(trip: Trip): string {
  const dests = tripDestinations(trip.id);
  const { start, end } = tripDates(trip);
  return `<a class="journal" href="#/viaje/${trip.id}">
    <div class="journal-cover" style="background:${cover(trip.id, trip.coverPhotoId)}">
      <h3>${esc(trip.title)}</h3>
    </div>
    <div class="journal-body">
      <p class="muted">${flags(trip.countryCodes)} ${esc(formatRange(start, end))}</p>
      ${dests.length ? `<p class="journal-route">${dests.map((d) => esc(d.name)).join(' → ')}</p>` : ''}
      ${trip.memories ? `<p class="journal-quote">«${esc(trip.memories.slice(0, 160))}${trip.memories.length > 160 ? '…' : ''}»</p>` : ''}
      <div class="journal-foot">${starsView(trip.rating)}<span class="muted">${money(spent(trip.id), trip.currency)} gastados</span></div>
    </div>
  </a>`;
}

const journalTile = (trip: Trip): string => photoTile(`href="#/viaje/${trip.id}"`, cover(trip.id, trip.coverPhotoId), trip.title);

export function renderDiary(root: HTMLElement): void {
  const trips = repo.state().trips.filter((t) => t.status === 'done')
    .sort((a, b) => (tripDates(b).start ?? '').localeCompare(tripDates(a).start ?? ''));
  const byYear = new Map<string, Trip[]>();
  trips.forEach((trip) => {
    const year = String(yearOf(tripDates(trip).start) ?? 'Sin fecha');
    byYear.set(year, [...(byYear.get(year) ?? []), trip]);
  });
  const small = isSmallView('diary');
  const toggle = trips.length ? zoomButton(small) : undefined;

  root.innerHTML = `
    ${topbar('', { actions: toggle })}
    <div class="page">
      <h1 class="page-title">Lo que ya viví</h1>
      ${trips.length ? [...byYear].map(([year, list]) => `
        <section class="section ${small ? 'diary-small' : ''}">
          <h2 class="year">${esc(year)}${small ? ` <small>${list.length}</small>` : ''}</h2>
          ${small ? `<div class="journal-grid">${list.map(journalTile).join('')}</div>` : list.map(journalCard).join('')}
        </section>`).join('') : `<div style="margin-top:24px">${emptyState('book', 'Cuando marques un viaje como «Realizado» aparecerá aquí como diario.')}</div>`}
    </div>`;

  root.querySelector('[data-zoom]')?.addEventListener('click', () => {
    setSmallView('diary', !small);
    transition('fade', () => renderDiary(root));
  });
}
