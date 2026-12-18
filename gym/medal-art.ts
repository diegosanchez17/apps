// The medals of «Perfil», drawn by hand: a two-tone ribbon in the colour of its group, a scalloped rosette, a metal
// disc (bronze, silver or gold) with an engraved ring, the icon in relief and one star per tier. A locked one is a
// dim silhouette with a padlock, and an arc around it shows how far along it is.

import { iconPaths } from '../shared/icons';
import type { Medal, MedalGroup } from './achievements';

const METALS = {
  1: { light: '#f6cfa4', mid: '#cd8645', dark: '#8a4f22', rim: '#6b3a16', ink: '#5a2f0f' },
  2: { light: '#ffffff', mid: '#cfd6dc', dark: '#8b949c', rim: '#646d75', ink: '#434b52' },
  3: { light: '#fff3b0', mid: '#f3c233', dark: '#b8860b', rim: '#8a6107', ink: '#634400' },
} as const;

const RIBBONS: Record<MedalGroup, [string, string]> = {
  entrenos: ['#e04848', '#a82828'],
  constancia: ['#f59331', '#c2620d'],
  fuerza: ['#4a8be0', '#2a5fa8'],
  tiempo: ['#22b294', '#0f7a66'],
  curiosas: ['#9467e0', '#6a3fb0'],
  minimi: ['#e8609f', '#b23a77'],
};

// Centre of the disc in the 120 × 140 drawing.
const CX = 60;
const CY = 84;

// A bumpy edge: a 24-point star whose corners are rounded off by its own thick stroke.
const ROSETTE = Array.from({ length: 48 }, (_, i) => {
  const r = i % 2 ? 41 : 46;
  const a = (i / 48) * Math.PI * 2;
  return `${(CX + r * Math.cos(a)).toFixed(1)},${(CY + r * Math.sin(a)).toFixed(1)}`;
}).join(' ');

const star = (x: number, y: number, r: number): string => {
  const points = Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 ? r * 0.45 : r;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${(x + radius * Math.cos(a)).toFixed(1)},${(y + radius * Math.sin(a)).toFixed(1)}`;
  }).join(' ');
  return `<polygon class="md-star" points="${points}"/>`;
};

// Two straps that cross behind the top of the disc, each with a darker band down the middle.
const ribbon = (light: string, dark: string): string => `
  <path d="M30 2h24l14 58H46z" fill="${light}"/><path d="M38 2h8l14 58h-8z" fill="${dark}" opacity=".55"/>
  <path d="M90 2H66L52 60h22z" fill="${dark}"/><path d="M82 2h-8L60 60h8z" fill="${light}" opacity=".35"/>`;

let drawn = 0;

export function medalSvg(medal: Medal, opts: { size?: 'sm' | 'lg'; fresh?: boolean } = {}): string {
  const id = `md${++drawn}`;
  const size = opts.size ?? 'md';
  const glyph = `<g transform="translate(${CX - 18} ${CY - 20}) scale(1.5)" fill="none" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">`;

  if (!medal.unlocked) {
    const circumference = 2 * Math.PI * 54;
    const filled = Math.min(1, Math.max(0, medal.have / medal.need)) * circumference;
    return `
    <svg class="medal is-locked medal-${size}" viewBox="0 0 120 140" aria-hidden="true">
      <path d="M30 2h24l14 58H46zM90 2H66L52 60h22z" class="md-dim-ribbon"/>
      <circle cx="${CX}" cy="${CY}" r="54" class="md-track"/>
      ${filled > 0 ? `<circle class="md-arc" cx="${CX}" cy="${CY}" r="54" transform="rotate(-90 ${CX} ${CY})"
        stroke-dasharray="${filled.toFixed(2)} ${circumference.toFixed(2)}"/>` : ''}
      <polygon points="${ROSETTE}" class="md-dim-rim" stroke-width="4" stroke-linejoin="round"/>
      <circle cx="${CX}" cy="${CY}" r="37" class="md-dim-disc"/>
      <circle cx="${CX}" cy="${CY}" r="30" class="md-dim-ring"/>
      ${glyph}<g class="md-dim-glyph">${iconPaths(medal.glyph)}</g></g>
      <g class="md-lock" transform="translate(${CX + 26} ${CY + 26})">
        <circle r="13" class="md-lock-bg"/>
        <path d="M-4.5 -1v-3a4.5 4.5 0 0 1 9 0v3" class="md-lock-shackle"/>
        <rect x="-6.5" y="-1.5" width="13" height="9.5" rx="2.5" class="md-lock-body"/>
      </g>
    </svg>`;
  }

  const metal = METALS[medal.tier];
  const [light, dark] = RIBBONS[medal.group];
  const stars = medal.tier === 1 ? [CX] : medal.tier === 2 ? [CX - 6, CX + 6] : [CX - 11, CX, CX + 11];
  return `
  <svg class="medal tier-${medal.tier} medal-${size}${opts.fresh ? ' is-fresh' : ''}" viewBox="0 0 120 140" aria-hidden="true">
    <defs>
      <linearGradient id="${id}-disc" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="${metal.light}"/><stop offset=".45" stop-color="${metal.mid}"/><stop offset="1" stop-color="${metal.dark}"/>
      </linearGradient>
      <linearGradient id="${id}-rim" x1="1" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="${metal.mid}"/><stop offset="1" stop-color="${metal.rim}"/>
      </linearGradient>
      <clipPath id="${id}-clip"><circle cx="${CX}" cy="${CY}" r="37"/></clipPath>
    </defs>
    ${ribbon(light, dark)}
    <ellipse cx="${CX}" cy="${CY + 44}" rx="30" ry="4" class="md-shadow"/>
    <polygon points="${ROSETTE}" fill="url(#${id}-rim)" stroke="url(#${id}-rim)" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="${CX}" cy="${CY}" r="37" fill="url(#${id}-disc)"/>
    <circle cx="${CX}" cy="${CY}" r="30.5" fill="none" stroke="${metal.ink}" stroke-opacity=".35" stroke-width="1.5"/>
    <circle cx="${CX}" cy="${CY + 1}" r="30.5" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="1"/>
    ${glyph}
      <g stroke="#fff" stroke-opacity=".6" transform="translate(.5 .7)">${iconPaths(medal.glyph)}</g>
      <g stroke="${metal.ink}">${iconPaths(medal.glyph)}</g>
    </g>
    <g fill="${metal.ink}" fill-opacity=".85">${stars.map((x) => star(x, CY + 24, 4.2)).join('')}</g>
    <g clip-path="url(#${id}-clip)">
      <ellipse cx="${CX - 14}" cy="${CY - 22}" rx="26" ry="12" fill="#fff" opacity=".28" transform="rotate(-30 ${CX - 14} ${CY - 22})"/>
      <g transform="rotate(25 ${CX} ${CY})"><rect class="md-shine" x="${CX - 60}" y="${CY - 60}" width="14" height="120" fill="#fff" opacity=".6"/></g>
    </g>
  </svg>`;
}
