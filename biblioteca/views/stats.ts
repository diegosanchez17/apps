// «Estadísticas»: few figures and one colour. Each year is a pile with one book per book read.
import { escapeHtml } from '../../shared/html';
import { getItem } from '../data/library';
import { computeStats, type Count, type YearCount } from '../data/stats';
import { getLibrary } from '../data/store';
import { cover } from '../ui/cover';
import { bookHref, empty, pageHead, plural } from '../ui/parts';
import type { View } from './view';

const PILE = 200;       // Height of the tallest pile, in px.
const TOP = 6;

function piles(years: YearCount[]): string {
  const most = Math.max(...years.map((year) => year.count));
  const step = Math.min(14, PILE / most);
  // Too many books to tell apart: a plain column of the same height.
  const single = step < 4;
  return `<ol class="piles" style="--step:${step}px">${years.map(({ year, count }) => `<li>
    <a href="#/leidos/${year}" ${count ? '' : 'tabindex="-1" aria-disabled="true"'} aria-label="${year}: ${plural(count, 'libro', 'libros')}">
      <span class="pile-count">${count || ''}</span>
      ${single ? `<span class="pile is-solid" style="height:${count * step}px"></span>` : `<span class="pile">${'<i></i>'.repeat(count)}</span>`}
      <span class="pile-year">${year}</span></a></li>`).join('')}</ol>`;
}

function growth(years: YearCount[]): string {
  const [W, H, LEFT, RIGHT, TOPY, BOTTOM] = [720, 240, 8, 56, 24, 30];
  const top = years.at(-1)!.total;
  const x = (i: number): number => LEFT + (i * (W - LEFT - RIGHT)) / (years.length - 1);
  const y = (value: number): number => H - BOTTOM - (value / top) * (H - TOPY - BOTTOM);
  const points = years.map((year, i) => `${x(i).toFixed(1)} ${y(year.total).toFixed(1)}`);
  const every = Math.ceil(years.length / 8);
  const slot = (W - LEFT - RIGHT) / (years.length - 1);
  return `<div class="growth"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Libros leídos en total: ${years[0].total} en ${years[0].year} y ${top} en ${years.at(-1)!.year}">
    <line class="axis" x1="0" x2="${W}" y1="${H - BOTTOM}" y2="${H - BOTTOM}"/>
    <path class="wash" d="M${x(0)} ${H - BOTTOM}L${points.join('L')}L${x(years.length - 1)} ${H - BOTTOM}Z"/><path class="trend" d="M${points.join('L')}"/>
    ${years.map((year, i) => `<g class="stop"><rect x="${x(i) - slot / 2}" y="0" width="${slot}" height="${H}" fill="transparent"/><circle cx="${x(i)}" cy="${y(year.total)}" r="4.5"/>
      <text class="tip" x="${x(i)}" y="${y(year.total) - 13}" text-anchor="${i ? 'middle' : 'start'}">${year.total}</text>
      ${(years.length - 1 - i) % every ? '' : `<text class="tick" x="${x(i)}" y="${H - 8}" text-anchor="${i ? 'middle' : 'start'}">${year.year}</text>`}</g>`).join('')}
    <text class="last" x="${x(years.length - 1) + 12}" y="${y(top) + 6}">${top}</text></svg></div>`;
}

function genres(list: Count[]): string {
  const most = list[0].count;
  return `<ul class="bars">${list.slice(0, TOP).map(({ name, count }) => `<li><span class="bar-name">${escapeHtml(name)}</span><span class="bar"><i style="width:${(count / most) * 100}%"></i></span><span class="bar-count">${count}</span></li>`).join('')}</ul>`;
}

function authors(list: Count[]): string {
  const lib = getLibrary();
  return `<ol class="authors">${list.slice(0, 5).map(({ name, count, ids }) => `<li><span class="author-books">${ids.slice(0, 3).map((id) => { const item = getItem(lib, id)!; return `<a href="${bookHref(id)}" aria-label="${escapeHtml(item.book.title)}">${cover(item)}</a>`; }).join('')}</span>
    <strong>${escapeHtml(name)}</strong><span>${plural(count, 'libro', 'libros')}</span></li>`).join('')}</ol>`;
}

export const stats = (): View => ({
  title: 'Estadísticas',
  html() {
    const data = computeStats(getLibrary());
    if (!data.read) return pageHead('Estadísticas') + empty('cerrado', 'Aún no hay nada que contar', 'Marca un libro como leído y aquí verás tus años, tus géneros y tus autores.', '<a class="btn" href="#/biblioteca">Buscar un libro</a>');
    const figure = (href: string, value: number, label: string): string => `<li><a href="${href}"><strong>${value.toLocaleString('es-ES')}</strong> <span>${label}</span></a></li>`;
    const loose = data.withoutYear ? ` ${plural(data.withoutYear, 'libro no tiene', 'libros no tienen')} año de lectura.` : '';
    return `${pageHead('Estadísticas')}
      <ul class="figures">${figure('#/leidos', data.read, data.read === 1 ? 'libro leído' : 'libros leídos')}${figure('#/quiero-leer', data.pending, data.pending === 1 ? 'pendiente' : 'pendientes')}${figure('#/favoritos', data.favorites, data.favorites === 1 ? 'favorito' : 'favoritos')}</ul>
      ${data.years.length ? `<section class="block"><h2>Libros por año</h2><p class="page-note">Cada tomo de la pila es un libro.${loose}</p>${piles(data.years)}</section>` : ''}
      <div class="halves">
        ${data.genres.length ? `<section class="block"><h2>Géneros que más leo</h2>${genres(data.genres)}</section>` : ''}
        <section class="block"><h2>Autores que más leo</h2>${authors(data.authors)}</section>
      </div>
      ${data.years.length > 1 ? `<section class="block"><h2>Cómo crece tu biblioteca</h2><p class="page-note">Libros leídos en total, año a año.</p>${growth(data.years)}
        <details class="table"><summary>Ver en una tabla</summary><table><thead><tr><th>Año</th><th>Leídos</th><th>Total</th></tr></thead><tbody>${data.years.slice().reverse().map((year) => `<tr><td>${year.year}</td><td>${year.count}</td><td>${year.total}</td></tr>`).join('')}</tbody></table></details></section>` : ''}`;
  },
  mount(root) {
    // The newest years matter most when the piles do not fit.
    const box = root.querySelector('.piles');
    if (box) box.scrollLeft = box.scrollWidth;
  },
});
