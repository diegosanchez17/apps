// The rooms where the Minimis live (homes.ts), drawn like the plaza: flat shapes, no outlines. Every scene is the same
// 640 x 290 (y from -40) with its floor at 204, and the Minimi stands at x = 400, in the middle of
// «Perfil» and of the friend's sheet, so what matters sits around it. `hm-side` marks what would tangle with the words of
// a friend alone in its row; hm-glow, hm-blink, hm-flame and hm-flakes are the few things that move (home.css).
// The drawings: home-free.ts, home-away.ts and home-odd.ts. Here, the night over them and the way out. In «Minimi» the
// house fills the screen: the same room with more over and under it (home-tall.ts) and the way into «Logros» (home-medals.ts).

import type { Bedding } from './character-art';
import { cabana, dojo, loft, playa } from './home-away';
import { HOME_CLOTHES } from './home-clothes';
import { disc, line, oval, p, r, short } from './home-bits';
import { garaje, habitacion, patio, vestuario } from './home-free';
import { HOME_MEDALS } from './home-medals';
import { atico, castillo, gamer, nave, submarino } from './home-odd';
import { HIGH, LOW, TALL, type Lamp } from './home-tall';
import type { HomeId } from './homes';

// ---------- Night ----------

const moon = (x: number, y: number, size = 11): string => `${disc(x, y, size * 2.4, '#f6efcf', 'opacity=".1"')}${disc(x, y, size * 1.7, '#f6efcf', 'opacity=".16"')}${disc(x, y, size, '#f6efcf')}${oval(x - size * .3, y - size * .25, size * .24, size * .2, '#ddd3a8')}${oval(x + size * .35, y + size * .3, size * .17, size * .14, '#ddd3a8')}`;
const stars = (...at: [x: number, y: number][]): string => `<g class="hm-blink" fill="#fff">${at.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1 : 1.6}"/>`).join('')}</g>`;

// ---------- Out ----------

// `shade`, the room's own colour, goes under the words in «Perfil» and in the list of friends. `bed` is what they sleep in there.
// `night` goes over the dark: the moon in its window and the lights still on. `dim` is how dark, less where it already is.
interface Room { draw: (uid: string) => string; shade: string; bed: Bedding; dim?: string; night?: (lamp: Lamp) => string }
const DIM = '#48549a';
const bed = (cloth: string, trim: string, wood: string): Bedding => ({ cloth, trim, wood });
const ROOMS: Record<HomeId, Room> = {
  habitacion: { draw: habitacion, shade: '#274f58cc', bed: bed('#cf5a45', '#fff3df', '#9d6a42'), night: (lamp) => moon(442, 30) + stars([346, 18], [362, 40], [380, 12], [414, 16], [420, 40], [348, 66], [456, 62]) + lamp(242, 114, 70) },
  garaje: { draw: garaje, shade: '#27384acc', bed: bed('#3d6fa8', '#f4ece0', '#4a5566'), night: (lamp) => moon(444, 58, 9) + stars([338, 50], [356, 78], [376, 54], [414, 62], [426, 88], [388, 84]) + p('M330 118h13v14h-13Z', '#ffd27a') + lamp(400, 40, 120) },
  patio: { draw: patio, shade: '#173f63f5', bed: bed('#e0a13c', '#fffaf0', '#a8653a'), night: (lamp) => short(moon(452, -4, 12) + stars([330, -26], [358, -6], [392, -22], [420, -8], [528, -24], [566, -4], [610, -22], [260, -12])) + p('M509 57h56v64h-56Z', '#ffc76a', 'opacity=".32"') + lamp(400, 50, 130) },
  vestuario: { draw: vestuario, shade: '#173f46f5', bed: bed('#2f9e8f', '#fff3df', '#5a6b86'), night: (lamp) => short(r(337, 11, 126, 6, '#fff3cf', 3) + lamp(400, 14, 150)) },
  cabana: { draw: cabana, shade: '#2a1710cc', bed: bed('#a63a35', '#f0dfc0', '#5a3421'), dim: '#8088c4', night: (lamp) => lamp(400, 178, 200) + lamp(330, 58, 46) },
  playa: { draw: playa, shade: '#0f4a5df5', bed: bed('#2fb0b8', '#fff3df', '#c08d43'), night: () => moon(526, 38, 14) + stars([318, 60], [352, 14], [388, 40], [412, 14], [436, 30], [592, 26], [612, 70]) + line('M512 91h28M517 98h18M513 105h26', '#f6efcf', 2.4, 'opacity=".6"') },
  loft: { draw: loft, shade: '#4a2015d0', bed: bed('#e0a13c', '#efe6da', '#4b3a30'), night: (lamp) => moon(456, 24) + stars([332, 2], [352, 38], [364, 14], [388, 30], [400, 4], [416, 24], [434, 6]) + p('M341 62h4v4h-4ZM341 70h4v4h-4ZM400 60h4v4h-4ZM407 60h4v4h-4ZM400 68h4v4h-4ZM444 58h4v4h-4ZM451 66h4v4h-4ZM326 98h4v4h-4ZM334 98h4v4h-4ZM420 86h4v4h-4ZM427 92h4v4h-4ZM468 96h4v4h-4ZM386 78h4v4h-4Z', '#ffd27a') + line('M518 56h32M512 44v24M505 49v14M556 44v24M563 49v14', '#ff5f9e', 6) + line('M518 56h32M512 44v24M505 49v14M556 44v24M563 49v14', '#ffe3ef', 2) + oval(534, 56, 54, 34, '#ff5f9e', 'opacity=".16"') + lamp(306, 34, 90) },
  dojo: { draw: dojo, shade: '#341d13ee', bed: bed('#c8473c', '#fff3df', '#4a2f22'), night: (lamp) => moon(434, 46, 14) + stars([362, 50], [382, 60], [408, 52], [414, 26]) + lamp(312, 48, 76) + lamp(488, 48, 76) },
  gamer: { draw: gamer, shade: '#0f182bb8', bed: bed('#6a3fd0', '#39d5e0', '#0c1222'), dim: '#8d98d6', night: () => r(0, 5, 640, 5, '#39d5e0') + r(0, 193, 640, 3.5, '#ff5f8f') + oval(400, 80, 150, 90, '#5ab7ee', 'opacity=".12"') },
  castillo: { draw: castillo, shade: '#2b2e40cc', bed: bed('#b5302f', '#f2c14b', '#5b3a29'), night: (lamp) => moon(430, 38, 10) + stars([358, 34], [376, 14], [388, 40], [440, 74], [412, -4], [362, 62]) + lamp(318, 78, 96) + lamp(482, 78, 96) },
  atico: { draw: atico, shade: '#0d1730b8', bed: bed('#d9563f', '#efe6da', '#2a3350'), dim: '#8f9ad8', night: (lamp) => lamp(262, 48, 70) + lamp(522, 48, 80) },
  submarino: { draw: submarino, shade: '#0f3a47cc', bed: bed('#e0a63c', '#fff3df', '#a8502f'), dim: '#6472b8', night: (lamp) => oval(530, 72, 34, 34, '#54e08a', 'opacity=".14"') + oval(400, 74, 62, 62, '#7fe3f7', 'opacity=".12"') + lamp(262, 40, 50) },
  nave: { draw: nave, shade: '#25284fee', bed: bed('#6a4fc0', '#dfe4f5', '#7f89ad'), dim: '#5f6bb4', night: () => short(line('M0-11q320 30 640 0', '#7ff0ff', 3)) + r(512, 28, 54, 134, '#5fd3e8', 26, 'opacity=".18"') },
};

export const homeShade = (id: HomeId): string => ROOMS[id].shade;
export const homeBed = (id: HomeId): Bedding => ROOMS[id].bed;

// Lights out. The last glow, faint, is on whoever sleeps in the middle.
function nightfall({ dim = DIM, night }: Room, uid: string, tall?: (lamp: Lamp) => string): string {
  const lamp: Lamp = (x, y, size) => `<circle cx="${x}" cy="${y}" r="${size}" fill="url(#${uid})"/>`;
  return `<defs><radialGradient id="${uid}"><stop offset="0" stop-color="#ffd590" stop-opacity=".5"/><stop offset=".45" stop-color="#ffc270" stop-opacity=".18"/><stop offset="1" stop-color="#ffc270" stop-opacity="0"/></radialGradient></defs>
    ${tall ? r(-60, HIGH, 760, LOW - HIGH, dim, 0, 'style="mix-blend-mode:multiply"') : r(0, -40, 640, 290, dim, 0, 'style="mix-blend-mode:multiply"')}${night?.(lamp) ?? ''}${tall?.(lamp) ?? ''}${lamp(400, 170, 150)}`;
}

// Several can be on screen at once, so each drawing gets ids of its own.
let drawn = 0;
// `homeThumb` is the same room in a small frame that clips it (home.css).
export const homeThumb = (id: HomeId): string => `<span class="home-thumb">${homeSvg(id)}</span>`;

export function homeSvg(id: HomeId, isNight = false): string {
  const uid = `home${++drawn}`;
  return `<svg class="home${isNight ? ' is-night' : ''}" data-home="${id}" viewBox="0 -40 640 290" aria-hidden="true">${ROOMS[id].draw(uid)}${HOME_CLOTHES[id].art}${isNight ? nightfall(ROOMS[id], `${uid}n`) : ''}</svg>`;
}

// The one of «Minimi»: `full` is how many of the medals are on show (home-medals.ts).
export function tallHomeSvg(id: HomeId, isNight: boolean, full: number): string {
  const uid = `home${++drawn}`;
  const { back, front, night } = TALL[id];
  return `<svg class="home is-tall${isNight ? ' is-night' : ''}" data-home="${id}" viewBox="0 ${HIGH} 640 ${LOW - HIGH}" aria-hidden="true">${back(uid)}${ROOMS[id].draw(uid)}${HOME_CLOTHES[id].art}${front?.() ?? ''}<g class="hm-cups">${HOME_MEDALS[id].art(full)}</g>${isNight ? nightfall(ROOMS[id], `${uid}n`, night ?? (() => '')) : ''}</svg>`;
}
