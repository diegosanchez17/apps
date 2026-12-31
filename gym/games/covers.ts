// The covers of the games on the picker: a small scene of each one, in its own world (worlds.ts) and with its real
// pieces, painted as they look once you play. Everything fits a 120×72 stage; games.css paints the backdrop.

import { ART, ART_CLOTH, goldDumbbell, type ArtName } from './art';
import { CROWN } from './crowns-view';
import type { GameId } from './state';
import { busSvg, person, SQ_COLORS, vehicleSvg } from './views';

const INK = '#1d1026';
type Paint = readonly [face: string, edge: string, ink: string];
const IVORY: Paint = ['#fff6e3', '#c9a566', '#3b2208'];
const GREEN: Paint = ['#43dd86', '#14803f', '#04300f'];
const AMBER: Paint = ['#ffca3d', '#bd7800', '#3b2200'];
const GREY: Paint = ['#6b615e', '#332b29', '#e9e1d8'];

const each = (count: number, draw: (i: number) => string): string => Array.from({ length: count }, (_, i) => draw(i)).join('');
const put = (x: number, y: number, body: string, turn = 0, size = 1): string =>
  `<g transform="translate(${x} ${y})${turn ? ` rotate(${turn})` : ''}${size !== 1 ? ` scale(${size})` : ''}">${body}</g>`;
const text = (x: number, y: number, size: number, fill: string, says: string, extra = ''): string =>
  `<text x="${x}" y="${y}" font-size="${size}" fill="${fill}"${extra}>${says}</text>`;
// A picture of art.ts by its centre, `size` across.
const pic = (name: ArtName, x: number, y: number, size: number, turn = 0): string => put(x, y, `<g transform="translate(-32 -32)">${ART[name]}</g>`, turn, size / 64);
// A drawing of the game itself (an <svg> of views.ts), by its corner, `width` across.
function nest(svg: string, x: number, y: number, width: number): string {
  const [, , , w] = /viewBox="(\S+) (\S+) (\S+) (\S+)"/.exec(svg)!.slice(0, 5).map(Number);
  const style = /^\s*<svg[^>]*style="([^"]*)"/.exec(svg)?.[1] ?? '';
  return `<g transform="translate(${x} ${y}) scale(${width / w})" style="${style}">${svg.replace(/^\s*<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')}</g>`;
}

const glow = (x: number, y: number, r: number, color: string, strength = 0.16): string =>
  each(4, (i) => `<circle cx="${x}" cy="${y}" r="${r * (1 - i * 0.2)}" fill="${color}" opacity="${strength}"/>`);
const spark = (x: number, y: number, s: number, color = '#fff'): string =>
  `<path d="M${x} ${y - s}Q${x} ${y} ${x + s} ${y}Q${x} ${y} ${x} ${y + s}Q${x} ${y} ${x - s} ${y}Q${x} ${y} ${x} ${y - s}z" fill="${color}"/>`;

// A letter on a thick tile, by its centre.
const tile = (x: number, y: number, s: number, [face, edge, ink]: Paint, letter = '', turn = 0): string => put(x, y, `
  <rect x="${-s / 2}" y="${-s / 2 + s * 0.14}" width="${s}" height="${s}" rx="${s * 0.23}" fill="${edge}" stroke="${INK}" stroke-width="1.6"/>
  <rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="${s * 0.23}" fill="${face}"/>
  <rect x="${-s * 0.38}" y="${-s * 0.43}" width="${s * 0.76}" height="${s * 0.13}" rx="${s * 0.065}" fill="#fff" opacity=".6"/>
  ${letter && text(0, s * 0.27, s * 0.74, ink, letter)}`, turn);

// A plate lying flat, seen from above: numbers in Desliza y ordena, kilos in Fusiona pesos.
const disc = (x: number, y: number, r: number, face: string, dark: string, says: string, ink = '#fff'): string => put(x, y, `
  <circle cy="${r * 0.17}" r="${r}" fill="${dark}" stroke="${INK}" stroke-width="1.6"/><circle r="${r}" fill="${face}"/>
  <circle r="${r * 0.72}" fill="none" stroke="${dark}" stroke-width="${r * 0.11}" opacity=".75"/>
  <path d="M${-r * 0.86} ${-r * 0.1}A${r * 0.87} ${r * 0.87} 0 0 1 ${-r * 0.1} ${-r * 0.86}" fill="none" stroke="#fff" stroke-width="${r * 0.13}" opacity=".8"/>
  ${text(0, r * 0.33, r * 0.92, ink, says)}`);

const block = (x: number, y: number, s: number, face: string): string => `
  <rect x="${x}" y="${y}" width="${s}" height="${s}" rx="${s * 0.24}" fill="${face}" stroke="${INK}" stroke-width="1"/>
  <path d="M${x + s * 0.06} ${y + s * 0.62}h${s * 0.88}v${s * 0.12}q0 ${s * 0.2} ${-s * 0.2} ${s * 0.2}h${-s * 0.48}q${-s * 0.2} 0 ${-s * 0.2} ${-s * 0.2}z" fill="#000" opacity=".22"/>
  <rect x="${x + s * 0.14}" y="${y + s * 0.11}" width="${s * 0.72}" height="${s * 0.2}" rx="${s * 0.1}" fill="#fff" opacity=".62"/>`;

const card = (x: number, y: number, turn: number, fill: string, inside: string, rim: string): string => put(x, y, `
  <rect x="-17" y="-20" width="34" height="43" rx="6.5" fill="#000" opacity=".35"/>
  <rect x="-17" y="-22" width="34" height="43" rx="6.5" fill="${rim}" stroke="${INK}" stroke-width="1.6"/><rect x="-14.6" y="-19.6" width="29.2" height="38.2" rx="4.6" fill="${fill}"/>${inside}`, turn);

const RAYS = each(8, (i) => `<path d="M0 0L-3.4 -14.5H3.4z" transform="rotate(${i * 45})" fill="#fff" opacity=".2"/>`);
const PIPES: readonly (readonly [string, string, ...number[]])[] = [
  ['#ff4a4f', '#7a1020', 0, 1, 2, 3, 4, 11], ['#3d8bff', '#123c8c', 7, 8, 9, 10, 17, 18], ['#2fd36b', '#0c5c2b', 14, 15, 16, 23, 22, 21],
  ['#ffc42e', '#8a5200', 5, 6, 13, 12, 19], ['#b36bff', '#4d1c8c', 20, 27, 26, 25, 24],
];
const pipeAt = (cell: number): [number, number] => [9 + (cell % 7) * 17, 10.5 + Math.floor(cell / 7) * 17];

