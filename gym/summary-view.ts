// How the sums of a workout and of a month are shown (summary.ts): in the sheet at the end and in the one of «Tu mes».

import { paintStyle } from '../shared/color';
import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import type { Medal } from './achievements';
import { coinMini } from './coin-art';
import { formatDuration } from './data';
import { medalSvg } from './medal-art';
import { trainedBodySvg } from './muscle-map';
import { TARGET, zoneBody, zoneOf } from './muscles';
import { formatKilos, formatSet, type RecordEvent } from './progress';
import type { MonthSummary, Totals, WorkoutSummary } from './summary';

const plural = (count: number, one: string, many: string): string => `${count} ${count === 1 ? one : many}`;

export interface Figure { value: string; label: string }

// Sets, time and kilos; what was not measured, or moved no weight, is left out.
export const workoutFigures = ({ sets, seconds, kilos }: Pick<WorkoutSummary, 'sets' | 'seconds' | 'kilos'>): Figure[] => [
  { value: String(sets), label: sets === 1 ? 'serie' : 'series' },
  ...(seconds !== undefined ? [{ value: formatDuration(seconds), label: 'de entreno' }] : []),
  ...(kilos > 0 ? [{ value: formatKilos(kilos), label: 'movidos' }] : []),
];

export const recordText = (record: RecordEvent): string => formatSet(record.point, record.mode);

// What the sheet at the end says first, picked at random so it does not get old.
export const WELL_DONE: readonly string[] = ['¡Entreno hecho!', '¡Así se hace!', '¡Lo has petado!', '¡Qué bestia!', '¡Enhorabuena!', '¡Bravo!', '¡Cumplido!'];

export const pickWellDone = (random: () => number = Math.random): string => WELL_DONE[Math.min(WELL_DONE.length - 1, Math.floor(random() * WELL_DONE.length))];

export interface Won { coins: number; medals: readonly Medal[]; weekDone: boolean; gamesDone: boolean }
const RECORDS_SHOWN = 3;

// `minimi`: trusted markup, its drawing. `stretch`: what the button for what can come next says; without it, «Listo».
export function finishSheetHtml(summary: WorkoutSummary, { coins, medals, weekDone, gamesDone }: Won, { title, minimi, stretch }: { title: string; minimi: string; stretch?: string }): string {
  const { records, muscles } = summary;
  const pills = [
    ...(coins ? [`${coinMini()}+${plural(coins, 'moneda', 'monedas')}`] : []),
    ...(weekDone ? [`${icon('check')}Semana completa`] : []),
    ...(gamesDone ? [`${icon('check')}Juegos completos`] : []),
  ];
  const trophy = `<span class="fin-pic">${icon('trophy')}</span>`;
  const more = records.length - RECORDS_SHOWN;
  const list = [
    ...records.slice(0, RECORDS_SHOWN).map((record) => `${trophy}<div><b>${escapeHtml(record.exercise.name)}</b><small><span class="sr-only">Récord. </span>Antes, ${escapeHtml(formatSet(record.before, record.mode))}</small></div><strong>${escapeHtml(recordText(record))}</strong>`),
    ...(more > 0 ? [`${trophy}<div><b>Y ${plural(more, 'récord más', 'récords más')}</b></div>`] : []),
    ...medals.map((medal) => `<span class="fin-pic is-medal">${medalSvg(medal, { size: 'sm' })}</span><div><b>${escapeHtml(medal.title)}</b><small>Logro nuevo</small></div>`),
  ];
  return `
    <div class="fin" style="${escapeHtml(paintStyle(summary.color))}">
      <div class="sheet-grab" aria-hidden="true"></div>
      <div class="sheet-head">
        <h2 id="sheet-title">${escapeHtml(title)}</h2>
        <button type="button" class="sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
      </div>
      <div class="fin-stage">
        <p class="fin-name">${escapeHtml(summary.name)}</p>
        ${pills.length ? `<ul class="hm-won">${pills.map((text) => `<li>${text}</li>`).join('')}</ul>` : ''}
        <div class="fin-art" aria-hidden="true">${muscles.size ? trainedBodySvg(muscles) : ''}${minimi}</div>
      </div>
      <ul class="pr-totals" aria-label="Tu entreno">${workoutFigures(summary).map(({ value, label }) => `<li><b class="x">${value}</b> <span>${label}</span></li>`).join('')}</ul>
      ${list.length ? `<ul class="fin-list">${list.map((line) => `<li>${line}</li>`).join('')}</ul>` : ''}
      <div class="fin-go">
        <button type="button" class="go is-soft" data-share>${icon('share')}<span>Compartir</span></button>
        ${stretch ? `<button type="button" class="go" data-stretch>${escapeHtml(stretch)}</button>` : '<button type="button" class="go" data-sheet-close>Listo</button>'}
      </div>
    </div>`;
}

// ---------- The month ----------

const KEY = [{ zone: 'low', text: `Menos de ${TARGET.low}` }, { zone: 'ok', text: `De ${TARGET.low} a ${TARGET.high}` }, { zone: 'high', text: `Más de ${TARGET.high}` }] as const;
const BEST_SHOWN = 5;
const MOST_SHOWN = 3;

