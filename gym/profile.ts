// The «Perfil» view: the person's character with its name and level, three lifetime numbers and the trophy case.
// «Ajustes» opens from the gear of the top bar.

import { escapeHtml } from '../shared/html';
import { icon } from '../shared/icons';
import { DEFAULT_CHARACTER } from './character';
import { characterSvg } from './character-art';
import type { GymData } from './data';
import { levelFor } from './level';
import { lifetimeStats, MEDAL_GROUPS, medalsFor, type Medal } from './achievements';
import { medalSvg } from './medal-art';

// The painted card at the top of the profile.
export function profileHead(data: GymData): string {
  const name = data.characterName;
  const { level, rank, done, needed } = levelFor(data.sessions.length);
  const left = needed - done;
  return `
    <div class="pf-top">
      <div class="pf-text">
        ${name ? `<p class="pf-name" style="--len:${[...name].length}">${escapeHtml(name)}</p>` : ''}
        <p class="pf-level"><b>Nivel ${level}</b> <span>${rank}</span></p>
        <div class="pf-bar" aria-hidden="true"><i style="--done:${done / needed}"></i></div>
        <p class="pf-next">${left} ${left === 1 ? 'entreno' : 'entrenos'} para el ${level + 1}</p>
        ${data.character && !name ? '<button type="button" class="pf-call" data-character="name">Ponle nombre</button>' : ''}
      </div>
      <button type="button" class="pf-me" data-character aria-label="${data.character || data.characterName ? 'Editar tu Minimi' : 'Crear tu Minimi'}">
        ${characterSvg(data.character ?? DEFAULT_CHARACTER, { view: '65 87 75 99', className: 'pf-guy', stature: 0.5 })}
      </button>
    </div>
    ${data.character || data.characterName ? '' : `<button type="button" class="pf-create" data-character>Crea tu Minimi ${icon('chevron')}</button>`}`;
}

const ONE_DECIMAL = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
const LONG_DATE = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });

// «23/50», «7,2/10 t»: how far a locked medal is.
export function medalProgress(medal: Medal): string {
  const have = medal.unit === 't' ? ONE_DECIMAL.format(Math.floor(medal.have * 10) / 10) : String(Math.floor(medal.have));
  return `${have}/${medal.need}${medal.unit ? ` ${medal.unit}` : ''}`;
}

const stat = (value: string, label: string): string => `<div class="pf-stat"><b>${value}</b><span>${label}</span></div>`;

export function renderProfile(data: GymData, seen: ReadonlySet<string>): string {
  const stats = lifetimeStats(data);
  const medals = medalsFor(data);
  const earned = medals.filter((medal) => medal.unlocked).length;
  const groups = MEDAL_GROUPS.map((group, g) => {
    const items = medals.filter((medal) => medal.group === group.id).map((medal, i) => `
      <button type="button" class="md-item${medal.unlocked ? '' : ' is-locked'}" data-medal="${medal.id}" style="--i:${g * 3 + i}"
              aria-label="${escapeHtml(medal.title)}${medal.unlocked ? '' : `, bloqueada, ${medalProgress(medal)}`}">
        <span class="md-art">${medalSvg(medal)}${medal.unlocked && !seen.has(medal.id) ? '<i class="md-new" aria-hidden="true"></i>' : ''}</span>
        <span class="md-title">${escapeHtml(medal.title)}</span>
        ${medal.unlocked ? '' : `<span class="md-progress">${medalProgress(medal)}</span>`}
      </button>`).join('');
    return `<h3 class="md-group">${group.label}</h3><div class="md-grid">${items}</div>`;
  }).join('');
  return `
    <section class="profile-card" aria-label="Tu Minimi">${profileHead(data)}</section>
    <div class="pf-stats">
      ${stat(String(stats.workouts), stats.workouts === 1 ? 'entreno' : 'entrenos')}
      ${stat(`${stats.hours} h`, 'entrenadas')}
      ${stat(`${stats.bestStreak} sem`, 'mejor racha')}
    </div>
    <section class="trophies" aria-labelledby="trophies-title">
      <div class="trophies-head"><h2 id="trophies-title">Logros</h2><span>${earned} de ${medals.length}</span></div>
      <div class="trophies-bar" aria-hidden="true"><i style="--done:${earned / medals.length}"></i></div>
      ${groups}
    </section>`;
}

// The sheet a medal opens: big, with what it means and when it was earned, or what is left.
export function medalSheet(medal: Medal): string {
  const when = medal.unlocked
    ? medal.at ? `Conseguida el ${LONG_DATE.format(new Date(medal.at))}` : 'Conseguida'
    : `Llevas ${medalProgress(medal)}`;
  const tier = ['Bronce', 'Plata', 'Oro'][medal.tier - 1];
  return `
    <div class="sheet-grab" aria-hidden="true"></div>
    <button type="button" class="md-sheet-x" data-sheet-close aria-label="Cerrar">${icon('close')}</button>
    <div class="md-sheet${medal.unlocked ? '' : ' is-locked'}">
      <div class="md-sheet-art">${medalSvg(medal, { size: 'lg', fresh: medal.unlocked })}</div>
      <p class="md-sheet-tier">${medal.unlocked ? tier : 'Bloqueada'}</p>
      <h2 id="sheet-title" class="md-sheet-title">${escapeHtml(medal.title)}</h2>
      <p class="md-sheet-detail">${escapeHtml(medal.detail)}</p>
      <p class="md-sheet-when">${when}</p>
    </div>`;
}

// The face of the character, the icon of «Perfil» in the tab bar.
export function navAvatar(data: GymData): string {
  return characterSvg(data.character ?? DEFAULT_CHARACTER, { view: '71 88 58 58', shake: false, print: false, className: 'nav-face' });
}