// A slab of the tower in perspective, by the centre of its top.
const slab = (x: number, y: number, hue: number): string => {
  const c = (light: number): string => `hsl(${hue} 88% ${light}%)`;
  return `<path d="M${x - 29} ${y}L${x} ${y + 13}V${y + 22}L${x - 29} ${y + 9}z" fill="${c(46)}"/><path d="M${x + 29} ${y}L${x} ${y + 13}V${y + 22}L${x + 29} ${y + 9}z" fill="${c(33)}"/>
    <path d="M${x - 29} ${y}L${x} ${y - 13}L${x + 29} ${y}L${x} ${y + 13}z" fill="${c(63)}"/><path d="M${x - 26.5} ${y}L${x} ${y - 11.8}L${x + 12} ${y - 6.4}" fill="none" stroke="#fff" stroke-width="1.3" opacity=".65"/>
    <ellipse cx="${x}" cy="${y}" rx="11.5" ry="5.1" fill="${c(52)}"/><ellipse cx="${x}" cy="${y + 0.5}" rx="4.6" ry="2" fill="${INK}"/>
    <path d="M${x - 29} ${y}L${x} ${y - 13}L${x + 29} ${y}V${y + 9}L${x} ${y + 22}L${x - 29} ${y + 9}z" fill="none" stroke="${INK}" stroke-width="1.6"/>`;
};

const sidePlate = (x: number, w: number, h: number, face: string, dark: string): string => `
  <rect x="${x}" y="${37 - h / 2}" width="${w}" height="${h}" rx="3.6" fill="${face}" stroke="${INK}" stroke-width="1.8"/>
  <path d="M${x + w * 0.62} ${38 - h / 2}h${w * 0.2}q${w * 0.12} 0 ${w * 0.12} 3v${h - 8}q0 3 ${-w * 0.12} 3h${-w * 0.2}z" fill="${dark}"/>
  <rect x="${x + w * 0.18}" y="${40 - h / 2}" width="${w * 0.17}" height="${h - 14}" rx="${w * 0.085}" fill="#fff" opacity=".6"/>`;

const arc = (from: number, to: number, r: number, cx: number, cy: number): string => {
  const at = (p: number): string => `${(cx - r * Math.cos(p * Math.PI)).toFixed(1)} ${(cy - r * Math.sin(p * Math.PI)).toFixed(1)}`;
  return `M${at(from)}A${r} ${r} 0 0 1 ${at(to)}`;
};

const LETTERS = ['KPESASR', 'UBICEPS', 'AFTLUZO', 'RBARRAT'];
const HEART_ROWS = ['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...'];

