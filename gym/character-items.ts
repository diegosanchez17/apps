// What the character holds. Drawn upright, as when it is at the mouth (101.5, 125): the arm tilts it the rest of the time.
// The hand goes on top, at (114, 145). The classes are those of the sip: the level drops and the straw fills.

interface Item {
  // Things to drink or eat reach pursed lips; the others are just shown, with a smile.
  isTasty?: boolean;
  art: string;
  // The middle of its bottom edge, to stand it on the kettlebell at the end of the opening screen.
  foot: [x: number, y: number];
  // Its frame in the window of the shop, for those too tall for the usual one.
  view?: string;
  // How it ends up there, given the object standing: each one falls its own way. Without it, it just stands.
  landed?(standing: string): string;
}

// All of them are lit from the left: a gleam on that side and a soft shade on the other. No outlines, and none of them
// only black or only white, or it would be lost against the clothes.
const dim = (d: string, opacity = 0.14): string => `<path d="${d}" fill="#000" fill-opacity="${opacity}" />`;
const gleam = (d: string, width = 1.3, opacity = 0.65): string =>
  `<path d="${d}" fill="none" stroke="#fff" stroke-opacity="${opacity}" stroke-width="${width}" stroke-linecap="round" />`;
const STRAW = 'M111.4 125.4L109.4 118.6Q108.8 117 107.5 118.3L101.5 125';
// Just short of 1: the straw is emptied by a dash of 1, which would begin again, as a dot, at the very tip.
const straw = (color: string, juice: string, width = 2.2): string => `
        <path d="${STRAW}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" />
        <path class="sip-straw" d="${STRAW}" pathLength=".99" fill="none" stroke="${juice}" stroke-width="${(width * 0.55).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" />`;
const dots = (points: [number, number][], r: number, color: string): string =>
  `<g fill="${color}">${points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" />`).join('')}</g>`;
const flower = (x: number, y: number, petal: string, heart: string, size = 1): string =>
  `<g transform="translate(${x} ${y})${size === 1 ? '' : ` scale(${size})`}">${dots([[0, -2.3], [2.2, -0.7], [1.4, 1.9], [-1.4, 1.9], [-2.2, -0.7]], 2, petal)}<circle r="1.5" fill="${heart}" /></g>`;
// Short strokes at any angle, for sprinkles.
const sprinkles = (list: [x: number, y: number, turn: number, color: string][], length = 2): string =>
  list.map(([x, y, turn, color]) => `<rect x="${-length / 2}" y="-.6" width="${length}" height="1.2" rx=".6" transform="translate(${x} ${y}) rotate(${turn})" fill="${color}" />`).join('');
const pepperoni = (x: number, y: number, r: number): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#a92c20" /><circle cx="${x - 0.2}" cy="${y - 0.2}" r="${(r * 0.76).toFixed(2)}" fill="#d5452f" />`;
// Four lobes and a crumb of toasted corn, any way round.
const popcorn = (x: number, y: number, size: number, turn: number): string =>
  `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${size.toFixed(2)})"><path d="M-3.2-.6A2 2 0 0 1-.6-3A2 2 0 0 1 2.8-1.6A2 2 0 0 1 2.4 2.2A2 2 0 0 1-1.4 2.8A2 2 0 0 1-3.2-.6Z" fill="#fff3cf" /><path d="M-1.6-.4Q0-1.6 1.2-.2M-.6 1.4Q.8 1.8 1.6.8" fill="none" stroke="#f0c866" stroke-width="1" stroke-linecap="round" /></g>`;
const twinkle = (x: number, y: number, size: number, color: string): string =>
  `<path transform="translate(${x} ${y}) scale(${size})" d="M0-5Q.6-.6 5 0Q.6.6 0 5Q-.6.6-5 0Q-.6-.6 0-5Z" fill="${color}" />`;
const STAR = 'M0-5L1.5-1.6L5-1.3L2.3 1L3.2 4.6L0 2.6L-3.2 4.6L-2.3 1L-5-1.3L-1.5-1.6Z';