// What a figure has changed since the month before: up in green, down in grey, never as a telling-off.
function change(now: number, before: number, format: (value: number) => string): string {
  if (now === before) return '<small>Igual</small>';
  return now > before ? `<small class="is-up">${icon('arrowUp')}${format(now - before)} más</small>` : `<small>${format(before - now)} menos</small>`;
}

export const monthTitle = ({ label }: Pick<MonthSummary, 'label'>): string => `Tu ${label}`;

export const monthFigures = ({ workouts, seconds, kilos, records }: Totals): Figure[] => [
  { value: String(workouts), label: workouts === 1 ? 'entreno' : 'entrenos' },
  ...(seconds > 0 ? [{ value: formatDuration(seconds), label: 'entrenando' }] : []),
  ...(kilos > 0 ? [{ value: formatKilos(kilos), label: 'movidos' }] : []),
  ...(records > 0 ? [{ value: String(records), label: records === 1 ? 'récord' : 'récords' }] : []),
];

// The best that can be said of it in a line: its records and what it adds to the month before. One that adds nothing is
// not compared, only told.
export function monthNote({ workouts, seconds, kilos, records, before, isPartial }: MonthSummary): string {
  const done = plural(workouts, 'entreno', 'entrenos');
  const won = plural(records, 'récord', 'récords');
  const more = !before ? '' : kilos - before.kilos >= 1 ? formatKilos(kilos - before.kilos) : workouts > before.workouts ? plural(workouts - before.workouts, 'entreno', 'entrenos') : '';
  if (before && more) return `${records ? `${won} y ` : ''}${more} más que ${isPartial ? 'a estas alturas de' : 'en'} ${before.name}`;
  if (records) return `${won} en ${done}`;
  return kilos >= 1 ? `${done} y ${formatKilos(kilos)} movidos` : seconds > 0 ? `${done} y ${formatDuration(seconds)} entrenando` : done;
}

// What opens it from the calendar of «Progreso», in the colour of the routine.
export const monthButton = (month: MonthSummary, color: string): string => (month.workouts === 0 ? '' : `
      <button type="button" class="month-more" style="${escapeHtml(paintStyle(color))}" data-action="month-summary" aria-haspopup="dialog">
        <span class="li-main"><b>${monthTitle(month)}</b><small>${monthNote(month)}</small></span>${icon('chevron')}
      </button>`);

// And over «Entreno» while it is news. Opening it or closing it, it is gone.
export const monthNewsHtml = (month: MonthSummary): string => `
      <div class="hm-news" role="group" aria-label="Resumen de ${month.name}">
        <button type="button" class="hm-news-go" data-action="month-news" aria-haspopup="dialog"><span class="li-main"><b>Tu ${month.name} está listo</b><small>${monthNote(month)}</small></span></button>
        <button type="button" class="hm-news-x" data-action="month-news-close" aria-label="Quitar el aviso">${icon('close')}</button>
      </div>`;

export function monthSheetHtml(month: MonthSummary): string {
  const { before, muscles, best } = month;
  const count = (value: number): string => String(value);
  const cell = (label: string, key: keyof Totals, format: (value: number) => string): string =>
    `<div><dt>${label}</dt><dd><b class="x">${format(month[key])}</b>${before ? change(month[key], before[key], format) : ''}</dd></div>`;
  const time = (seconds: number): string => (seconds ? formatDuration(seconds) : '0 min');
  const most = muscles.filter(({ sets }) => sets > 0).slice(0, MOST_SHOWN).map(({ name }) => name.toLowerCase());
  return `
    <div class="sheet-grab" aria-hidden="true"></div>
    <div class="sheet-head">
      <h2 id="sheet-title">${monthTitle(month)}</h2>
      <button type="button" class="sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
    </div>
    <div class="ms">
      <dl class="ms-figs">${cell('Entrenos', 'workouts', count)}${cell('Tiempo', 'seconds', time)}${cell('Kilos movidos', 'kilos', formatKilos)}${cell('Récords', 'records', count)}</dl>
      ${before ? `<p class="pr-note">Comparado con ${month.isNow ? `los mismos días de ${before.name}` : `tu ${before.name}`}.</p>` : ''}
      ${most.length ? `
      <h3>Músculos</h3>
      <p class="pr-note">Lo que más has trabajado: ${new Intl.ListFormat('es-ES').format(most)}.</p>
      ${zoneBody(muscles)}
      <ul class="ms-key">${KEY.filter(({ zone }) => muscles.some(({ sets }) => sets > 0 && zoneOf(sets) === zone)).map(({ zone, text }) => `<li class="is-${zone}"><i></i>${text}</li>`).join('')}</ul>
      <p class="pr-note">Series por semana, de media.</p>` : ''}
      ${best.length ? `
      <h3>Tus mejores marcas</h3>
      <ul class="records-list">${best.slice(0, BEST_SHOWN).map((record) => `
        <li style="--c:${escapeHtml(record.day.color)}"><span><i class="dot"></i>${escapeHtml(record.exercise.name)}</span><span><b>${escapeHtml(recordText(record))}</b></span></li>`).join('')}</ul>` : ''}
      <button type="button" class="go" data-share-month>${icon('share')}<span>Compartir</span></button>
    </div>`;
}