const SCENES: Record<Exclude<GameId, 'crowns' | 'munch'>, () => string> = {
  wordsearch: () => `
    <rect x="21.5" y="4.5" width="76" height="15" rx="7.5" fill="#ff9a2e"/><rect x="24" y="6" width="71" height="3.4" rx="1.7" fill="#fff" opacity=".45"/>
    ${LETTERS.map((row, r) => [...row].map((ch, c) => text(15 + c * 15, 16.4 + r * 17, 11.5, r === 0 && c > 0 && c < 6 ? '#3a1800' : '#cfe2ff', ch, r === 0 && c > 0 && c < 6 ? '' : ' opacity=".85"')).join('')).join('')}
    <path d="M97 58L108 69" stroke="${INK}" stroke-width="10"/><path d="M97 58L108 69" stroke="#ff9a2e" stroke-width="6.4"/><path d="M98.5 57.500L108 67" stroke="#ffd19a" stroke-width="1.6"/>
    <circle cx="86" cy="46" r="17" fill="#123a7a" stroke="${INK}" stroke-width="7.4"/><circle cx="86" cy="46" r="17" fill="none" stroke="#dbe6f5" stroke-width="4.2"/>
    ${text(86, 54, 23, '#fff', 'A')}<path d="M74 42Q76.5 34 84 32.5" stroke="#fff" stroke-width="2.4" fill="none" opacity=".75"/>`,

  crossword: () => `
    ${[...'BRAZO'].map((ch, c) => (c === 2 ? '' : tile(19 + c * 16.5, 26, 14.5, IVORY, ch))).join('')}
    ${[...'CASA'].map((ch, r) => tile(52, 9.5 + r * 16.5, 14.5, GREEN, ch)).join('')}
    ${put(98, 43, `<path d="M-5.5 -24H5.500V12L0 23L-5.5 12z" fill="#ffc42e" stroke="${INK}" stroke-width="2"/><path d="M1.8 -19H4.500V12L1.8 12z" fill="#e88e0c"/><path d="M-3.6 -17V11" stroke="#fff3b8" stroke-width="1.8"/>
      <path d="M-5.5 12L0 23L5.5 12Q2.8 9.8 0 12Q-2.8 9.8 -5.5 12z" fill="#ffe2bd" stroke="${INK}" stroke-width="1.6"/><path d="M-1.8 19.400L0 23L1.8 19.400z" fill="${INK}"/>
      <path d="M-5.5 -24V-27Q-5.5 -30 -2.5 -30H2.500Q5.5 -30 5.5 -27V-24z" fill="#ff6fa5" stroke="${INK}" stroke-width="2"/><path d="M-5.5 -21.500H5.5" stroke="#c9d3e0" stroke-width="3"/>`, 32)}
    ${spark(22, 54, 5, '#c4a8ff')}${spark(33, 62, 3)}`,

  hidden: () => `
    ${[...'PLAZA'].map((ch, c) => tile(22 + c * 19, 16, 15.5, c === 0 ? GREEN : c === 2 ? AMBER : GREY, ch)).join('')}
    ${glow(60, 47, 42, '#ffc55a', 0.07)}
    ${[...'PESAS'].map((ch, c) => tile(17 + c * 21.5, 46 - Math.sin((c / 4) * Math.PI) * 3, 19, GREEN, ch)).join('')}${spark(8, 32, 5, '#ffe9a8')}${spark(113, 34, 6)}${spark(106, 64, 3.5, '#ffe9a8')}`,

  pairs: () => `
    ${card(60, 32, 0, '#b3126a', `<path d="M-14 -4L4 -19M-14 10L14 -14M-6 18L14 0" stroke="#fff" stroke-width="1" opacity=".22"/>${put(0, 0, `<g transform="translate(-32 -32)">${goldDumbbell().replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g>`, 0, 0.4)}`, '#ffd27a')}
    ${[-1, 1].map((side) => card(60 + side * 27, 39, side * 13, ART_CLOTH.kettlebell, `<circle r="13" fill="#fff" opacity=".25"/>${RAYS}${pic('kettlebell', 0, 0, 27)}`, '#fff')).join('')}
    ${spark(60, 62, 5, '#ffe27a')}${spark(11, 13, 4)}${spark(109, 12, 5, '#ffe27a')}`,

  lift: () => `
    <path d="${arc(0, 1, 54, 60, 68)}" stroke="#fff" stroke-width="12.5" fill="none" opacity=".25" stroke-linecap="butt"/><path d="${arc(0, 1, 54, 60, 68)}" stroke="#04160c" stroke-width="10.5" fill="none" stroke-linecap="butt"/>
    <path d="${arc(0.56, 0.76, 54, 60, 68)}" stroke="#5cee94" stroke-width="14" fill="none" stroke-linecap="butt" opacity=".25"/><path d="${arc(0.56, 0.76, 54, 60, 68)}" stroke="#2fd873" stroke-width="8.5" fill="none" stroke-linecap="butt"/><path d="${arc(0.635, 0.685, 54, 60, 68)}" stroke="#eafff2" stroke-width="8.5" fill="none" stroke-linecap="butt"/>
    <path d="M80.7 26.500L88.4 10.5" stroke="${INK}" stroke-width="6"/><path d="M80.7 26.500L88.4 10.5" stroke="#ffe27a" stroke-width="3"/>
    <ellipse cx="60" cy="68.5" rx="34" ry="2.6" fill="#000" opacity=".5"/>
    <g stroke="${INK}" stroke-width="1.4"><path d="M52.5 52H67.500L70.5 60.500H62.200L60 56.500L57.8 60.500H49.500z" fill="#26345a"/><path d="M51 59.500H56.500L56 66H51.500zM63.5 59.500H69L68.5 66H64z" fill="#f2b98d"/><path d="M48.5 65.500H57V69H48.500zM63 65.500H71.500V69H63z" fill="#fff"/>
      <path d="M51 34Q60 31 69 34L68 53H52z" fill="#2f7bff"/><circle cx="60" cy="25.5" r="6.2" fill="#f2b98d"/><path d="M53.6 25Q53.4 18 60 18T66.4 25Q63.5 22.5 60 22.500T53.6 25z" fill="#3a2114"/></g>
    <path d="M54 23.600Q60 21.3 66 23.6" stroke="#ff4d5a" stroke-width="2.2" fill="none"/><path d="M57.6 26.500h.01M62.4 26.500h.01" stroke="${INK}" stroke-width="1.7"/><path d="M58.5 29Q60 30 61.5 29" stroke="${INK}" stroke-width=".9" fill="none"/>
    <path d="M24 51.500H96" stroke="${INK}" stroke-width="5"/><path d="M24 51.500H96" stroke="#dfe6ee" stroke-width="2.6"/>
    ${[[33, 26, '#ff4a4f', '#b3162c'], [27, 22, '#3d8bff', '#1c55c9'], [21.5, 16, '#ffc42e', '#d98200']].map(([x, h, face, dark]) => [Number(x), 120 - Number(x) - 5.5].map((at) => `<rect x="${at}" y="${51.5 - Number(h) / 2}" width="5.5" height="${h}" rx="1.8" fill="${face}" stroke="${INK}" stroke-width="1.4"/><path d="M${at + 4.2} ${53 - Number(h) / 2}V${50 + Number(h) / 2}" stroke="${dark}" stroke-width="1.3"/>`).join('')).join('')}
    <path d="M52.5 36.500L46.5 51M67.5 36.500L73.5 51" stroke="${INK}" stroke-width="7.4"/><path d="M52.5 36.500L46.5 51M67.5 36.500L73.5 51" stroke="#f2b98d" stroke-width="4.6"/>`,

  plates: () => `
    <rect x="-3" y="33.5" width="84" height="7" fill="#dfe7f1" stroke="${INK}" stroke-width="1.8"/><path d="M-2 38.700H80" stroke="#93a3b9" stroke-width="1.8"/>
    ${sidePlate(9, 13, 62, '#ff4a4f', '#c5162f')}${sidePlate(23, 13, 62, '#3d8bff', '#1c55c9')}${sidePlate(37, 11, 50, '#ffc42e', '#dd8500')}${sidePlate(49, 9, 38, '#2fce6d', '#138a43')}
    <rect x="59" y="27" width="8" height="20" rx="2.5" fill="#c9d3e0" stroke="${INK}" stroke-width="1.8"/><path d="M61.5 30V44" stroke="#fff" stroke-width="1.5"/>
    ${glow(97, 34, 24, '#ffc42e', 0.09)}
    ${put(97, 33, `<path d="M-14 -20H14Q18 -20 18 -16V12Q18 16 14 16H-3L-11 24L-10 16H-14Q-18 16 -18 12V-16Q-18 -20 -14 -20z" fill="#fff6e3" stroke="${INK}" stroke-width="2"/>${text(0, 1.5, 21, '#e5383f', '?')}${text(0, 12, 9.5, '#3b2208', 'KG')}`, 5)}`,

  stopwatch: () => `
    <rect x="54.5" y="1" width="11" height="9" rx="2.6" fill="#c9d3e0" stroke="${INK}" stroke-width="1.8"/><path d="M57.5 3.500V8" stroke="#fff" stroke-width="1.6"/>
    ${put(60, 41, `<rect x="-4" y="-37" width="8" height="7" rx="2" fill="#93a3b9" stroke="${INK}" stroke-width="1.8"/>`, 42)}
    <circle cx="60" cy="41" r="31.5" fill="#c9d3e0" stroke="${INK}" stroke-width="2"/><path d="M81.5 20A30 30 0 1 1 36 59A34 34 0 0 0 81.5 20z" fill="#8494ab"/><path d="M32.5 37A28.5 28.5 0 0 1 51 14" stroke="#fff" stroke-width="2.6" fill="none"/>
    <circle cx="60" cy="41" r="24.5" fill="#052733" stroke="${INK}" stroke-width="1.8"/><path d="M60 41V16.500A24.5 24.5 0 0 1 83.3 33.500z" fill="#6be5ff" opacity=".16"/>
    ${each(12, (i) => `<path d="M60 19.500V${i % 3 ? 22 : 24.5}" stroke="#d2f8ff" stroke-width="${i % 3 ? 1.2 : 2.2}" transform="rotate(${i * 30} 60 41)"/>`)}
    ${[-34, -22, -11].map((turn, i) => `<path d="M60 41V22" stroke="#43dd86" stroke-width="2.8" opacity="${0.14 + i * 0.12}" transform="rotate(${64 + turn} 60 41)"/>`).join('')}<path d="M60 41V21.5" stroke="#43dd86" stroke-width="3.2" transform="rotate(64 60 41)"/><circle cx="60" cy="41" r="3.4" fill="#43dd86"/>
    ${text(59.5, 59, 13, '#fff', '?,??')}${spark(101, 17, 6, '#6be5ff')}${spark(17, 53, 5)}${spark(108, 56, 3.5)}`,

  sequence: () => `<g transform="rotate(-9 60 36)">${each(12, (i) => {
    const [x, y] = [13 + (i % 4) * 31.5, 4.5 + Math.floor(i / 4) * 31.5];
    const names: ArtName[] = ['dumbbell', 'timer', 'coffee', 'star', 'trophy', 'heart', 'target', 'kettlebell', 'mountain', 'star', 'dumbbell', 'timer'];
    const color = SQ_COLORS[[0, 2, 7, 6, 3, 4, 5, 1, 8, 6, 0, 2][i]];
    const lit = i === 5;
    return lit ? '' : `<rect x="${x - 13.5}" y="${y - 10.5}" width="27" height="27" rx="6.5" fill="#0b0305"/><rect x="${x - 13.5}" y="${y - 13.5}" width="27" height="27" rx="6.5" fill="${color}"/><rect x="${x - 13.5}" y="${y - 13.5}" width="27" height="27" rx="6.5" fill="#14060a" opacity=".46"/><rect x="${x - 11}" y="${y - 12}" width="22" height="6" rx="3" fill="#fff" opacity=".24"/>${pic(names[i], x, y, 19)}`;
  })}${glow(44.5, 36, 32, '#4b8dff', 0.17)}<rect x="29" y="20.5" width="31" height="31" rx="7.5" fill="#5b98ff" stroke="#fff" stroke-width="2.4"/><circle cx="44.5" cy="36" r="12.5" fill="#fff" opacity=".45"/>${pic('heart', 44.5, 36, 24)}</g>`,

  anagram: () => `
    ${each(5, (c) => `<rect x="${16.5 + c * 18}" y="47" width="15" height="17" rx="4" fill="#000" opacity=".42"/><rect x="${16.5 + c * 18}" y="47" width="15" height="17" rx="4" fill="none" stroke="#fff" stroke-width="1.1" opacity=".28"/>`)}
    ${tile(24, 53.5, 15.5, GREEN, 'B')}${tile(42, 53.5, 15.5, GREEN, 'A')}
    <path d="M62 34Q61 40 60 45M83 36Q80 41 78.5 45M101 31Q100 39 97.5 45" stroke="#ffc890" stroke-width="1.7" stroke-dasharray=".1 4" fill="none"/>
    ${tile(63, 20, 19, IVORY, 'R', 12)}${tile(86, 25, 17.5, IVORY, 'R', -10)}${tile(105, 17, 18.5, IVORY, 'A', 16)}
    ${spark(33, 32, 5, '#ffe9a8')}${spark(17, 18, 4)}${spark(44, 14, 3, '#ffe9a8')}`,

  parking: () => `
    <rect x="-4" y="2" width="114" height="68" rx="8" fill="#2f3747" stroke="#ffc42e" stroke-width="2.4"/><rect x="107" y="27" width="16" height="19" fill="#1f5c3b"/><path d="M109 28V45" stroke="#2f3747" stroke-width="5"/>
    ${each(4, (c) => `<path d="M${23 + c * 21} 5V67" stroke="#fff" stroke-width=".9" opacity=".16"/>`)}<path d="M112 32L116 36.500L112 41M117 32L121 36.500L117 41" stroke="#7dffb0" stroke-width="2.2" fill="none"/>
    ${([[4, 7, 40, 19, 1], [46, 7, 61, 19, 1], [4, 28, 19, 40, 0], [46, 28.5, 40, 19, 1], [25, 49.5, 40, 19, 1], [67, 49.5, 40, 19, 1]] as const).map(([x, y, w, h]) => `<rect x="${x + 1}" y="${y + 1.5}" width="${w - 1}" height="${h - 1}" rx="6" fill="#000" opacity=".4"/>`).join('')}
    ${nest(vehicleSvg(2, true, '#2f9bff'), 2, 5, 42)}${nest(vehicleSvg(3, true, '#ffb21a'), 44, 5, 63)}${nest(vehicleSvg(2, false, '#a56bff'), 2, 26, 21)}
    ${nest(vehicleSvg(2, true, '#2fce6d'), 23, 47.5, 42)}${nest(vehicleSvg(2, true, '#19c3b0'), 65, 47.5, 42)}${nest(vehicleSvg(2, true, '#f0353f', true), 48, 26, 42)}`,

  boarding: () => `
    <rect y="55" width="120" height="17" fill="#2c3440"/><rect y="53" width="120" height="3.6" fill="#8b98a8"/><path d="M4 65H120" stroke="#fff" stroke-width="1.6" stroke-dasharray="9 8" opacity=".5"/>
    ${nest(busSvg(2, 3), 2, 11, 86)}
    ${nest(person(0), 74, 32, 23)}${nest(person(3), 96, 36, 20)}
    <path d="M110 34V12" stroke="${INK}" stroke-width="4.2"/><path d="M110 34V12" stroke="#c9d3e0" stroke-width="2"/><rect x="101.5" y="3.5" width="17" height="17" rx="4.5" fill="#2f7bff" stroke="${INK}" stroke-width="1.8"/><rect x="103.5" y="5.5" width="13" height="13" rx="3" fill="none" stroke="#fff" stroke-width="1.2"/>${text(110, 16.5, 12, '#fff', 'P')}`,

  flow: () => `
    ${each(28, (i) => `<rect x="${pipeAt(i)[0] - 7.7}" y="${pipeAt(i)[1] - 7.7}" width="15.4" height="15.4" rx="3.6" fill="#000" opacity=".4"/>`)}
    ${PIPES.map(([color, dark, ...cells]) => {
      const line = `M${cells.map((cell) => pipeAt(cell).join(' ')).join('L')}`;
      return `<g fill="none"><path d="${line}" stroke="${color}" stroke-width="14.5" opacity=".28"/><path d="${line}" stroke="${dark}" stroke-width="9.6"/><path d="${line}" stroke="${color}" stroke-width="7"/><path d="${line}" stroke="#fff" stroke-width="1.7" opacity=".75"/></g>
        ${[cells[0], cells[cells.length - 1]].map(pipeAt).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6.7" fill="${color}" stroke="#fff" stroke-width="1.5"/><path d="M${x + 4.6} ${y - 3.2}A5.7 5.7 0 0 1 ${x - 3.2} ${y + 4.6}A7 7 0 0 0 ${x + 4.6} ${y - 3.2}z" fill="${dark}" opacity=".6"/><ellipse cx="${x - 2.2}" cy="${y - 2.6}" rx="2.3" ry="1.5" transform="rotate(-38 ${x - 2.2} ${y - 2.6})" fill="#fff" opacity=".9"/>`).join('')}`;
    }).join('')}`,

  lights: () => {
    const lit = new Set([2, 6, 7, 8, 12]);
    const lamp = (i: number): string => {
      const [x, y, on] = [16 + (i % 5) * 22, 14 + Math.floor(i / 5) * 22, lit.has(i)];
      return `<circle cx="${x}" cy="${y + 1.6}" r="9.6" fill="${on ? '#a35a00' : '#0a0830'}" stroke="${INK}" stroke-width="1.6"/><circle cx="${x}" cy="${y}" r="9.6" fill="${on ? '#ffc42e' : '#2e2a80'}"/><circle cx="${x}" cy="${y}" r="6.6" fill="${on ? '#fff3b0' : '#1c1859'}"/>
        <path d="M${x - 7} ${y - 1.5}A7.2 7.2 0 0 1 ${x - 1.5} ${y - 7}" stroke="#fff" stroke-width="1.7" fill="none" opacity="${on ? 0.95 : 0.4}"/>`;
    };
    const all = Array.from({ length: 15 }, (_, i) => i);
    return `${all.filter((i) => lit.has(i)).map((i) => glow(16 + (i % 5) * 22, 14 + Math.floor(i / 5) * 22, 19, '#ffd34d', 0.11)).join('')}${all.map(lamp).join('')}`;
  },

  slide: () => `
    <rect x="5" y="3" width="110" height="66" rx="13" fill="#000" opacity=".38"/>
    ${([[26, 20, '#ff4a4f', '#a8152b'], [60, 20, '#ff8a2b', '#b34a00'], [94, 20, '#ffc42e', '#b57200'], [26, 51, '#2fce6d', '#0f7a3c']] as const).map(([x, y, face, dark], i) => disc(x, y, 14, face, dark, String(i + 1))).join('')}
    <circle cx="94" cy="52" r="14" fill="#000" opacity=".4"/><circle cx="94" cy="52" r="12.5" fill="none" stroke="#6cf4bf" stroke-width="1.7" stroke-dasharray="3.4 4.2" opacity=".9"/>
    <path d="M46 44H41M45 51H38M46 58H41" stroke="#fff" stroke-width="2" opacity=".55"/>${disc(66, 51, 14, '#3d8bff', '#1c4fb8', '5')}<path d="M86.5 51.500H99M94 46L99.5 51.500L94 57" stroke="#6cf4bf" stroke-width="3" fill="none"/>`,

  fit: () => {
    const at = (c: number): number => 6.5 + c * 12;
    const paint = ['#ff5d5d', '#ff9838', '#ffd23f', '#41d67c', '', '#35c8f0', '#6d8bff', '#ff5d5d', '#ffd23f'];
    const piece: readonly (readonly [number, number])[] = [[3, 0], [4, 0], [5, 0], [4, 1]];
    return `
      <rect x="2" y="43.5" width="116" height="40" rx="7" fill="#000" opacity=".36"/>
      ${paint.map((color, c) => (color ? block(at(c), 58.5, 11.3, color) : '')).join('')}${[['#41d67c', 0], ['#35c8f0', 1], ['#c77dff', 7], ['#ff9838', 8]].map(([color, c]) => block(at(Number(c)), 46.5, 11.3, String(color))).join('')}
      ${piece.map(([c, r]) => `<rect x="${at(c) + 0.6}" y="${47.1 + r * 12}" width="10.1" height="10.1" rx="2.5" fill="#c77dff" opacity=".32" stroke="#e9c9ff" stroke-width="1"/>`).join('')}
      <path d="M42 36V41M60.5 38V42.500M79 36V41" stroke="#fff" stroke-width="1.9" opacity=".5"/>
      ${put(0, 0, `<g transform="rotate(-6 60 20)">${piece.map(([c, r]) => block(at(c) - 1.5 + (c - 4) * 0.9, 6 + r * 13, 12.6, '#c77dff')).join('')}</g>`)}
      ${spark(22, 20, 5.5, '#ff9db4')}${spark(99, 15, 6.5)}${spark(106, 32, 3.5, '#ff9db4')}${spark(14, 34, 3)}`;
  },

  nono: () => `
    <rect x="6" y="2.5" width="108" height="67" rx="9" fill="#000" opacity=".32"/>
    ${HEART_ROWS.map((row, r) => `<rect x="11" y="${7 + r * 10}" width="22" height="8.8" rx="2.8" fill="#fff" opacity=".14"/>${text(22, 14.2 + r * 10, 7.8, '#fff', ['2 2', '7', '7', '5', '3', '1'][r])}
      ${[...row].map((cell, c) => { const [x, y] = [37 + c * 10.4, 7 + r * 10]; return cell === '#' ? block(x, y, 9.3, '#ee5cff') : `<rect x="${x}" y="${y}" width="9.3" height="9.3" rx="2.3" fill="#000" opacity=".38"/>`; }).join('')}`).join('')}
    ${spark(103, 55, 6, '#ffe27a')}${spark(43, 60, 4)}`,

  stack: () => `
    ${each(16, (i) => `<circle cx="${(i * 37.7) % 120}" cy="${(i * 23.3) % 40}" r="${0.5 + (i % 3) * 0.3}" fill="#fff" opacity="${0.4 + (i % 4) * 0.15}"/>`)}<circle cx="101" cy="15" r="7.5" fill="#ffe9b8"/><circle cx="104" cy="13" r="6.3" fill="#7d3213"/>
    ${each(9, (i) => `<rect x="${i * 14 - 3}" y="${44 + ((i * 29) % 15)}" width="12" height="40" rx="1.5" fill="#2a0c08"/>${each(3, (k) => `<rect x="${i * 14 + (k % 2) * 4}" y="${48 + ((i * 29) % 15) + k * 6}" width="2" height="2.6" fill="#ffc42e" opacity="${(i + k) % 3 ? 0.75 : 0.15}"/>`)}`)}
    ${each(4, (i) => slab(62, 66 - i * 9, 350 + i * 19))}
    <path d="M14 13L4 8.500M19 23L6 17M29 29L18 24" stroke="#fff" stroke-width="1.8" opacity=".5"/>${slab(43, 18.5, 50)}`,

  merge: () => `
    <path d="M3.5 6V62Q3.5 69.5 11 69.500H109Q116.5 69.5 116.5 62V6" fill="#000" fill-opacity=".28" stroke="#fff" stroke-width="2.2" stroke-opacity=".4"/>
    ${disc(107.5, 60, 7.2, '#eef3f9', '#a9b5c6', '5', '#1e293b')}${disc(25, 49, 18.5, '#ff4a4f', '#a8152b', '25')}${disc(61, 53, 15, '#3d8bff', '#1c4fb8', '20')}${disc(88, 55, 12.2, '#ffc42e', '#b57200', '15')}
    ${glow(61, 21, 27, '#ffe27a', 0.13)}${each(10, (i) => `<path d="M61 1.500V-3" stroke="#ffe27a" stroke-width="2.2" transform="rotate(${i * 36} 61 21)"/>`)}
    ${disc(51.5, 20.5, 10.5, '#2fce6d', '#0f7a3c', '10')}${disc(71, 20.5, 10.5, '#2fce6d', '#0f7a3c', '10')}${spark(61.3, 9.5, 7)}${disc(103, 36, 6.6, '#5a6a82', '#273142', '2,5')}`,

  rope: () => `
    <rect y="54" width="120" height="18" fill="#2f63c4"/><path d="M0 54H120" stroke="#9cc6ff" stroke-width="1.4"/>
    <path d="M0 26Q60 29 120 26" stroke="#35b6ff" stroke-width="2.6" fill="none"/><path d="M0 36Q60 39 120 36" stroke="#fff" stroke-width="2.6" fill="none" opacity=".9"/><path d="M0 46Q60 49 120 46" stroke="#ff4a6a" stroke-width="2.6" fill="none"/>
    ${[7, 113].map((x) => `<rect x="${x - 4}" y="18" width="8" height="40" rx="2.5" fill="#e5383f" stroke="${INK}" stroke-width="1.7"/><path d="M${x - 1.6} 22V54" stroke="#ff9a9a" stroke-width="1.5"/>`).join('')}
    <path d="M46 -4H74L92 58H28z" fill="#fff" opacity=".13"/><ellipse cx="60" cy="65" rx="${17}" ry="2.8" fill="#000" opacity=".4"/>
    <g stroke="${INK}" stroke-width="1.5"><path d="M54 38H60V50L58.5 56H54zM60 38H66V56H61.500L60 50z" fill="#f2b98d"/><path d="M52 34H68L69 45H61.500L60 41L58.5 45H51z" fill="#26345a"/><path d="M50 54.500H59V58.500H50zM61 54.500H70V58.500H61z" fill="#ff5a5f"/>
      <path d="M51 21.500Q60 18.5 69 21.500L68 36H52z" fill="#6fc3ff"/><circle cx="60" cy="11.5" r="7.2" fill="#f2b98d"/><path d="M52.6 11.500Q52 3 60 3T67.4 11.500Q64 7.5 60 7.800T52.6 11.500z" fill="#2b1a10"/></g>
    <path d="M57.4 12.500h.01M62.6 12.500h.01" stroke="${INK}" stroke-width="1.9"/><path d="M57.5 15Q60 17.2 62.5 15" stroke="${INK}" stroke-width="1.1" fill="none"/>
    <path d="M52.5 24L42.5 35M67.5 24L77.5 35" stroke="${INK}" stroke-width="6.8"/><path d="M52.5 24L42.5 35M67.5 24L77.5 35" stroke="#f2b98d" stroke-width="4"/>
    <g fill="none"><path d="M41 35C26 78 94 78 79 35" stroke="#ffd84a" stroke-width="8" opacity=".25"/><path d="M41 35C26 78 94 78 79 35" stroke="${INK}" stroke-width="5"/><path d="M41 35C26 78 94 78 79 35" stroke="#ffd23f" stroke-width="2.7"/><path d="M41.5 37L43 32M78.5 37L77 32" stroke="${INK}" stroke-width="7"/><path d="M41.5 37L43 32M78.5 37L77 32" stroke="#ff4a6a" stroke-width="4"/></g>
    ${put(98, 14, text(0, 4, 17, '#ffe27a', '×2', ` stroke="${INK}" stroke-width="3.4" paint-order="stroke"`), 10)}${spark(24, 14, 5, '#7fd0ff')}`,

  sprint: () => `
    <path d="M0 24H120V72H0z" fill="#1f7a45"/><path d="M0 24H120" stroke="#fff" stroke-width="1" opacity=".5"/>${each(20, (i) => `<rect x="${i * 6.2}" y="${14 + ((i * 7) % 5)}" width="5" height="11" rx="2.5" fill="${['#7a2a2a', '#93383a', '#5f1d22'][i % 3]}"/>`)}
    <path d="M47 24H73L134 72H-14z" fill="#d9483b"/><path d="M47 24L-14 72M55.7 24L35.5 72M64.3 24L84.5 72M73 24L134 72" stroke="#fff" stroke-width="1.6"/>
    <g stroke="${INK}" stroke-width="1.3"><path d="M87 41V50M104 41V50" stroke-width="3.4"/><rect x="83" y="34.5" width="25" height="7.5" rx="2" fill="#fff"/><path d="M89 35L86 41.500M97 35L94 41.500M105 35L102 41.5" stroke="#ff4a4f" stroke-width="3.4"/></g>
    <path d="M2 36H16M-2 46H10M4 56H15" stroke="#fff" stroke-width="2.6" opacity=".75"/>
    ${[[15, 66, 6], [24, 68, 4.5], [7, 69, 4.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffd9c4" opacity=".75"/>`).join('')}<ellipse cx="50" cy="66" rx="25" ry="3" fill="#000" opacity=".35"/>${pic('shoe', 48, 41, 56, -13)}`,
};

// The light of the stage: two beams from above.
const BEAMS = '<path d="M28 -4H44L22 76H-22zM76 -4H92L142 76H98z" fill="#fff" opacity=".07"/>';

// The throne room and the chase bring a backdrop of their own.
const PAINTED = {
  // The board as an enamel floor and, on its cushion under the light, the crown still to be placed.
  crowns: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <defs>
        <radialGradient id="cra-bg" cx=".5" cy=".3" r=".8"><stop offset="0" stop-color="#b8304f"/><stop offset=".55" stop-color="#6b152f"/><stop offset="1" stop-color="#2c0714"/></radialGradient>
        <radialGradient id="cra-glow"><stop offset="0" stop-color="#ffe9a8" stop-opacity=".85"/><stop offset=".45" stop-color="#ffd166" stop-opacity=".3"/><stop offset="1" stop-color="#ffd166" stop-opacity="0"/></radialGradient>
        <linearGradient id="cra-fade" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2c0714" stop-opacity=".5"/><stop offset=".5" stop-color="#2c0714" stop-opacity="0"/></linearGradient>
        <linearGradient id="cra-cushion" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5f7d"/><stop offset=".5" stop-color="#d3264a"/><stop offset="1" stop-color="#7d0f2a"/></linearGradient>
      </defs>
      <rect width="120" height="72" fill="url(#cra-bg)"/>
      <path d="${Array.from({ length: 11 }, (_, k) => `M${k * 12} 0q${k % 2 ? 2.5 : -2.5} 22 0 46`).join('')}" fill="none" stroke="#22050f" stroke-opacity=".38" stroke-width="3.5"/>
      ${(() => {
        // The floor goes away from us: straight lines that meet far behind the crown.
        const paint = ['#c42548', '#18a3b5', '#e8693a', '#2c62d6', '#1b9a5f', '#8446d0', '#c9bab4'];
        const map = ['0011122', '0331442', '5334466', '5534466'];
        const rows = [42, 47, 54, 63, 75];
        const at = (r: number, c: number): string => `${(60 + (c - 3.5) * (13 + (rows[r] - 42) * 0.42)).toFixed(1)} ${rows[r]}`;
        const quad = (r: number, c: number): string => `M${at(r, c)}L${at(r, c + 1)}L${at(r + 1, c + 1)}L${at(r + 1, c)}Z`;
        const tiles = map.map((row, r) => [...row].map((k, c) => `<path d="${quad(r, c)}" fill="${paint[Number(k)]}" stroke="#000" stroke-opacity=".25" stroke-width=".7"/><path d="M${at(r, c)}L${at(r, c + 1)}" stroke="#fff" stroke-opacity=".35" stroke-width=".6"/>`).join('')).join('');
        const wire = map.map((row, r) => [...row].map((k, c) => (row[c + 1] && row[c + 1] !== k ? `M${at(r, c + 1)}L${at(r + 1, c + 1)}` : '') + (map[r + 1] && map[r + 1][c] !== k ? `M${at(r + 1, c)}L${at(r + 1, c + 1)}` : '')).join('')).join('');
        const edge = `M${at(4, 0)}L${at(0, 0)}L${at(0, 7)}L${at(4, 7)}`;
        return `${tiles}<path d="${wire}${edge}" fill="none" stroke="#472605" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/><path d="${wire}${edge}" fill="none" stroke="#f2b93f" stroke-width="1.2" stroke-linejoin="round" stroke-linecap="round"/><path d="M${at(4, 0)}L${at(0, 0)}L${at(0, 7)}L${at(4, 7)}Z" fill="url(#cra-fade)"/>`;
      })()}
      <path d="M46-4H74L98 58H22Z" fill="#ffe9a8" opacity=".13"/>
      <circle cx="60" cy="27" r="34" fill="url(#cra-glow)"/>
      <ellipse cx="60" cy="60.5" rx="29" ry="4" fill="#12030a" opacity=".55"/>
      <path d="M33.5 48.5Q46 45 60 45T86.5 48.5Q84 53.5 87 59.5Q74 62.5 60 62.5T33 59.5Q36 53.5 33.5 48.5Z" fill="url(#cra-cushion)" stroke="#4b0717" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M35.5 54Q48 57 60 57T84.5 54" fill="none" stroke="#ffd166" stroke-width="1.1"/><path d="M41 49.5Q50 47.2 58 47.2" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" stroke-linecap="round"/>
      ${[[33.5, 48.5], [86.5, 48.5], [33, 59.5], [87, 59.5]].map(([x, y]) => `<path d="M${x - 1.6} ${y + 1}h3.2l1 4.6h-5.2Z" fill="#e2aa3a" stroke="#4b2505" stroke-width=".6"/><circle cx="${x}" cy="${y}" r="1.9" fill="#ffe08a" stroke="#4b2505" stroke-width=".6"/>`).join('')}
      <ellipse cx="60" cy="49.5" rx="15" ry="2.3" fill="#4b0717" opacity=".6"/>
      <g transform="translate(37.2 5.5) scale(1.9)">${CROWN}</g>
      ${[[27, 17, 1], [93, 13, 1.25], [88, 33, 0.7], [34, 36, 0.65]].map(([x, y, k]) => `<path transform="translate(${x} ${y}) scale(${k})" d="M0-5Q.7-.7 5 0 .7.7 0 5-.7.7-5 0-.7-.7 0-5Z" fill="#fff3c4"/>`).join('')}
    </svg>`,
  // Two pillows just out of bed after the kettlebell, which is about to reach a shake.
  munch: `<svg viewBox="0 0 120 72" aria-hidden="true">
      <defs>
        <radialGradient id="mua-floor" cx=".6" cy=".5" r=".75"><stop offset="0" stop-color="#3a4c80"/><stop offset="1" stop-color="#10162d"/></radialGradient>
        <radialGradient id="mua-bell" cx=".34" cy=".3" r=".8"><stop offset="0" stop-color="#ffb39c"/><stop offset=".42" stop-color="#ff6442"/><stop offset="1" stop-color="#bf3218"/></radialGradient>
        <radialGradient id="mua-pink" cx=".36" cy=".32" r=".8"><stop offset="0" stop-color="#ffc9e0"/><stop offset=".5" stop-color="#ff8fbd"/><stop offset="1" stop-color="#cf4f8c"/></radialGradient>
        <radialGradient id="mua-gold" cx=".36" cy=".32" r=".8"><stop offset="0" stop-color="#fff0b8"/><stop offset=".5" stop-color="#ffd45e"/><stop offset="1" stop-color="#cc901f"/></radialGradient>
        <radialGradient id="mua-glow"><stop offset="0" stop-color="#ff6eb9" stop-opacity=".85"/><stop offset="1" stop-color="#ff6eb9" stop-opacity="0"/></radialGradient>
        <clipPath id="mua-bite"><path d="M-1.5 1.5L10.3-8A13.2 13.2 0 1 0 10.3 9.8Z"/></clipPath>
      </defs>
      <rect width="120" height="72" fill="url(#mua-floor)"/>
      ${Array.from({ length: 60 }, (_, i) => `<rect x="${((i * 0.754877) % 1 * 120).toFixed(1)}" y="${(14 + (i * 0.56984) % 1 * 50).toFixed(1)}" width="${1 + (i % 3) * 0.4}" height=".9" rx=".3" fill="${i % 6 ? '#6d86c6' : '#e7c56a'}" opacity=".35"/>`).join('')}
      ${[[-6, 78, -3], [97, 130, -3], [-6, 40, 65], [59, 130, 65]].map(([a, b, y]) => `<rect x="${a}" y="${y + 6}" width="${b - a}" height="14" rx="7" fill="#000" opacity=".35"/><rect x="${a}" y="${y + 3}" width="${b - a}" height="13" rx="6.5" fill="#1d3a80"/><rect x="${a}" y="${y - 1}" width="${b - a}" height="13" rx="6.5" fill="#3f78ea"/><rect x="${a + 2.6}" y="${y + 1.6}" width="${b - a - 5.2}" height="7.8" rx="3.9" fill="none" stroke="#6fa0ff" stroke-width="1"/><path d="M${a + 7} ${y + 1.2}H${b - 7}" stroke="#fff" stroke-opacity=".5" stroke-width="1.2" stroke-linecap="round"/>`).join('')}
      <path d="M25 30h12M22 44h11M44 25h7M42 50h8" stroke="#fff" stroke-opacity=".3" stroke-width="1.5" stroke-linecap="round"/>
      ${[[90.5, 38], [87.5, 17], [87.5, 5], [49.5, 62], [49.5, 70]].map(([x, y]) => `<ellipse cx="${x + 0.3}" cy="${y + 2.4}" rx="2.4" ry="1" fill="#000" opacity=".4"/><circle cx="${x}" cy="${y}" r="2.5" fill="#e59a2b"/><circle cx="${x - 0.2}" cy="${y - 0.3}" r="1.9" fill="#ffd98a"/><circle cx="${x - 0.8}" cy="${y - 0.9}" r=".7" fill="#fffdf0"/>`).join('')}
      <circle cx="106" cy="38" r="17" fill="url(#mua-glow)"/><ellipse cx="106" cy="50" rx="6" ry="1.8" fill="#000" opacity=".45"/>
      <g transform="translate(106 38) rotate(8)" stroke-linejoin="round">
        <path d="M-6-5H6L4.8 10.5H-4.8Z" fill="#ff5fae" stroke="#5e1440" stroke-width="1.7"/><path d="M-5.7-5H5.7L5.4-1.4H-5.4Z" fill="#ffd9ec"/><path d="M-3.7-3.5l.6 12" stroke="#fff" stroke-opacity=".6" stroke-width="1.5" stroke-linecap="round"/>
        <path d="M2-.6-1.6 4.2H.7L-.5 8.5 3.3 3H1Z" fill="#fff"/><rect x="-7.2" y="-9" width="14.4" height="4.4" rx="1.5" fill="#f4f6ff" stroke="#5e1440" stroke-width="1.5"/><rect x="-.5" y="-11.5" width="4.6" height="2.9" rx=".9" fill="#ffc62e" stroke="#5e1440" stroke-width="1"/>
      </g>
      ${[['mua-gold', '#8f5c0a', '#ffd45e', 'translate(12 41) rotate(-7) scale(.92)', '<g fill="#ff6f91" stroke="#8d2142" stroke-width="1.1"><rect x="-10.5" y="-15" width="6" height="5.4" rx="1.7" transform="rotate(-10 -7 -12)"/><rect x="-3" y="-16.5" width="6" height="5.4" rx="1.7"/><rect x="4.5" y="-15" width="6" height="5.4" rx="1.7" transform="rotate(10 7 -12)"/></g>', 1.1],
        ['mua-pink', '#8f2358', '#ff8fbd', 'translate(37 36) rotate(6)', '<path d="M10-10Q5.6-24-5-22.5-15-21-15.5-12.5-8.5-17-10-10Z" fill="#7b5cf0" stroke="#37237f" stroke-width="1.3" stroke-linejoin="round"/><path d="M-9.5-9.8Q0-12.5 9.5-9.8" fill="none" stroke="#37237f" stroke-width="4.6" stroke-linecap="round"/><path d="M-9.5-9.8Q0-12.5 9.5-9.8" fill="none" stroke="#fff6dd" stroke-width="2.9" stroke-linecap="round"/><circle cx="-15.5" cy="-11" r="2.9" fill="#fff6dd" stroke="#37237f" stroke-width="1.1"/>', 2.6]].map(([fill, seam, lid, move, wear, yawn]) => `<g transform="${move}">
        <ellipse cy="15" rx="12" ry="2.4" fill="#000" opacity=".4"/>
        <path d="M-13.5-12.4Q-5-10 0-10.5 5-10 13.5-12.4 10.8 0 13.5 13.2 5 11.3 0 11.9-5 11.3-13.5 13.2-10.8 0-13.5-12.4Z" fill="url(#${fill})" stroke="${seam}" stroke-width="1.7" stroke-linejoin="round"/>
        <ellipse cx="-8" cy="5" rx="2" ry="1.3" fill="#ff506e" opacity=".45"/><ellipse cx="8.5" cy="5" rx="2" ry="1.3" fill="#ff506e" opacity=".45"/>
        ${[-4, 5].map((x) => `<circle cx="${x}" cy=".3" r="3.5" fill="#fff" stroke="#241a35" stroke-width=".9"/><circle cx="${x + 1.3}" cy="1" r="1.8" fill="#241a35"/><path d="M${x - 3.9} 0a3.9 3.9 0 0 1 7.8 0Z" fill="${lid}"/><path d="M${x - 3.9} 0h7.8" stroke="#241a35" stroke-width="1.1" stroke-linecap="round"/>`).join('')}
        <ellipse cx=".5" cy="7.3" rx="${1.3 + Number(yawn) * 0.35}" ry="${yawn}" fill="#4a1430"/>${wear}</g>`).join('')}
      <ellipse cx="69" cy="54" rx="12.5" ry="2.6" fill="#000" opacity=".45"/>
      <g transform="translate(69 39) rotate(-5)" stroke-linecap="round" stroke-linejoin="round">
        ${[['#2b3350', 6.4], ['#a3aec6', 3.9]].map(([paint, width]) => `<path d="M-9-6C-14-15.5-10-18.5-4.5-18.5H3C8.5-18.5 12.5-15.5 7.5-6" fill="none" stroke="${paint}" stroke-width="${width}"/>`).join('')}<path d="M-11-11.5C-11.5-17.5-8-19-4.5-19H2.5" fill="none" stroke="#f4f7ff" stroke-width="1.4"/>
        <circle r="13" fill="#3f0a10"/><ellipse cx="6" cy="6.5" rx="6.5" ry="3.6" transform="rotate(24 6 6.5)" fill="#ff7f93"/>
        <path d="M-1.5 1.5L10.3-8A13.2 13.2 0 1 0 10.3 9.8Z" fill="url(#mua-bell)" stroke="#6b190b" stroke-width="1.9"/>
        <path d="M4.5-1.8L9.6-5.9" stroke="#fff" stroke-width="2.3"/>
        <g clip-path="url(#mua-bite)" fill="none"><path d="M-14-6.5Q0-12.5 14-6.5" stroke="#fff" stroke-width="3.8"/><path d="M-14-6.5Q0-12.5 14-6.5" stroke="#2f6bff" stroke-width="1.4"/></g>
        <ellipse cx="-8" cy="1.5" rx="1.5" ry="3.4" transform="rotate(24 -8 1.5)" fill="#fff" opacity=".6"/>
        <circle cx="1.5" cy="-4.2" r="3.7" fill="#fff" stroke="#241a35" stroke-width=".9"/><circle cx="2.7" cy="-3.9" r="1.9" fill="#241a35"/><circle cx="3.2" cy="-4.6" r=".65" fill="#fff"/><path d="M-2.5-9L5-7" stroke="#241a35" stroke-width="1.8"/>
      </g>
    </svg>`,
};
export function coverHtml(id: GameId): string {
  if (id === 'crowns' || id === 'munch') return PAINTED[id];
  return `<svg viewBox="0 0 120 72" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${BEAMS}${SCENES[id]()}</svg>`;
}
