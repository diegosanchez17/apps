// The drawings behind Dibujo oculto: each one sits on the 5×5 squares of its picture in nono.ts (20 units per
// square), so what comes out is what was being filled in. Drawn for this app.

import { NN_PICTURES, type NonoGame } from './nono';

// Two stops of the ground, then the drawing on a 100×100 square.
interface Drawing { ground: [string, string]; art: string }

const DRAWINGS: Record<string, Drawing> = {
  'una pesa': {
    ground: ['#7dd3c8', '#2f9e93'],
    art: `<ellipse cx="50" cy="84" rx="42" ry="4" fill="#1f7a71" opacity=".5"/>
      <rect x="6" y="44" width="88" height="12" rx="5" fill="#dfe6ee"/><rect x="6" y="51" width="88" height="5" rx="2.5" fill="#9fb0c3"/>
      <rect x="3" y="21" width="15" height="58" rx="5" fill="#e5484d"/><rect x="82" y="21" width="15" height="58" rx="5" fill="#e5484d"/>
      <rect x="18" y="29" width="10" height="42" rx="4" fill="#b32a35"/><rect x="72" y="29" width="10" height="42" rx="4" fill="#b32a35"/>
      <rect x="6" y="26" width="4" height="34" rx="2" fill="#ff9a94"/><rect x="85" y="26" width="4" height="34" rx="2" fill="#ff9a94"/>`,
  },
  'un corazón': {
    ground: ['#ffd9dc', '#f7a8b3'],
    art: `<path d="M50 95C20 72 3 55 3 33 3 15 15 5 28 5c10 0 18 6 22 15C54 11 62 5 72 5c13 0 25 10 25 28 0 22-17 39-47 62z" fill="#e5383f"/>
      <path d="M50 95c30-23 47-40 47-62 0-9-3-16-8-21 2 27-14 48-50 74z" fill="#b81f33"/>
      <path d="M14 34c0-10 6-17 14-18" fill="none" stroke="#ffb3b3" stroke-width="6" stroke-linecap="round"/>`,
  },
  'una estrella': {
    ground: ['#33508f', '#1a2754'],
    art: `<g fill="#cfdcff"><circle cx="12" cy="14" r="1.8"/><circle cx="86" cy="10" r="1.4"/><circle cx="90" cy="70" r="1.8"/><circle cx="8" cy="66" r="1.4"/><circle cx="50" cy="92" r="1.6"/></g>
      <path d="M50 3l13.500 27.500 31.500 4.500-23 21.500 6 33.500-28-16-28 16 6-33.500L5 35l31.500-4.500z" fill="#ffc53d" stroke="#ffc53d" stroke-width="5" stroke-linejoin="round"/>
      <path d="M50 3l13.500 27.500 31.500 4.500-23 21.500 6 33.500-28-16z" fill="#f29a1f" stroke="#f29a1f" stroke-width="5" stroke-linejoin="round" opacity=".75"/>
      <path d="M50 12l-9 21-22 4" fill="none" stroke="#fff0b8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  'un rayo': {
    ground: ['#6a6fb5', '#353a78'],
    art: `<path d="M8 22c0-9 8-13 14-11 3-7 16-8 20 0 9-2 14 9 6 14H16c-5 0-8-1-8-3z" fill="#aab0e0" opacity=".65"/>
      <path d="M74 3L22 34l14 6L6 54l44 3-26 40 66-49-34-4 24-14-20-5z" fill="#ffd43b" stroke="#ffd43b" stroke-width="3" stroke-linejoin="round"/>
      <path d="M24 97l66-49-34-4 8-5-22 13 14 5z" fill="#f59f0a" stroke="#f59f0a" stroke-width="3" stroke-linejoin="round"/>`,
  },
  'una casa': {
    ground: ['#a9defa', '#dff3fd'],
    art: `<circle cx="15" cy="16" r="9" fill="#ffd257"/><path d="M0 92h100v8H0z" fill="#69b65a"/>
      <rect x="66" y="10" width="11" height="26" fill="#a4553a"/>
      <rect x="21" y="48" width="58" height="48" fill="#fff3dd"/><rect x="62" y="48" width="17" height="48" fill="#f0dcb9"/>
      <path d="M50 3L1 53h13l36-36 36 36h13z" fill="#d9483b"/><path d="M50 17L15 52h70z" fill="#fff3dd"/>
      <path d="M50 3l49 50H86L50 17z" fill="#b2332f"/>
      <rect x="40" y="60" width="20" height="18" rx="2" fill="#5bb8ea"/><path d="M50 60v18M40 69h20" stroke="#fff" stroke-width="2.600"/>
      <path d="M36 96V84h28v12z" fill="#69b65a"/><circle cx="42" cy="85" r="5" fill="#58a54a"/><circle cx="52" cy="83" r="6" fill="#69b65a"/><circle cx="60" cy="86" r="4.500" fill="#58a54a"/>`,
  },
  'una copa': {
    ground: ['#35735c', '#1b4638'],
    art: `<path d="M20 12H6c-2 18 6 30 22 31M80 12h14c2 18-6 30-22 31" fill="none" stroke="#e39a1c" stroke-width="7" stroke-linecap="round"/>
      <path d="M17 4h66c1 34-9 56-26 58v12H43V62C26 60 16 38 17 4z" fill="#ffc93c"/>
      <path d="M62 4h21c1 34-9 56-26 58v12h-8V62C60 52 64 30 62 4z" fill="#e9a11d"/>
      <path d="M27 14c0 14 3 24 9 32" fill="none" stroke="#fff1b5" stroke-width="5" stroke-linecap="round"/>
      <rect x="33" y="72" width="34" height="9" rx="3" fill="#ffc93c"/><rect x="22" y="80" width="56" height="16" rx="4" fill="#5c3a26"/><rect x="38" y="84" width="24" height="7" rx="2" fill="#e9a11d"/>`,
  },
  'una flecha': {
    ground: ['#ffb36b', '#f0803c'],
    art: `<path d="M50 96V16M11 52l39-39 39 39" transform="translate(3 4)" fill="none" stroke="#b9531a" stroke-width="18" stroke-linecap="round" stroke-linejoin="round" opacity=".45"/>
      <path d="M50 90V16M11 50l39-39 39 39" fill="none" stroke="#fffaf2" stroke-width="18" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  'una pesa rusa': {
    ground: ['#ffd978', '#f2b134'],
    art: `<ellipse cx="50" cy="95" rx="38" ry="4" fill="#b97a12" opacity=".55"/>
      <path d="M31 46L26 20C24 9 33 5 50 5s26 4 24 15l-5 26" fill="none" stroke="#2f3645" stroke-width="12" stroke-linejoin="round"/>
      <path d="M50 33c28 0 46 14 46 34 0 13-8 23-18 29H22C12 90 4 80 4 67c0-20 18-34 46-34z" fill="#3b4456"/>
      <path d="M72 37c15 5 24 16 24 30 0 13-8 23-18 29H58c18-12 26-36 14-59z" fill="#262c39"/>
      <circle cx="48" cy="66" r="17" fill="#e5484d"/><path d="M38 66h20M41 59v14M55 59v14" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
      <path d="M14 62c1-9 7-15 15-18" fill="none" stroke="#7f8ba3" stroke-width="5" stroke-linecap="round"/>`,
  },
  'una cara sonriente': {
    ground: ['#79c7f2', '#3f95d2'],
    art: `<circle cx="50" cy="50" r="47" fill="#ffd43b"/><path d="M72 9a47 47 0 0 1-52 77 47 47 0 1 0 52-77z" fill="#f5ae1d"/>
      <ellipse cx="30" cy="35" rx="6.500" ry="9" fill="#4a2c12"/><ellipse cx="70" cy="35" rx="6.500" ry="9" fill="#4a2c12"/>
      <circle cx="32" cy="31" r="2.400" fill="#fff"/><circle cx="72" cy="31" r="2.400" fill="#fff"/>
      <path d="M22 60h56c-2 15-13 24-28 24S24 75 22 60z" fill="#7a2323"/><path d="M26 60h48l-2 7H28z" fill="#fff"/><path d="M36 80c3-6 24-7 29 0-4 3-9 4-15 4s-11-1-14-4z" fill="#f0606a"/>
      <circle cx="16" cy="54" r="5" fill="#ff9d5c" opacity=".7"/><circle cx="84" cy="54" r="5" fill="#ff9d5c" opacity=".7"/>`,
  },
  'un árbol': {
    ground: ['#cfeaf6', '#9fd0e8'],
    art: `<path d="M0 88c20-7 34-5 50-3s34-2 50 2v13H0z" fill="#fff"/><rect x="42" y="56" width="16" height="38" rx="2" fill="#8a5a35"/><rect x="51" y="56" width="7" height="38" fill="#6b4226"/>
      <path d="M50 26L3 63h94z" fill="#24804f" stroke="#24804f" stroke-width="3" stroke-linejoin="round"/><path d="M50 12L15 43h70z" fill="#2f9a60" stroke="#2f9a60" stroke-width="3" stroke-linejoin="round"/>
      <path d="M50 2L28 24h44z" fill="#3eb574" stroke="#3eb574" stroke-width="3" stroke-linejoin="round"/>
      <path d="M50 2l22 22H58l27 19H64l33 20H54z" fill="#14613a" opacity=".32"/>
      <path d="M14 57q6 5 11 1t11 1M27 38q5 4 9 1" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".85"/>`,
  },
  'una botella': {
    ground: ['#ff9d86', '#ec6a5a'],
    art: `<ellipse cx="50" cy="97" rx="34" ry="3" fill="#a93b34" opacity=".5"/>
      <rect x="43" y="2" width="14" height="12" rx="4" fill="#24476b"/><path d="M34 13h32l5 10H29z" fill="#2f5f8f"/>
      <rect x="22" y="22" width="56" height="75" rx="11" fill="#dff3ff"/><path d="M22 46h56v40a11 11 0 0 1-11 11H33a11 11 0 0 1-11-11z" fill="#47aee8"/>
      <path d="M22 46q7-5 14 0t14 0 14 0 14 0v7H22z" fill="#7fcbf3"/><path d="M64 22h3a11 11 0 0 1 11 11v53a11 11 0 0 1-11 11h-3z" fill="#1c6fa6" opacity=".25"/>
      <path d="M31 32v44" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/><path d="M69 58h-9M69 68h-13M69 78h-9" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`,
  },
  'una zapatilla': {
    ground: ['#b9ecd2', '#74cfa6'],
    art: `<ellipse cx="50" cy="96" rx="48" ry="3" fill="#2f8f66" opacity=".5"/>
      <path d="M4 24c7-5 14-3 18 4 5 8 12 11 20 13l24 17c8 5 31 5 32 22v6H3C1 62 1 42 4 24z" fill="#ff7a3d"/>
      <path d="M3 86C2 74 1.500 62 2 50c9 2 17 9 22 18 5 8 14 9 24 9h50v9z" fill="#d9541c"/>
      <path d="M4 24c7-5 14-3 18 4-4 7-11 9-19 8z" fill="#2b3350"/>
      <path d="M42 53l9-8M51 59l9-8M60 65l9-7" stroke="#fff" stroke-width="4" stroke-linecap="round"/>
      <path d="M2 82h96c1 9-3 14-9 14H12C5 96 1 91 2 82z" fill="#fff"/><path d="M2 90h95c-1 4-4 6-8 6H12c-5 0-9-2-10-6z" fill="#ccd6e2"/>`,
  },
  'una cruz': {
    ground: ['#eef7f0', '#cfe8d8'],
    art: `<path d="M38 4h24a5 5 0 0 1 5 5v24h24a5 5 0 0 1 5 5v24a5 5 0 0 1-5 5H67v24a5 5 0 0 1-5 5H38a5 5 0 0 1-5-5V67H9a5 5 0 0 1-5-5V38a5 5 0 0 1 5-5h24V9a5 5 0 0 1 5-5z" fill="#1fa463"/>
      <path d="M62 4a5 5 0 0 1 5 5v24h24a5 5 0 0 1 5 5v24a5 5 0 0 1-5 5H67v24a5 5 0 0 1-5 5h-6V56h30V44H56V4z" fill="#137a47" opacity=".55"/>
      <path d="M41 12v29H13" fill="none" stroke="#a5efc6" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`,
  },
  'un reloj': {
    ground: ['#f6c9a4', '#e39a6c'],
    art: `<circle cx="52" cy="54" r="46" fill="#a85a30" opacity=".35"/><circle cx="50" cy="50" r="47" fill="#2b3a55"/><circle cx="50" cy="50" r="36" fill="#fdfaf3"/>
      <path d="M50 14a36 36 0 0 1 0 72 44 44 0 0 0 0-72z" fill="#e6dfd0"/>
      <g stroke="#2b3a55" stroke-width="3.500" stroke-linecap="round"><path d="M50 19v4M50 77v4M19 50h4M77 50h4"/></g>
      <path d="M50 50V25" stroke="#2b3a55" stroke-width="7" stroke-linecap="round"/><path d="M50 50h21" stroke="#e5484d" stroke-width="7" stroke-linecap="round"/><circle cx="50" cy="50" r="6" fill="#2b3a55"/><circle cx="50" cy="50" r="2.200" fill="#fdfaf3"/>`,
  },
  'una medalla': {
    ground: ['#8fb7ea', '#4d7fc4'],
    art: `<path d="M1 0h25l31 44H37z" fill="#e5484d"/><path d="M99 0H74L43 44h20z" fill="#b32a35"/><path d="M9 0h8l31 44h-7z" fill="#fff" opacity=".85"/><path d="M91 0h-8L52 44h7z" fill="#fff" opacity=".6"/>
      <circle cx="50" cy="68" r="30" fill="#e9a11d"/><circle cx="50" cy="68" r="23" fill="#ffc93c"/><path d="M66 52a23 23 0 0 1-32 32 23 23 0 1 0 32-32z" fill="#f2b02a"/>
      <path d="M50 53l4.600 9.400 10.400 1.500-7.500 7.300 1.800 10.300-9.300-4.900-9.300 4.900 1.800-10.300-7.500-7.300 10.400-1.500z" fill="#fff6d6"/>`,
  },
  'un barco': {
    ground: ['#fbdcae', '#f7b98a'],
    art: `<circle cx="18" cy="26" r="11" fill="#fff1cf"/>
      <rect x="47" y="2" width="5" height="60" rx="2" fill="#7a4a2b"/><path d="M53 5c17 8 28 25 30 50H53z" fill="#fff"/><path d="M53 38h26c3 6 4 11 4 17H53z" fill="#e5484d"/><path d="M46 14C36 26 28 40 25 55h21z" fill="#f3e7d6"/>
      <path d="M2 61h96L82 92H18z" fill="#2f5f8f"/><path d="M2 61h96l-4 8H6z" fill="#fff"/><path d="M56 69h38L82 92H52z" fill="#214569"/>
      <circle cx="32" cy="78" r="4" fill="#ffd257"/><circle cx="50" cy="78" r="4" fill="#ffd257"/><circle cx="68" cy="78" r="4" fill="#ffd257"/>
      <path d="M0 90q8-6 16 0t17 0 17 0 17 0 17 0 16 0v10H0z" fill="#3aa0d8"/><path d="M0 95q8-4 16 0t17 0 17 0 17 0 17 0 16 0v5H0z" fill="#2583ba"/>`,
  },
  'una montaña': {
    ground: ['#ffcf9f', '#f48f8a'],
    art: `<circle cx="78" cy="25" r="11" fill="#fff0c4"/><path d="M0 74l24-28 20 24 30-22 26 26v26H0z" fill="#9a6a94"/>
      <path d="M50 18L4 82h92z" fill="#5d5688"/><path d="M50 18l46 64H58l6-22-9-9z" fill="#443e6c"/>
      <path d="M50 18L32 43l8 5 6-6 7 9 8-6 6 1z" fill="#fff"/><path d="M50 18l17 28-6-1-8 6-1-18z" fill="#d8d6ee"/>
      <path d="M0 80c18-8 34-3 50-2s34-5 50 1v21H0z" fill="#3f7f62"/><path d="M0 90c22-6 40 0 58-1s28-3 42 1v10H0z" fill="#2f6650"/>`,
  },
  'una gota': {
    ground: ['#e3f4ff', '#b4dcf7'],
    art: `<ellipse cx="50" cy="96" rx="30" ry="3" fill="#5a9cc9" opacity=".5"/>
      <path d="M50 2c14 20 47 38 47 60 0 20-20 34-47 34S3 82 3 62C3 40 36 22 50 2z" fill="#2f9be6"/>
      <path d="M50 2c14 20 47 38 47 60 0 20-20 34-47 34-6 0-11-.700-16-2C70 88 80 48 50 2z" fill="#1c74be"/>
      <path d="M17 62c0-12 9-20 17-28" fill="none" stroke="#c4e6ff" stroke-width="7" stroke-linecap="round"/><circle cx="21" cy="76" r="3.500" fill="#c4e6ff"/>`,
  },
};

// Whether the game was dealt as its picture is written or as in a mirror.
const isMirrored = (game: NonoGame): boolean =>
  NN_PICTURES.find((p) => p.name === game.name)?.rows.join('').replace(/[#.]/g, (ch) => (ch === '#' ? '1' : '0')) !== game.solution.join('');

// The finished drawing as a CSS image; undefined for a picture with none.
export function nonoArt(game: NonoGame): string | undefined {
  const drawing = DRAWINGS[game.name];
  if (!drawing) return undefined;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${drawing.ground[0]}"/><stop offset="1" stop-color="${drawing.ground[1]}"/></linearGradient></defs><path fill="url(#g)" d="M0 0h100v100H0z"/><g${isMirrored(game) ? ' transform="matrix(-1 0 0 1 100 0)"' : ''}>${drawing.art.replace(/\n\s+/g, '')}</g></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`;
}