// A grape at 0,0, lit from the left.
const grape = (x: number, y: number, r = 2.9): string =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="#9ccc3f" /><path d="M${x + r * 0.2} ${y - r * 0.98}A${r} ${r} 0 0 1 ${x + r * 0.2} ${y + r * 0.98}A${(r * 1.5).toFixed(2)} ${(r * 1.5).toFixed(2)} 0 0 0 ${x + r * 0.2} ${y - r * 0.98}Z" fill="#6f9f22" /><circle cx="${x - r * 0.36}" cy="${y - r * 0.36}" r="${(r * 0.26).toFixed(2)}" fill="#f4ffd0" />`;

const COFFEE = '#8a5630';
const TEA = '#c39ce2';
const PINK = '#f472b6';
const SCOOP = '#f7a1c4';
const SYRUP = '#d92f66';
const CHEESE = '#ffc84a';
const PEEL = ['#fbd84c', '#f3c21f', '#dba512'];
const FLESH = '#fff1c9';
const CONE = '#c17b35';
const WAFFLE = '#8a4f1c';

// The shaker, with the shake up to `top`.
function shaker(top: number): string {
  const inset = (y: number): number => (y - 128.6) * 0.0625 + 1.3;
  const [l, r] = [103.2 + inset(top), 118 - inset(top)].map((x) => +x.toFixed(1));
  return `<path d="M103.2 128.6H118L116.7 149.4Q116.5 152 114 152H107.2Q104.7 152 104.5 149.4Z" fill="#e8eef5" />
        <g class="sip-level"><path d="M${l} ${top}H${r}L115.4 149Q115.2 150.7 113.6 150.7H107.6Q106 150.7 105.8 149Z" fill="${PINK}" /><path d="M${l} ${top + 0.6}Q${l + 1.4} ${top - 1.9} ${l + 3.6} ${top - 0.7}Q${l + 6} ${top - 2.3} ${l + 8} ${top - 0.8}Q${r - 1.2} ${top - 1.7} ${r} ${top + 0.6}L${r - 0.1} ${top + 2}H${l + 0.1}Z" fill="#fcc3de" /></g>
        ${dim('M114.6 128.6H118L116.7 149.4Q116.5 152 114 152H112.4Q113.8 151.4 113.9 149.4Z', 0.12)}<path d="M105.2 138.6h3M105.4 142h2M105.7 145.4h3" stroke="#fff" stroke-width="1" stroke-linecap="round" />
        <path d="M104.6 125.6Q104.8 123 107.2 123H114Q116.4 123 116.6 125.6Z" fill="#0f8f84" /><rect x="102" y="124.8" width="17.2" height="5" rx="1.7" fill="#19b5a8" />${dim('M115.4 124.8H117.5Q119.2 124.8 119.2 126.5V128.1Q119.2 129.8 117.5 129.8H115.4Z')}${gleam('M104 126.6h5.4', 1.2)}`;
}
// The scoop at 0,0, with the sauce running down.
const SCOOP_ART = `<circle r="7.5" fill="${SCOOP}" /><path d="M-7.4 1.6Q-8.8 5.4-6 5.4Q-4.4 7.4-2.4 5.7Q-.3 7.8 1.8 5.7Q4 7.2 5.6 5.4Q8.8 5.4 7.4 1.6Z" fill="${SCOOP}" />${dim('M3.6-6.5Q7.5-4.4 7.4 1.6Q8.8 5.4 5.6 5.4Q4.6 6.5 3.4 6.4Q7-.2 3.6-6.5Z', 0.1)}
        <path d="M-7.2-1.6Q-6.6-7.9 0-7.9Q6.6-7.9 7.2-1.6Q6.8 1.4 5.2 0Q4-1.6 3 1Q1.8 3.6.5.8Q-.7-1.4-2-.2Q-3.4 2.4-4.8 0Q-6.6.8-7.2-1.6Z" fill="${SYRUP}" />${gleam('M-4.6-4.4Q-3-6.2-.8-6.4', 1.3, 0.6)}
        ${sprinkles([[-3.2, -2.6, 40, '#ffe066'], [1, -4.2, -20, '#7fd8ff'], [4.2, -3, 60, '#fff'], [0.4, -1.6, 75, '#fff'], [4.6, -5, 20, '#ffe066']], 1.9)}`;
// Hanging from 0,0 down to its tip.
const CONE_ART = `<path d="M-6.6 4H6.6L.9 33.6Q0 35.4-.9 33.6Z" fill="${CONE}" /><path d="M-4.7 5.6L-5.6 7M-1.5 5.6L-4.8 10.9M1.7 5.6L-3.9 14.8M5 5.6L-3.1 18.6M4.7 11.2L-2.3 22.5M3 19.2L-1.4 26.3M1.3 27.2L-.6 30.2M4.7 5.6L5.6 7M1.5 5.6L4.8 10.9M-1.7 5.6L3.9 14.8M-5 5.6L3.1 18.6M-4.7 11.2L2.3 22.5M-3 19.2L1.4 26.3M-1.3 27.2L.6 30.2" fill="none" stroke="${WAFFLE}" stroke-width=".8" />${dim('M2.6 4H6.6L.9 33.6Q.6 34.6 0 34.6Z', 0.16)}`;

// ---------- Landings ----------
// On the handle, around x 100, with y 102 as the ground. The `ld-` classes are animated by the opening screen (index.html),
// from the moment of the hit. `ld-stick`: no bounce. `ld-slow`: something goes on happening, and the screen waits for it.

const drip = (x: number, y: number, length: number, color: string, delay: number, width = 4): string =>
  `<rect class="ld-drip" style="--d:${delay}ms" x="${x - width / 2}" y="${y}" width="${width}" height="${length}" rx="${width / 2}" fill="${color}" />`;
const falling = (x: number, y: number, dx: number, delay: number, art: string): string =>
  `<g class="ld-fall" style="--d:${delay}ms;--x:${dx}px"><g transform="translate(${x} ${y})">${art}</g></g>`;
// Falls on its side after the bounce, turning on a corner of its base.
const topple = (markup: string, corner: number, degrees: number): string =>
  `<g class="ld-topple" style="transform-origin:${corner}px 102px;--r:${degrees}deg">${markup}</g>`;
const spark = (x: number, y: number, size: number, delay: number): string =>
  `<g class="ld-spark" style="--d:${delay}ms"><path transform="translate(${x} ${y}) scale(${size})" d="M0-5Q.6-.6 5 0Q.6.6 0 5Q-.6.6-5 0Q-.6-.6 0-5Z" fill="#fff6d8" /></g>`;

const ITEMS: Record<string, Item> = {
  batido: {
    isTasty: true, foot: [110.6, 152],
    art: `${shaker(135)}${straw('#dff7f4', PINK)}`,
    // Half empty, and with the straw knocked straight.
    landed: () => `<path d="M100.8 74L97.6 66.4" stroke="#dff7f4" stroke-width="2.2" stroke-linecap="round" /><g transform="translate(-10.6 -50)">${plain(shaker(141))}</g>`,
  },
  botella: {
    isTasty: true, foot: [110.6, 152],
    art: `<path d="M107.4 128V129.4Q103.2 131.4 103.2 136V148.8Q103.2 152 106.4 152H114.8Q118 152 118 148.8V136Q118 131.4 113.8 129.4V128Z" fill="#d3f0fd" />
        <path class="sip-level" d="M104.5 135.6Q107.5 134.2 110.6 135.6Q113.7 137 116.7 135.6V148.6Q116.7 150.8 114.5 150.8H106.7Q104.5 150.8 104.5 148.6Z" fill="#35a7ea" />
        <path d="M103.6 140.4Q110.6 142.4 117.6 140.4M103.6 144.6Q110.6 146.6 117.6 144.6" fill="none" stroke="#1b7fc0" stroke-opacity=".55" stroke-width=".9" />${dim('M115 130.2Q118 132.2 118 136V148.8Q118 152 114.8 152H113.4Q115.2 151 115.2 148.6Z', 0.12)}${gleam('M105.7 134.6V139M105.7 142.6V143.4', 1.5, 0.8)}
        <rect x="106.2" y="123.8" width="8.8" height="5" rx="1.5" fill="#1a5fb4" /><path d="M108.4 125.4v2M110.6 125.4v2M112.8 125.4v2" stroke="#7fb4f0" stroke-width=".8" stroke-linecap="round" />${straw('#f1f6fb', '#35a7ea')}`,
    // The bottle flip of a lifetime.
    landed: (standing) => `<g class="ld-wobble">${standing}</g>`,
  },
  cafe: {
    isTasty: true, foot: [110.8, 152],
    art: `<path d="M103.4 128.4H118.2L116.3 150.2Q116.1 152 114.4 152H107.2Q105.5 152 105.3 150.2Z" fill="#f6f1e9" />
        <g class="sip-level"><path d="M104.7 132.4H116.9L115.4 149.3Q115.3 150.7 114.2 150.7H107.4Q106.3 150.7 106.2 149.3Z" fill="${COFFEE}" /><path d="M104.7 132.4H116.9L116.5 136.6Q115.2 139.8 113.6 137.4Q112 135.4 110.6 138.6Q109 141.4 107.6 138.2Q106.6 136.4 105.2 138Z" fill="#dcb084" />
        <g fill="#fff" fill-opacity=".62"><rect x="105.9" y="133" width="4.3" height="4.3" rx="1.1" transform="rotate(-12 108 135)" /><rect x="111.3" y="133.4" width="4.3" height="4.3" rx="1.1" transform="rotate(17 113.4 135.6)" /></g></g>
        <path d="M104.4 140H117.2L116.5 148H105.1Z" fill="#e0b27a" />${dim('M114.6 128.4H118.2L116.3 150.2Q116.1 152 114.4 152H112.6Q113.6 151 113.8 149.4Z', 0.1)}<g transform="translate(107.6 144) rotate(24)"><ellipse rx="1.7" ry="2.4" fill="#6b3f20" /><path d="M.3-1.9Q-.8 0 .3 1.9" fill="none" stroke="#e0b27a" stroke-width=".7" stroke-linecap="round" /></g>
        <rect x="104.2" y="123.4" width="13.2" height="3.4" rx="1.4" fill="#e7ded0" /><rect x="102.6" y="125.4" width="16.4" height="3.8" rx="1.6" fill="#fffdf9" />${dim('M115.4 125.4H117.4Q119 125.4 119 127T117.4 129.2H115.4Z', 0.12)}${straw('#e4572e', '#6b3f20', 2.4)}`,
    landed: (standing) => `<g class="ld-slow">${drip(127.5, 104, 30, COFFEE, 640, 5)}${drip(132, 106, 20, COFFEE, 720)}${drip(123.4, 104, 14, COFFEE, 800, 3.4)}${topple(standing, 106, 99)}</g>`,
  },
  burbujas: {
    isTasty: true, foot: [110.8, 152],
    art: `<path d="M103.4 128.4H118.2L116.3 150.2Q116.1 152 114.4 152H107.2Q105.5 152 105.3 150.2Z" fill="#f8f3fc" />
        <g class="sip-level"><path d="M104.6 131.6H117L115.4 149.3Q115.3 150.7 114.2 150.7H107.4Q106.3 150.7 106.2 149.3Z" fill="${TEA}" /><path d="M104.6 131.6H117L116.7 134.8Q115 137 113.2 135Q111.4 133.4 109.8 135.6Q107.6 138.4 105 135.6Z" fill="#eadcf7" /></g>
        ${[[107.8, 149], [111, 149.2], [114, 148.8], [107.4, 145.7], [106.9, 142.2], [110, 146.6], [109.4, 139.8], [114.4, 139.2]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.55" fill="#43233a" /><circle cx="${x - 0.5}" cy="${y - 0.5}" r=".42" fill="#fff" fill-opacity=".7" />`).join('')}
        ${dim('M115 128.4H118.2L116.3 150.2Q116.1 152 114.4 152H113Q113.9 151 114 149.4Z', 0.1)}${gleam('M105.9 134.6L106.5 139', 1.2, 0.75)}
        <path d="M103 128.6Q103.4 120.6 110.8 120.6Q118.2 120.6 118.6 128.6Z" fill="#f1e6fb" />${gleam('M105.4 126Q106 123.2 108.4 122.4', 1.2, 0.95)}<rect x="102.4" y="126.8" width="16.8" height="3" rx="1.4" fill="#a878d8" />${straw('#ff6fa9', '#8d5bb5', 3)}`,
    // It empties to the other side, pearls and all.
    landed: (standing) => `<g class="ld-slow">${drip(72.5, 104, 26, TEA, 640, 5)}${drip(68, 106, 16, TEA, 740)}
      ${[[70, 620, -5], [73, 690, 2], [68, 760, -9], [74, 830, 4], [71, 900, -2], [69, 970, -7]].map(([x, delay, dx]) => falling(x, 105, dx, delay, `<circle r="2.3" fill="#43233a" stroke="${TEA}" stroke-width=".8" />`)).join('')}
      ${topple(standing, 94, -99)}</g>`,
  },
  lata: {
    isTasty: true, foot: [110.6, 152],
    art: `<path d="M104.4 129.2H116.8V149.4H104.4Z" fill="#a8e830" /><path d="M104.4 146Q107.6 143.8 110.6 146Q113.6 148.2 116.8 146V149.4H104.4Z" fill="#1d2936" />
        <path d="M106.6 125.6H114.6L116.8 129.4H104.4Z" fill="#dbe2ea" /><path d="M104.4 149.2H116.8L114.8 152H106.4Z" fill="#aab4c1" /><rect x="106" y="124.2" width="9.2" height="2" rx="1" fill="#f3f6f9" />
        <path d="M111.2 130.6L105.9 137.2H109.2L107.8 142L113.6 135H110.3L112.3 130.6Z" fill="#1d2936" />${dim('M113.4 125.6H114.6L116.8 129.4V149.2L114.8 152H112.8L114.2 149.2V129.4Z', 0.15)}${gleam('M105.8 131.4V136', 1.3, 0.8)}${straw('#f3f6f9', '#7fbf1d')}`,
    // Dented, and spraying.
    landed: (standing) => `<g class="ld-slow ld-stick"><g class="ld-dent">${standing}</g>
      ${[[-16, -22, 0], [-9, -34, 40], [0, -40, 0], [8, -32, 60], [15, -20, 20], [-12, -28, 190], [4, -38, 170], [12, -27, 230], [-5, -33, 320], [7, -24, 350]].map(([x, y, delay]) => `<circle class="ld-spray" style="--x:${x}px;--y:${y}px;--d:${delay}ms" cx="100" cy="80" r="2.3" fill="${delay % 20 ? '#fff' : '#d9f99d'}" />`).join('')}</g>`,
  },
  platano: {
    isTasty: true, foot: [113, 156],
    art: `<path d="M112.6 142Q109.6 131.4 103.4 126.8" fill="none" stroke="${FLESH}" stroke-width="7" stroke-linecap="round" /><path d="M113.8 137Q111 129.4 106.2 125.4" fill="none" stroke="#ecd59a" stroke-width="1.3" stroke-linecap="round" /><path d="M108.4 133.4Q106.8 130.4 104.6 128.4" fill="none" stroke="#ecd59a" stroke-width=".8" stroke-linecap="round" />
        <path d="M113.6 154l-.5 2.4" stroke="#6b4a1c" stroke-width="3" stroke-linecap="round" /><path d="M113.9 151.4Q115 144.4 112.2 138.4" fill="none" stroke="${PEEL[1]}" stroke-width="8.2" stroke-linecap="round" /><path d="M117 150.6Q117.9 145.6 116.4 141" fill="none" stroke="${PEEL[2]}" stroke-width="1.8" stroke-linecap="round" />
        <path d="M112.4 133.2Q120.6 132.6 124.6 140.8Q125.8 144.2 123.4 143.4Q118.4 139.6 111.8 141.6Z" fill="${PEEL[2]}" /><path d="M113.6 134.8Q119.2 135 122.8 140.8Q118 138 112.6 139.6Z" fill="#f0cf6a" />
        <path d="M110.6 133.8Q102.2 133.8 99 143.4Q98.4 147 100.8 146Q105.6 140.6 112.8 141.8Z" fill="${PEEL[0]}" /><path d="M108.8 135.6Q103 136.6 100.6 143.2Q105 139 110.4 139.4Z" fill="#fdeeb0" />
        <path d="M108.6 134.6Q106.4 141.6 107.6 148.6Q108.6 151.6 110.4 149Q113.6 143 114 135.4Q111.4 137 108.6 134.6Z" fill="${PEEL[0]}" /><path d="M109.6 138.6Q108.6 143 109 146.6" fill="none" stroke="${PEEL[2]}" stroke-width=".8" stroke-linecap="round" />`,
    // Head down, with the peel flopping over the handle.
    landed: () => `<g class="ld-stick"><ellipse class="ld-spread" cx="100" cy="100.6" rx="10" ry="3.4" fill="${FLESH}" /><path d="M100 98V88" stroke="${FLESH}" stroke-width="7" stroke-linecap="round" />
      <path d="M98 69.6l-.8-3.6" stroke="#6b4a1c" stroke-width="3" stroke-linecap="round" /><path d="M100 91Q101.6 80 98.6 72" fill="none" stroke="${PEEL[1]}" stroke-width="7.6" stroke-linecap="round" /><path d="M103 88Q103.6 80 101.4 73" fill="none" stroke="${PEEL[2]}" stroke-width="1.7" stroke-linecap="round" />
      <g class="ld-flap" style="transform-origin:97px 86px;--r:70deg"><path d="M98 83Q87 85 81.6 97Q79.6 103 82 106Q90 101 99 92Z" fill="${PEEL[0]}" /><path d="M94 87.4Q86.4 91.4 83.4 100" fill="none" stroke="${PEEL[2]}" stroke-width=".9" stroke-linecap="round" /></g><g class="ld-flap" style="transform-origin:103px 86px;--r:-70deg"><path d="M102 83Q113 85 118.4 97Q120.4 103 118 106Q110 101 101 92Z" fill="${PEEL[2]}" /></g>
      <g class="ld-flap" style="transform-origin:100px 86px;--r:-40deg"><path d="M97 85Q94.6 98 99 108Q104.6 99 103.4 85Z" fill="${PEEL[1]}" /><path d="M99.6 90Q98.4 97 99.6 102" fill="none" stroke="${PEEL[2]}" stroke-width=".9" stroke-linecap="round" /></g></g>`,
  },
  helado: {
    isTasty: true, foot: [112, 158.4],
    // Darker than any hand, and long enough for its tip to show below it.
    art: `<g transform="translate(105.4 126.4) rotate(-22.4)">${CONE_ART}${SCOOP_ART}</g>`,
    // Upside down, and it melts over the handle.
    landed: () => `<g class="ld-slow ld-stick">
      ${drip(91, 100, 15, SCOOP, 120)}${drip(96.6, 100, 25, SCOOP, 260, 4.6)}${drip(103, 100, 12, SYRUP, 60)}${drip(108.6, 100, 20, SCOOP, 380)}
      <path class="ld-spread" d="M84 101.4Q86 97 93 97H107Q114 97 116 101.4Q115 105 108 104.4H92Q85 105 84 101.4Z" fill="${SCOOP}" />
      <g class="ld-sink"><g transform="translate(100 91.6) rotate(180)">${CONE_ART}</g></g>
      <g class="ld-melt"><g transform="translate(100 94) rotate(180)">${SCOOP_ART}</g></g></g>`,
  },
  donut: {
    isTasty: true, foot: [106.8, 147.8],
    art: `<g transform="translate(106.8 135.4)"><path fill-rule="evenodd" d="M-12.4 0a12.4 12.4 0 1 0 24.8 0a12.4 12.4 0 1 0-24.8 0ZM-3.6.4a3.6 3.6 0 1 0 7.2 0a3.6 3.6 0 1 0-7.2 0Z" fill="#dc9f55" />${dim('M8.8-8.7A12.4 12.4 0 0 1-8.7 8.8A11.6 11.6 0 0 0 8.8-8.7Z', 0.16)}
        <path fill-rule="evenodd" d="M10.5 1.1Q9.3 2.9 9.3 5Q9.3 7.1 7.4 7.8Q5.4 8.4 4 9.9Q2.6 11.4.7 10.5Q-1.2 9.6-3.2 9.8Q-5.1 10-6 8.2Q-6.9 6.4-8.7 5.4Q-10.5 4.4-10.2 2.4Q-9.8.5-10.6-1.5Q-11.3-3.5-9.6-4.8Q-7.9-6-7.1-7.9Q-6.3-9.7-4.2-9.5Q-2.1-9.3-.4-10.2Q1.4-11.1 2.9-9.8Q4.3-8.4 6.4-8.1Q8.4-7.8 8.8-5.8Q9.2-3.9 10.5-2.2Q11.8-.6 10.5 1.1ZM-4.7 0a4.7 4.7 0 1 0 9.4 0a4.7 4.7 0 1 0-9.4 0Z" fill="${PINK}" />
        <path d="M-4.2 2.6A4.9 4.9 0 0 0 4.9.4" fill="none" stroke="#d24c94" stroke-width="1" stroke-linecap="round" />${gleam('M-8.2-3.2Q-6.8-6.8-3.4-8', 1.5, 0.75)}
        ${sprinkles([[-6.9, 0.6, 70, '#fff'], [-4.6, -5, -40, '#ffe066'], [0.2, -7.4, 12, '#7fd8ff'], [4.6, -5.8, 50, '#fff'], [7.7, -2, -65, '#ffe066'], [6.6, 3.2, 30, '#7fd8ff'], [2.8, 7.4, -30, '#fff'], [-2, 7.2, 20, '#ffe066'], [-5.8, 4.6, -35, '#7fd8ff']], 2.4)}</g>`,
    // Icing down, of course.
    landed: () => `<g class="ld-slow ld-stick">${drip(90.6, 100, 11, PINK, 160)}${drip(97, 100, 17, PINK, 300, 4.4)}${drip(108, 100, 13, PINK, 80)}
      <g class="ld-dent"><rect x="86" y="86.4" width="28" height="11.6" rx="5.8" fill="#dc9f55" />${dim('M108 86.4H108.2Q114 86.4 114 92.2T108.2 98H104Q111 96 108 86.4Z')}<path d="M91 89.4Q100 87.4 108 89.2" fill="none" stroke="#f3c78d" stroke-width="1.6" stroke-linecap="round" /><path d="M85.4 95.4Q100 92.6 114.6 95.4Q116 102.6 109 102.6H91Q84 102.6 85.4 95.4Z" fill="${PINK}" />
      ${sprinkles([[90.6, 98, 32, '#fff'], [97.8, 99.4, -18, '#ffe066'], [104.6, 97.8, 40, '#7fd8ff'], [110.4, 99, -38, '#fff']], 2.4)}</g>
      ${[[88, 90, -14, '#fff'], [95, 170, -6, '#ffe066'], [106, 130, 8, '#7fd8ff'], [112, 210, 15, '#ffe066']].map(([x, delay, dx, color]) => falling(+x, 100, +dx, +delay, `<rect x="-1.6" y="-.6" width="3.2" height="1.2" rx=".6" fill="${color}" />`)).join('')}</g>`,
  },
  pizza: {
    isTasty: true, foot: [113, 151],
    art: `<path d="M100.4 123.8L122 134.4Q118.8 144.6 110 149.4Z" fill="${CHEESE}" /><path d="M102.6 129.2Q100.8 135.2 102.8 135.8Q104.6 136 105 133.8Q104.6 140.8 106.6 141Q108.6 141 108.4 143.6L109.6 143Z" fill="${CHEESE}" /><path d="M103.2 127.8L119.4 135.8" stroke="#ffe08a" stroke-width="1.2" stroke-linecap="round" />
        <path d="M119.2 133.8Q116.4 142.4 109 146.8" fill="none" stroke="#e2703a" stroke-width="1.6" stroke-linecap="round" /><path d="M121.4 134Q118.4 144.6 109.8 149.6" fill="none" stroke="#c98540" stroke-width="5" stroke-linecap="round" /><path d="M120.6 134.4Q117.6 143.6 110 148.2" fill="none" stroke="#e9b974" stroke-width="1.6" stroke-linecap="round" />
        ${pepperoni(107, 130.4, 2.4)}${pepperoni(114, 134.4, 2.6)}${pepperoni(109.2, 138.6, 2.5)}<path d="M111 130.8q1.6-1.4 2.6-.2q-1.2 1.4-2.6.2ZM112.6 139.4q.6-2 2.2-1.6q0 1.8-2.2 1.6ZM104.4 134q-.4-1.8 1-2.2q.8 1.6-1 2.2Z" fill="#3f9a57" />`,
    // Caught by the crust, with the tip hanging and the cheese running.
    landed: () => `<g class="ld-slow ld-stick">${drip(90.5, 108, 19, CHEESE, 160, 3.4)}${drip(95.6, 116, 24, CHEESE, 300, 3.8)}${drip(103.6, 116, 15, CHEESE, 80, 3.4)}${drip(109.4, 108, 23, CHEESE, 380, 3.6)}
      <g class="ld-hang"><path d="M83 99Q100 93 117 99L101.6 128Q100 130 98.4 128Z" fill="${CHEESE}" /><path d="M86 101.6Q100 97 114 101.6" fill="none" stroke="#e2703a" stroke-width="2" stroke-linecap="round" />${pepperoni(92.6, 105, 3.4)}${pepperoni(106.6, 106, 3.6)}${pepperoni(99.6, 115.8, 3.2)}
      <path d="M98 103.6q2-1.8 3.4-.2q-1.6 1.8-3.4.2ZM103.6 112.6q.8-2.6 2.8-2q0 2.4-2.8 2ZM99.4 122.4q.4-2 2-1.6q0 1.8-2 1.6Z" fill="#3f9a57" /></g>
      <path d="M82.6 99.4Q100 91.6 117.4 99.4" fill="none" stroke="#c98540" stroke-width="6.4" stroke-linecap="round" /><path d="M84 97.6Q100 90.6 116 97.6" fill="none" stroke="#e9b974" stroke-width="1.8" stroke-linecap="round" />
      ${falling(99, 120, 4, 420, pepperoni(0, 0, 3))}</g>`,
  },
  mancuerna: {
    foot: [114, 154.4],
    art: `<rect x="97.6" y="142.6" width="32.8" height="4.8" rx="2" fill="#aeb8c5" /><rect x="106" y="143.2" width="16" height="3.6" fill="#dde3ea" /><path d="M109 143.2v3.6M111 143.2v3.6M117 143.2v3.6M119 143.2v3.6" stroke="#9aa5b3" stroke-width=".6" />
        <rect x="99.4" y="138" width="4.6" height="14" rx="1.8" fill="#4d5a6b" /><rect x="124" y="138" width="4.6" height="14" rx="1.8" fill="#4d5a6b" /><rect x="103" y="135.6" width="5.2" height="18.8" rx="2" fill="#3f86ea" /><rect x="119.8" y="135.6" width="5.2" height="18.8" rx="2" fill="#3f86ea" />
        ${dim('M106.4 135.6Q108.2 135.7 108.2 137.6V152.4Q108.2 154.3 106.4 154.4ZM123.2 135.6Q125 135.7 125 137.6V152.4Q125 154.3 123.2 154.4ZM102.4 138Q104 138.2 104 139.8V150.2Q104 151.8 102.4 152ZM127 138Q128.6 138.2 128.6 139.8V150.2Q128.6 151.8 127 152Z', 0.2)}${gleam('M104.6 138.2V143.4M121.4 138.2V143.4', 1.2, 0.7)}${gleam('M100.8 140.4V143.6M125.6 140.6V143.4', 0.9, 0.4)}`,
    // Iron on iron: no bounce, and sparks.
    landed: (standing) => `<g class="ld-stick">${standing}${spark(82, 98, 1, 0)}${spark(118, 97, 1.2, 40)}${spark(77, 88, 0.6, 90)}${spark(124, 86, 0.7, 70)}</g>`,
  },
  movil: {
    foot: [112.5, 152.6],
    art: `<path d="M117.4 119V113.8" stroke="#c84c8c" stroke-width="1.8" stroke-linecap="round" /><circle cx="117.4" cy="113" r="1.5" fill="#ffe066" /><rect x="105" y="117.6" width="15" height="16" rx="3" fill="#f27fb2" /><rect x="106.7" y="119.8" width="11.6" height="11" rx="1.8" fill="#8f2d63" /><rect x="107.5" y="120.6" width="10" height="9.4" rx="1.2" fill="#c7f0ff" />
        <path d="M107.5 127.8Q110 126.4 112.4 127.8T117.5 127.4V128.8Q117.5 130 116.3 130H108.7Q107.5 130 107.5 128.8Z" fill="#8fdcf7" /><path d="M112.5 127.8l-2.9-2.8q-.7-1.8 1.1-2q1.2 0 1.8 1.2q.6-1.2 1.8-1.2q1.8.2 1.1 2Z" fill="#f2387f" />
        <rect x="105" y="135" width="15" height="17.6" rx="3" fill="#f27fb2" />${dim('M117.6 117.6Q120 118 120 120.6V130.6Q120 133.2 117.6 133.6ZM117.6 135Q120 135.4 120 138V149.6Q120 152.2 117.6 152.6Z')}<rect x="106" y="132.6" width="13" height="3" rx="1.4" fill="#c84c8c" />${gleam('M106.6 121V127.6M106.6 138V142', 1, 0.7)}
        ${[[109.2, 138.4], [112.5, 138.4], [115.8, 138.4], [109.2, 141.4], [112.5, 141.4], [115.8, 141.4], [109.2, 144.4], [109.2, 147.4]].map(([x, y]) => `<rect x="${(x - 1.1).toFixed(1)}" y="${(y - 0.8).toFixed(1)}" width="2.2" height="1.6" rx=".7" fill="#fff" />`).join('')}
        <path d="M119.8 137q3.4 1.6 2.6 6" fill="none" stroke="#fff" stroke-width=".9" /><path transform="translate(122.4 145.6) scale(.62)" d="${STAR}" fill="#ffd84d" stroke="#ffd84d" stroke-width=".8" stroke-linejoin="round" />`,
    // Open like a laptop, with the screen cracked and the charm swinging.
    landed: () => `<path d="M107.4 82V76" stroke="#c84c8c" stroke-width="1.8" stroke-linecap="round" /><circle cx="107.4" cy="75.2" r="1.5" fill="#ffe066" /><rect x="91" y="79" width="18" height="17.4" rx="2.8" fill="#f27fb2" /><rect x="92.6" y="80.8" width="14.8" height="13.2" rx="1.8" fill="#8f2d63" /><rect x="93.4" y="81.6" width="13.2" height="11.6" rx="1.2" fill="#c7f0ff" />
      <path d="M100 91l-3.2-3q-.7-1.9 1.2-2.1q1.3 0 2 1.3q.7-1.3 2-1.3q1.9.2 1.2 2.1Z" fill="#f2387f" /><path class="ld-show" d="M105.6 81.6L102.6 85L104.2 87L99.6 89.4L98.6 93.2M102.6 85L98 83.4M99.6 89.4L94.4 88.6" fill="none" stroke="#33475a" stroke-width=".7" stroke-linejoin="round" />
      <path d="M91.4 96.4H108.6L112 101.4Q112.4 103.4 110.4 103.4H89.6Q87.6 103.4 88 101.4Z" fill="#f27fb2" /><rect x="91.4" y="95.2" width="17.2" height="2.2" rx="1.1" fill="#c84c8c" />${dots([[95, 99], [100, 99], [105, 99], [94.4, 101.4], [100, 101.4], [105.6, 101.4]], 0.85, '#fff')}
      <g class="ld-swing" style="transform-origin:110.6px 102px"><path d="M110.6 102V111" stroke="#fff" stroke-width=".9" /><path transform="translate(110.6 113.4) scale(.62)" d="${STAR}" fill="#ffd84d" stroke="#ffd84d" stroke-width=".8" stroke-linejoin="round" /></g>`,
  },
  trofeo: {
    foot: [113, 154],
    art: `<path d="M106 122.8Q99.8 122 101.2 127.4Q102.6 131.8 108 132.2M120 122.8Q126.2 122 124.8 127.4Q123.4 131.8 118 132.2" fill="none" stroke="#e39b16" stroke-width="2.1" stroke-linecap="round" />
        <path d="M111.2 135.6H114.8L115.6 147.6H110.4Z" fill="#e39b16" /><rect x="109.6" y="137.4" width="6.8" height="2.8" rx="1.4" fill="#ffd34d" /><path d="M104.4 119.8H121.6Q122.2 134.4 113 137.2Q103.8 134.4 104.4 119.8Z" fill="#ffc22e" />${dim('M117.4 119.8H121.6Q122.2 134.4 113 137.2Q118.4 132.4 117.4 119.8Z', 0.14)}
        <rect x="103" y="117.8" width="20" height="3.2" rx="1.6" fill="#ffe07a" />${gleam('M106.4 123.4Q106.4 128.6 108.6 131.8', 1.5, 0.75)}<path transform="translate(113.4 127.6) scale(.86)" d="${STAR}" fill="#fff8df" stroke="#fff8df" stroke-width="1" stroke-linejoin="round" />
        <rect x="107.4" y="146.2" width="11.2" height="3.4" rx="1" fill="#8a5636" /><rect x="105" y="148.8" width="16" height="5.2" rx="1.4" fill="#6b3f26" />${dim('M118 148.8H119.6Q121 148.8 121 150.2V152.6Q121 154 119.6 154H118Z', 0.2)}<rect x="107" y="150.2" width="6.4" height="2.4" rx=".7" fill="#ffd34d" />`,
    // A perfect landing: it is a trophy.
    landed: (standing) => `<g class="ld-wobble">${standing}</g>${spark(82, 72, 1.1, 260)}${spark(119, 66, 1.4, 360)}${spark(116, 88, 0.8, 460)}`,
  },
  peluche: {
    foot: [112, 154],
    art: `${dots([[105.6, 121], [118.4, 121]], 3.3, '#a96f3e')}${dots([[105.8, 121.3], [118.2, 121.3]], 1.7, '#efc6a0')}
        <ellipse cx="112" cy="143.6" rx="7.6" ry="8.4" fill="#c18a55" />${dim('M113.6 135.3Q119.6 137 119.6 143.6T113.6 151.9Q117.6 143.6 113.6 135.3Z', 0.1)}<ellipse cx="111.4" cy="144.6" rx="4.6" ry="5.4" fill="#f0d3ad" /><path d="M111.4 140.2v8.8" stroke="#cfa373" stroke-width=".7" stroke-dasharray="1.4 1.1" />
        <path d="M105.8 138.6l-3.8 4.6M118.2 138.6l3.8 4.6" stroke="#a96f3e" stroke-width="4.4" stroke-linecap="round" />${dots([[106.2, 150.6], [117.8, 150.6]], 3.5, '#a96f3e')}${dots([[106, 150.8], [118, 150.8]], 1.8, '#efc6a0')}
        <circle cx="112" cy="127.4" r="8.3" fill="#c18a55" />${dim('M115 119.7Q120.3 121.8 120.3 127.4T115 135.1Q119 127.4 115 119.7Z', 0.1)}${gleam('M106.4 125Q107.2 122.2 109.8 121', 1.3, 0.4)}<ellipse cx="112" cy="130.6" rx="4" ry="3.1" fill="#f7e0c0" />
        ${dots([[108.4, 126.4], [115.6, 126.4]], 1.25, '#1b1d22')}${dots([[108.8, 126], [116, 126]], 0.4, '#fff')}${dots([[106.6, 129.4], [117.4, 129.4]], 1.3, '#ef8f7d')}<path d="M110.5 128.7H113.5Q113.3 130.4 112 130.6Q110.7 130.4 110.5 128.7Z" fill="#3b231a" /><path d="M112 130.6v.8M112 131.4q-1 1-2 .2M112 131.4q1 1 2 .2" fill="none" stroke="#3b231a" stroke-width=".6" stroke-linecap="round" />
        <path d="M112 136.2L106.8 133.4Q105.8 136.2 106.8 139ZM112 136.2L117.2 133.4Q118.2 136.2 117.2 139Z" fill="#e23b4e" stroke="#e23b4e" stroke-width=".8" stroke-linejoin="round" /><rect x="110.6" y="134.6" width="2.8" height="3.2" rx="1" fill="#a91f33" />`,
    // Sitting, as soft as it left, with its feet hanging.
    landed: (standing) => `<g class="ld-plop"><g transform="translate(0 3.4)">${standing}</g></g>`,
  },
  flores: {
    foot: [112.4, 154],
    art: `<path d="M104.6 130Q99.6 128.4 99.8 122.4Q105.4 123.6 107 129ZM120.2 130Q125.4 128 125 121.8Q119.4 123.4 117.8 129ZM109.4 124Q106.8 119 109.6 115.4Q112.6 119 111.8 124Z" fill="#3f9a57" /><path d="M101.2 123.8L105.4 129M123.8 123.2L119.6 129" stroke="#2c7a42" stroke-width=".7" stroke-linecap="round" />
        ${flower(103.8, 126.6, '#ff8fb8', '#ffe066', 1.08)}${flower(121, 126.4, '#a98af0', '#ffe066', 1.08)}${flower(116.8, 121, '#fff', '#fbb531', 1.05)}${flower(107.8, 121.2, '#ffd23f', '#b9672a', 1.05)}
        <path d="M101.6 129.8Q107 127.6 112.4 130Q118 127.6 123.2 129.8L115.8 153Q115.4 154 114.4 154H110.4Q109.4 154 109 153Z" fill="#f7e6cb" /><path d="M123.2 129.8Q118 127.6 112.4 130L113.2 154H114.4Q115.4 154 115.8 153Z" fill="#e3c89c" /><path d="M105.4 131.6L110.4 150M119.4 131.6L115 149" stroke="#cfae7c" stroke-width=".7" stroke-linecap="round" />
        <circle cx="112.4" cy="126.6" r="5" fill="#ee3d72" /><path d="M112.4 126.6Q114.6 125 113.4 123.6Q111 122.6 109.8 125Q109 128.4 112.4 129.4Q116.4 129 116 125.4" fill="none" stroke="#b81f50" stroke-width="1" stroke-linecap="round" />${gleam('M108.8 124.2Q109.6 122.8 111 122.3', 0.9, 0.6)}
        <path d="M107.2 141.4Q112 143.4 118.4 141.4L117.6 144.4Q112.4 146.2 108.2 144.4Z" fill="#ee3d72" /><path d="M107.8 142.8Q102.6 138.8 101.6 141.6Q101.4 145 107.8 142.8ZM107.8 143Q103.2 145.4 103.4 149.6L105.4 148.4L106.8 150Q108.8 146.4 107.8 143Z" fill="#d42c60" />`,
    // On its side, losing petals.
    landed: (standing) => `<g class="ld-slow">${topple(standing, 103, 84)}
      ${[[126, 560, 8, '#ff8fb8'], [121, 640, -6, '#ffd23f'], [131, 700, 12, '#a98af0'], [124, 800, 2, '#fff'], [129, 900, 7, '#ee3d72']].map(([x, delay, dx, color]) => falling(+x, 98, +dx, +delay, `<ellipse rx="2.6" ry="1.6" fill="${color}" />`)).join('')}</g>`,
  },
  // ---------- From «Tienda» ----------
  balon: {
    foot: [111.4, 144.4],
    art: `<circle cx="111.4" cy="133" r="11.4" fill="#f0832f" />${dim('M116 122.6A11.4 11.4 0 0 1 107.6 143.7Q120.6 140 116 122.6Z', 0.14)}
        <path d="M100.4 130.2Q111 134 122.4 130M108.6 122Q113.4 133 109.2 144.2M102.6 125.6Q108.4 133.4 104.4 142M118 123.8Q114 132.4 119.8 140.6" fill="none" stroke="#7d3513" stroke-width="1.1" stroke-linecap="round" />${gleam('M103.6 129.4Q104.6 126 107.2 124.4', 1.7, 0.6)}`,
    landed: (standing) => `<g class="ld-plop">${standing}</g>`,
  },
  // Not in the list: the season puts them there on New Year's Eve (see dressForSeason). Twelve, in a glass.
  uvas: {
    isTasty: true, foot: [110.8, 152.6],
    art: `<path d="M109.6 142H112V150.4H109.6Z" fill="#cfe6f5" /><path d="M104.6 152.6Q104.8 150.2 110.8 149.8Q116.8 150.2 117 152.6Z" fill="#e3f2fb" />${dim('M112.6 149.9Q116.8 150.3 117 152.6H114Q114 151 112.6 149.9Z')}
        <path d="M101.6 130.4H120Q120.2 142.8 110.8 143.4Q101.4 142.8 101.6 130.4Z" fill="#d9eefa" />
        ${[[107.2, 139.4], [112.6, 139.8], [116.4, 136], [104.6, 135], [110.4, 135.2], [103.8, 130.4], [108.6, 130.8], [113.4, 131], [117.8, 130.6], [106.4, 126.2], [111.2, 126.4], [115.6, 126.4]].map(([x, y]) => grape(x, y)).join('')}
        <path d="M101.6 130.4H120Q120.2 142.8 110.8 143.4Q101.4 142.8 101.6 130.4Z" fill="#dff3ff" fill-opacity=".32" /><path d="M101.6 130.4H120" stroke="#fff" stroke-opacity=".8" stroke-width=".9" stroke-linecap="round" />${gleam('M103.6 133.4Q104 138 106.6 140.4', 1.2, 0.8)}
        <path d="M111 123.6Q111.2 121 113.4 119.8" fill="none" stroke="#7a5a35" stroke-width="1.3" stroke-linecap="round" /><path d="M112 121.6Q113.6 117.4 118.4 118.6Q117.4 122.8 112 121.6Z" fill="#4f9a45" />`,
    // A few jump out and roll away.
    landed: (standing) => `<g class="ld-slow">${standing}${[[112, 260, 7], [88, 340, -6], [115, 460, 3], [85, 560, -9]].map(([x, delay, dx]) => falling(x, 84, dx, delay, grape(0, 0))).join('')}</g>`,
  },
  palomitas: {
    isTasty: true, foot: [110.8, 152.4],
    art: `${[[103.6, 129.6, 3.1], [117.6, 129.8, 3.1], [106.6, 125.4, 3.3], [114.4, 125, 3.4], [110.4, 122.8, 3.2], [110.6, 128.4, 3.8], [105, 131, 2.6], [116.2, 131.4, 2.6]].map(([x, y, r], i) => popcorn(x, y, r / 3, i * 47)).join('')}
        <path d="M102 131.6H119.6L117 150.6Q116.8 152.4 115 152.4H106.6Q104.8 152.4 104.6 150.6Z" fill="#fff8ec" /><path d="M102 131.6H105.4L107.2 152.4H106.6Q104.8 152.4 104.6 150.6ZM109 131.6H112.6L112.2 152.4H109.4ZM116.2 131.6H119.6L117 150.6Q116.8 152.4 115 152.4H114.4Z" fill="#e5394c" />
        <path d="M101.6 131.4q1.5 2.4 3 0q1.5 2.4 3 0q1.6 2.4 3.2 0q1.5 2.4 3 0q1.5 2.4 3 0q1.5 2.4 3 0V130.4H101.6Z" fill="#fff8ec" />${dim('M116 131.6H119.6L117 150.6Q116.8 152.4 115 152.4H113.4Q114.8 151.6 115 150Z', 0.12)}`,
    // Spilled, one by one.
    landed: (standing) => `<g class="ld-slow">${topple(standing, 106, 97)}
      ${[[127, 600, 5], [131, 680, -3], [124, 760, 9], [133, 850, 3], [128, 940, -5], [125, 1040, 6]].map(([x, delay, dx]) => falling(x, 100, dx, delay, popcorn(0, 0, 0.95, x * 31))).join('')}</g>`,
  },
  microfono: {
    foot: [114, 157], view: '87 116 44 44',
    art: `<g transform="translate(105 126.4) rotate(-20)"><path d="M-3.6 7H3.6L2.6 29.6Q2.4 31.4.6 31.4H-.6Q-2.4 31.4-2.6 29.6Z" fill="#8457ee" />${dim('M1.2 7H3.6L2.6 29.6Q2.4 31.4.6 31.4H0Q1 30.6 1.1 29.4Z', 0.2)}<rect x="-1.1" y="11" width="2.2" height="4.4" rx="1.1" fill="#fff" fill-opacity=".85" />
        <circle r="6.8" fill="#ccd4de" /><path d="M-6.2-2.6Q0-5 6.2-2.6M-6.7 1.2Q0-1 6.7 1.2M-5.2 4.4Q0 2.6 5.2 4.4M-3-6Q-5 0-3 6M0-6.8V6.8M3-6Q5 0 3 6" fill="none" stroke="#8b97a6" stroke-width=".7" />${gleam('M-4.2-2.4Q-3.2-4.8-1-5.4', 1.5, 0.85)}<rect x="-5" y="5" width="10" height="3.4" rx="1.5" fill="#ffcc3d" />${dim('M2.4 5H3.5Q5 5 5 6.7T3.5 8.4H2.4Z')}</g>`,
    // Mic drop.
    landed: () => `<g class="ld-stick"><g class="ld-topple" style="transform-origin:104px 102px;--r:76deg"><g transform="translate(100 95.4) rotate(180)"><path d="M-3.6 7H3.6L2.6 29.6Q2.4 31.4.6 31.4H-.6Q-2.4 31.4-2.6 29.6Z" fill="#8457ee" />${dim('M-1.2 7H-3.6L-2.6 29.6Q-2.4 31.4-.6 31.4H0Q-1 30.6-1.1 29.4Z', 0.2)}<circle r="6.8" fill="#ccd4de" /><path d="M-6.2-2.6Q0-5 6.2-2.6M-6.7 1.2Q0-1 6.7 1.2M-3-6Q-5 0-3 6M0-6.8V6.8M3-6Q5 0 3 6" fill="none" stroke="#8b97a6" stroke-width=".7" /><rect x="-5" y="5" width="10" height="3.4" rx="1.5" fill="#ffcc3d" /></g></g>
      ${spark(86, 92, 1.1, 0)}${spark(114, 90, 1.3, 40)}${spark(80, 82, 0.7, 110)}${spark(121, 78, 0.8, 90)}</g>`,
  },
  camara: {
    foot: [111, 146.6],
    art: `<rect x="103.4" y="121.4" width="7.4" height="4.4" rx="1.4" fill="#3c4656" /><path d="M99 128.4Q99 124.4 103 124.4H119Q123 124.4 123 128.4V142.6Q123 146.6 119 146.6H103Q99 146.6 99 142.6Z" fill="#fdf1dc" /><path d="M99 139.4H123V142.6Q123 146.6 119 146.6H103Q99 146.6 99 142.6Z" fill="#e9d6b6" />
        ${['#ee4f5f', '#ffb52e', '#4cbf7a', '#3f9be8'].map((color, i) => `<rect x="${(100.6 + i * 1.3).toFixed(1)}" y="124.4" width="1.3" height="15" fill="${color}" />`).join('')}${dim('M119.8 124.4Q123 124.6 123 128.4V142.6Q123 146.4 119.8 146.6Z', 0.12)}
        <circle cx="112.8" cy="132.4" r="6.4" fill="#3c4656" /><circle cx="112.8" cy="132.4" r="4.6" fill="#1f2733" /><circle cx="112.8" cy="132.4" r="3.1" fill="#4aa8e0" /><circle cx="111.6" cy="131.2" r="1.1" fill="#fff" fill-opacity=".9" />
        <rect x="117.4" y="126" width="4" height="3.2" rx="1" fill="#d9f2ff" /><circle cx="119.6" cy="137" r="1.2" fill="#ee4f5f" /><rect x="102.6" y="142" width="14" height="1.6" rx=".8" fill="#8d7450" />`,
    // It took the picture on the way down.
    landed: (standing) => `<g class="ld-slow">${standing}<g class="ld-drip" style="--d:420ms"><rect x="92.6" y="99" width="12.6" height="17" rx="1" fill="#fff" /><rect x="94" y="100.4" width="9.8" height="10.6" fill="#8fd6f7" /><path d="M94 108.4Q99 105.8 103.8 108.4V111H94Z" fill="#cd3b3b" /><circle cx="98.9" cy="105" r="2.4" fill="#e2ad86" /><path d="M96.4 104.6Q96.4 102 98.9 102T101.4 104.6L100.2 103.6L98.9 104.4L97.6 103.6Z" fill="#3b2416" /><path d="M97.9 105.2h.2M99.7 105.2h.2" stroke="#1b1d22" stroke-width=".8" stroke-linecap="round" /></g></g>`,
  },
  mando: {
    foot: [112.4, 147.4],
    art: `<g transform="translate(112.4 137.4)"><path d="M-10-8.6Q-9.8-10.4-8-10.4H-5.4Q-3.8-10.4-3.6-8.6ZM10-8.6Q9.8-10.4 8-10.4H5.4Q3.8-10.4 3.6-8.6Z" fill="#3b429c" />
        <path d="M-9.4-8.8H9.4Q12.9-8.8 13.8-5L15.6 4.8Q16.2 9.8 12.8 10Q10.4 10.1 8.8 7.2L7.6 5H-7.6L-8.8 7.2Q-10.4 10.1-12.8 10Q-16.2 9.8-15.6 4.8L-13.8-5Q-12.9-8.8-9.4-8.8Z" fill="#5d68e6" />${dim('M10.4-8.7Q13-8.2 13.8-5L15.6 4.8Q16.2 9.8 12.8 10Q11.8 10 11-.6Q10.8-6 10.4-8.7Z', 0.14)}${gleam('M-12.2-3.6Q-11.6-6.8-9.2-7.2', 1.4, 0.6)}
        <path d="M-9.4-5.4H-7.2V-3.2H-5V-1H-7.2V1.2H-9.4V-1H-11.6V-3.2H-9.4Z" fill="#fff" /><circle cx="8.4" cy="-5" r="1.5" fill="#ffd23f" /><circle cx="11.2" cy="-2.2" r="1.5" fill="#ff5d6c" /><circle cx="5.6" cy="-2.2" r="1.5" fill="#54c8ff" /><circle cx="8.4" cy=".6" r="1.5" fill="#5fdc8b" />
        <circle cx="-3.8" cy="2" r="2.5" fill="#2c3179" /><circle cx="-4.1" cy="1.6" r="1.5" fill="#aab1ff" /><circle cx="3.6" cy="2" r="2.5" fill="#2c3179" /><circle cx="3.3" cy="1.6" r="1.5" fill="#aab1ff" /><rect x="-2.2" y="-5.6" width="4.4" height="2" rx="1" fill="#2c3179" /></g>`,
    // It loses a few buttons.
    landed: (standing) => `<g class="ld-slow ld-stick"><g class="ld-dent">${standing}</g>
      ${[[88, 60, -9, '#ffd23f'], [96, 150, -4, '#ff5d6c'], [105, 100, 6, '#54c8ff'], [113, 210, 11, '#5fdc8b']].map(([x, delay, dx, color]) => falling(+x, 100, +dx, +delay, `<circle r="1.9" fill="${color}" /><circle cx="-.5" cy="-.5" r=".6" fill="#fff" fill-opacity=".8" />`)).join('')}</g>`,
  },
  varita: {
    foot: [116.4, 158], view: '83 110 50 50',
    art: `<path d="M109.2 127.6L118 156.4" stroke="#7a4fd0" stroke-width="3.6" stroke-linecap="round" /><path d="M108.8 128.4L117 155.4" stroke="#b596f2" stroke-width="1.1" stroke-linecap="round" /><path d="M116.6 151.8L118 156.4" stroke="#ffd34d" stroke-width="3.8" stroke-linecap="round" />
        <path d="M108.8 130.6Q103.6 133.4 103.4 139.4L105.8 137.6L107.2 140Q109.8 135.6 109.6 130.8ZM110 130.4Q115 131.4 118 136L115.2 136.4L115.4 139Q111 135.6 109.2 131Z" fill="#ff7fb4" />
        <g transform="translate(106.8 121.4) rotate(-17) scale(1.72)"><path d="${STAR}" fill="#ffc928" stroke="#ffc928" stroke-width="1.3" stroke-linejoin="round" />${dim('M0-5.5L1.7-1.9L5.5-1.5L2.6 1.1L3.4 5L0 3.1Z', 0.1)}</g>${gleam('M103 119.4L105 118.6', 1.6, 0.85)}
        ${twinkle(97.4, 117.6, 0.5, '#fff')}${twinkle(118.4, 112.6, 0.62, '#ffe88a')}${twinkle(97.4, 128.4, 0.42, '#ffb3d4')}`,
    // One last spell.
    landed: (standing) => `<g class="ld-wobble">${standing}</g>${spark(80, 78, 1.2, 120)}${spark(114, 60, 1.5, 220)}${spark(119, 84, 1, 320)}${spark(88, 56, 0.8, 400)}`,
  },
  guitarra: {
    foot: [113.4, 160.6], view: '85 107 56 56',
    art: `<path d="M110.6 117.6L110 111Q110.4 109 112.6 109.4L117 111L116.2 117.6Z" fill="#c98a45" />${dots([[109.6, 111.8], [109.7, 114.2], [109.9, 116.6]], 0.9, '#e6ebf1')}<rect x="111" y="116.8" width="4.8" height="27.6" fill="#e0aa66" /><path d="M111 120.6h4.8M111 124h4.8M111 127.2h4.8M111 130.2h4.8M111 133h4.8M111 135.6h4.8" stroke="#8f6432" stroke-width=".6" />
        <path d="M107.4 138.4Q104.2 135.4 102.8 139Q101.8 142 104 145.2Q105.4 147.4 103.4 149.8Q100.6 154.4 105 158.4Q109 161.4 114.4 160.6Q121.4 160.4 123.8 156Q125.6 151.4 122.4 148.4Q120.6 146.4 122.2 143.4Q124.4 138.6 121.6 137Q119.2 136.2 118.6 140.4Q118 143.6 113.4 143.6Q109.4 143.4 107.4 138.4Z" fill="#e8364f" />${dim('M121.6 137Q124.4 138.6 122.2 143.4Q120.6 146.4 122.4 148.4Q125.6 151.4 123.8 156Q121.4 160.4 114.4 160.6Q121 156 118.6 149.6Q117.6 145 121.6 137Z', 0.14)}
        <path d="M107.6 146.4Q112.4 144.6 117.8 147Q120.4 151.4 116.8 156.4Q111 158.6 107.8 155.4Q109.4 151 107.6 146.4Z" fill="#fff4e2" /><rect x="110.6" y="149" width="5.6" height="1.8" rx=".8" fill="#2a2f3a" /><rect x="110.6" y="152.2" width="5.6" height="1.8" rx=".8" fill="#2a2f3a" /><rect x="110.4" y="155.4" width="6" height="1.6" rx=".6" fill="#aab4c1" /><path d="M112.2 112V155.6M113.4 112V155.6M114.6 112V155.6" stroke="#f4f6f8" stroke-width=".35" />${gleam('M103.4 152Q103 155 105.6 157', 1.4, 0.6)}`,
    // The last chord.
    landed: (standing) => `<g class="ld-slow">${topple(standing, 109, 62)}
      ${[[-15, -26, 0, '#ffe066'], [-6, -38, 90, '#fff'], [8, -36, 40, '#8fdcff'], [16, -24, 150, '#ff9fc4'], [1, -30, 260, '#ffe066']].map(([x, y, delay, color]) => `<path class="ld-spray" style="--x:${x}px;--y:${y}px;--d:${delay}ms" d="M98.6 84V77.4L102.6 76.4V82.6M98.6 84A1.4 1.1 0 1 1 95.8 84A1.4 1.1 0 1 1 98.6 84M102.6 82.6A1.4 1.1 0 1 1 99.8 82.6A1.4 1.1 0 1 1 102.6 82.6" fill="${color}" stroke="${color}" stroke-width=".9" />`).join('')}</g>`,
  },
  sable: {
    foot: [114, 157], view: '87 106 54 54',
    art: `<path d="M114 138V112.6" stroke="#3df07c" stroke-opacity=".28" stroke-width="8.4" stroke-linecap="round" /><path d="M114 138V112.6" stroke="#4bf088" stroke-width="5" stroke-linecap="round" /><path d="M114 138V113" stroke="#f0fff5" stroke-width="2.2" stroke-linecap="round" />
        <path d="M110.6 136.4H117.4L116.8 140H111.2Z" fill="#e6ebf1" /><rect x="111.2" y="139" width="5.6" height="18" rx="1.6" fill="#aab4c1" />${dim('M114.8 139H115.2Q116.8 139 116.8 140.6V155.4Q116.8 157 115.2 157H114.8Z', 0.2)}<rect x="110.8" y="149.8" width="6.4" height="1.5" rx=".6" fill="#3a4454" /><rect x="110.8" y="152.6" width="6.4" height="1.5" rx=".6" fill="#3a4454" /><rect x="110.6" y="155.4" width="6.8" height="2.4" rx="1" fill="#ffcc3d" />`,
    // Point first: it melts its way in.
    landed: () => `<g class="ld-slow ld-stick"><ellipse class="ld-spread" cx="100" cy="102.6" rx="11" ry="3" fill="#ff9a3c" /><ellipse class="ld-spread" cx="100" cy="102.4" rx="6.4" ry="1.8" fill="#fff0b8" />
      <g class="ld-sink"><path d="M100 101V76" stroke="#3df07c" stroke-opacity=".28" stroke-width="8.4" /><path d="M100 101V76" stroke="#4bf088" stroke-width="5" /><path d="M100 101V76" stroke="#f0fff5" stroke-width="2.2" /><path d="M96.6 77.6H103.4L102.8 74H97.2Z" fill="#e6ebf1" /><rect x="97.2" y="57" width="5.6" height="18" rx="1.6" fill="#aab4c1" />${dim('M100.8 57H101.2Q102.8 57 102.8 58.6V73.4Q102.8 75 101.2 75H100.8Z', 0.2)}<rect x="96.8" y="62.6" width="6.4" height="1.5" rx=".6" fill="#3a4454" /><rect x="96.8" y="59.8" width="6.4" height="1.5" rx=".6" fill="#3a4454" /><rect x="96.6" y="56.2" width="6.8" height="2.4" rx="1" fill="#ffcc3d" /></g>
      ${drip(92.4, 103, 13, '#ff9a3c', 200, 3.2)}${drip(107, 103, 18, '#ff9a3c', 340, 3.4)}${spark(87, 96, 1, 40)}${spark(114, 94, 1.2, 120)}${spark(110, 86, 0.7, 260)}</g>`,
  },
};

const plain = (markup: string): string => markup.replace(/ (class|pathLength)="[^"]*"/g, '');

// «nada» has none: both arms hang.
export const isHolding = (id: string): boolean => id in ITEMS;
export const isTasty = (id: string): boolean => !!ITEMS[id]?.isTasty;
export const itemArt = (id: string): string => ITEMS[id]?.art ?? '';
// Alone, for the window of the shop.
export const itemSvg = (id: string): string => `<svg class="held" viewBox="${ITEMS[id]?.view ?? '91 114 42 42'}" aria-hidden="true">${plain(itemArt(id))}</svg>`;
export function landedArt(id: string): string {
  const item = ITEMS[id];
  if (!item) return '';
const standing = `<g transform="translate(${(100 - item.foot[0]).toFixed(1)} ${(102 - item.foot[1]).toFixed(1)})">${plain(item.art)}</g>`;
  return item.landed ? item.landed(standing) : standing;
}
