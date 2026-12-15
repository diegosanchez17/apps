// What the character holds. Drawn upright, as when it is at the mouth (101.5, 125): the arm tilts it the rest of the time.
// The hand goes on top, at (114, 145). The classes are those of the sip: the level drops and the straw fills.

interface Item {
  // Things to drink or eat reach pursed lips; the others are just shown, with a smile.
  isTasty?: boolean;
  art: string;
  // The middle of its bottom edge, to stand it on the kettlebell at the end of the opening screen.
  foot: [x: number, y: number];
  // How it ends up there, given the object standing: each one falls its own way. Without it, it just stands.
  landed?(standing: string): string;
}

const straw = (color: string, juice: string, width = 2): string => `
        <path d="M111 125L108 119L101.5 125" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" />
        <path class="sip-straw" d="M111 125L108 119L101.5 125" pathLength="1" fill="none" stroke="${juice}" stroke-width="${(width * 0.55).toFixed(1)}" stroke-linecap="round" stroke-linejoin="round" />`;
const dots = (points: [number, number][], r: number, color: string): string =>
  `<g fill="${color}">${points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="${r}" />`).join('')}</g>`;
const flower = (x: number, y: number, petal: string, heart: string): string =>
  `${dots([[x, y - 2.2], [x + 2.1, y - 0.7], [x + 1.3, y + 1.8], [x - 1.3, y + 1.8], [x - 2.1, y - 0.7]], 1.9, petal)}<circle cx="${x}" cy="${y}" r="1.5" fill="${heart}" />`;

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
    isTasty: true, foot: [110.5, 151],
    art: `<rect x="104" y="128" width="13" height="23" rx="3.5" fill="#f1f5f9" />
        <rect class="sip-level" x="105.5" y="135" width="10" height="14.5" rx="2.5" fill="#f472b6" />
        <rect x="103" y="124.5" width="17" height="5" rx="2" fill="#111317" />${straw('#38bdf8', '#f472b6')}`,
    landed: () => `<rect x="93.5" y="80" width="13" height="22" rx="3.5" fill="#f1f5f9" />
            <rect x="95" y="91.2" width="10" height="9.3" rx="2.5" fill="#f472b6" />
            <rect x="92.5" y="76" width="15" height="5.5" rx="2" fill="#111317" />
            <path d="M101 77L97 70" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" />`,
  },
  botella: {
    isTasty: true, foot: [110.5, 152],
    art: `<rect x="104" y="127.5" width="13" height="24.5" rx="4" fill="#d6f1ff" /><rect class="sip-level" x="105.4" y="133.5" width="10.2" height="17" rx="3" fill="#38a9e8" />
        <path d="M113.6 136h2.6M112.6 140h3.6" stroke="#fff" stroke-width="1" stroke-linecap="round" />
        <rect x="103.4" y="124" width="14.2" height="5" rx="2" fill="#17466e" />${straw('#e8eef5', '#38a9e8', 2.4)}`,
    // The bottle flip of a lifetime.
    landed: (standing) => `<g class="ld-wobble">${standing}</g>`,
  },
  cafe: {
    isTasty: true, foot: [110.8, 152],
    art: `<path d="M103.6 128.4H118L116.2 150.4Q116 152 114.4 152H107.2Q105.6 152 105.4 150.4Z" fill="#f4f1ec" />
        <path class="sip-level" d="M104.8 134H116.8L115.4 149.4Q115.3 150.6 114.2 150.6H107.4Q106.3 150.6 106.2 149.4Z" fill="#9a683f" />
        <g fill="#fff" fill-opacity=".5"><rect x="106" y="134.6" width="4" height="4" rx="1" transform="rotate(-12 108 136.6)" /><rect x="111.4" y="135.4" width="4" height="4" rx="1" transform="rotate(16 113.4 137.4)" /></g>
        <rect x="102.8" y="125.2" width="16" height="4.2" rx="1.8" fill="#dfe5ea" />${straw('#1f7a4d', '#9a683f')}`,
    landed: (standing) => `<g class="ld-slow">${drip(127.5, 104, 30, '#9a683f', 640, 5)}${drip(132, 106, 20, '#9a683f', 720)}${drip(123.4, 104, 14, '#9a683f', 800, 3.4)}${topple(standing, 106, 99)}</g>`,
  },
  burbujas: {
    isTasty: true, foot: [110.8, 152],
    art: `<path d="M103.6 128.4H118L116.2 150.4Q116 152 114.4 152H107.2Q105.6 152 105.4 150.4Z" fill="#f7f2fb" />
        <path class="sip-level" d="M104.7 132.6H116.9L115.4 149.4Q115.3 150.6 114.2 150.6H107.4Q106.3 150.6 106.2 149.4Z" fill="#c9a6e4" />
        ${dots([[107.8, 149], [110.8, 149.2], [113.8, 149], [108.4, 146.2], [112.8, 146.4], [110.4, 143.6]], 1.35, '#3a2030')}
        <path d="M103 128.8Q103.6 121.8 110.8 121.8Q118 121.8 118.6 128.8Z" fill="#efe6f7" /><rect x="102.8" y="127" width="16" height="2.6" rx="1.2" fill="#d9c5ec" />${straw('#ff7ab0', '#c9a6e4', 2.9)}`,
    // It empties to the other side, pearls and all.
    landed: (standing) => `<g class="ld-slow">${drip(72.5, 104, 26, '#c9a6e4', 640, 5)}${drip(68, 106, 16, '#c9a6e4', 740)}
      ${[[70, 620, -5], [73, 690, 2], [68, 760, -9], [74, 830, 4], [71, 900, -2], [69, 970, -7]].map(([x, delay, dx]) => falling(x, 105, dx, delay, '<circle r="2.3" fill="#5b3350" stroke="#c9a6e4" stroke-width=".8" />')).join('')}
      ${topple(standing, 94, -99)}</g>`,
  },
  lata: {
    isTasty: true, foot: [110.5, 152],
    art: `<rect x="104.8" y="126.6" width="11.4" height="25.4" rx="2.6" fill="#171a21" /><path d="M106 127L107 124.4H114L115 127Z" fill="#cfd6df" />
        <rect x="104.8" y="130" width="11.4" height="1.6" fill="#a3e635" /><path d="M112.4 132.6L107.6 139.4H110.4L108.8 145L114 137.6H111.2Z" fill="#a3e635" />${straw('#f1f5f9', '#a3e635')}`,
    // Dented, and spraying.
    landed: (standing) => `<g class="ld-slow ld-stick"><g class="ld-dent">${standing}</g>
      ${[[-16, -22, 0], [-9, -34, 40], [0, -40, 0], [8, -32, 60], [15, -20, 20], [-12, -28, 190], [4, -38, 170], [12, -27, 230], [-5, -33, 320], [7, -24, 350]].map(([x, y, delay]) => `<circle class="ld-spray" style="--x:${x}px;--y:${y}px;--d:${delay}ms" cx="100" cy="80" r="2.3" fill="${delay % 20 ? '#fff' : '#d9f99d'}" />`).join('')}</g>`,
  },
  platano: {
    isTasty: true, foot: [113, 154],
    art: `<path d="M113.4 143Q110 131.6 103.2 126.6" fill="none" stroke="#fff3cf" stroke-width="6.4" stroke-linecap="round" />
        <path d="M114 151Q115 143.6 111.8 137.6" fill="none" stroke="#f3c21f" stroke-width="7.4" stroke-linecap="round" /><path d="M113.4 153.4l-.6 2" stroke="#6b4a1c" stroke-width="2.6" stroke-linecap="round" />
        <path d="M108.6 135.6Q102.4 138 101.4 145.4Q107 144.4 112 139.6Z" fill="#f7d049" /><path d="M112.4 134Q119.6 134.6 122 141.4Q116.6 142.4 111.6 139.6Z" fill="#e3b012" />`,
    // Head down, with the peel flopping over the handle.
    landed: () => `<g class="ld-stick"><ellipse class="ld-spread" cx="100" cy="100.6" rx="10" ry="3.4" fill="#fff3cf" /><path d="M100 98V88" stroke="#fff3cf" stroke-width="7" stroke-linecap="round" />
      <path d="M100 91Q101.6 80 98.6 72" fill="none" stroke="#f3c21f" stroke-width="7.6" stroke-linecap="round" /><path d="M98 69.6l-.8-3.6" stroke="#6b4a1c" stroke-width="3" stroke-linecap="round" />
      <path class="ld-flap" style="transform-origin:97px 86px;--r:70deg" d="M98 83Q87 85 81.6 97Q79.6 103 82 106Q90 101 99 92Z" fill="#f7d049" /><path class="ld-flap" style="transform-origin:103px 86px;--r:-70deg" d="M102 83Q113 85 118.4 97Q120.4 103 118 106Q110 101 101 92Z" fill="#e3b012" />
      <path class="ld-flap" style="transform-origin:100px 86px;--r:-40deg" d="M97 85Q94.6 98 99 108Q104.6 99 103.4 85Z" fill="#f3c21f" /></g>`,
  },
  helado: {
    isTasty: true, foot: [112, 157.4],
    // Darker than any hand, and long enough for its tip to show below it.
    art: `<path d="M98.8 128.4L112.4 122.6L119.4 156.4Q119.2 158 117.8 157.4Z" fill="#b9732f" stroke="#b9732f" stroke-width="1" stroke-linejoin="round" /><path d="M100.4 130.7L114.5 134.3M112.9 125.4L105.5 138.1M104.7 137.0L115.7 141.2M114.3 132.9L109.5 143.8M109.1 143.3L117.0 148.1M115.6 140.5L113.5 149.6M113.5 149.6L118.0 153.6M117.0 148.1L116.6 154.1" fill="none" stroke="#7d4716" stroke-width=".9" />
        <circle cx="105.4" cy="125.4" r="7" fill="#f7a8c6" /><path d="M98.8 127.6Q100.4 131.6 103 129.6Q105.4 132.4 107.6 129.4Q110.6 130.6 112.2 127.2Z" fill="#f7a8c6" />
        <path d="M101 121.8q2-2.8 5-2.8" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.4" stroke-linecap="round" />
        <path d="M105 127.6l1.6.8M109 124l1.2-1.2M102.4 125.4l.4 1.6M106.4 122.6l1.4.2" stroke="#7a3e2a" stroke-width="1.1" stroke-linecap="round" />`,
    // Upside down, and it melts over the handle.
    landed: () => `<g class="ld-slow ld-stick">
      ${drip(91, 100, 15, '#f7a8c6', 120)}${drip(96.6, 100, 25, '#f7a8c6', 260, 4.6)}${drip(103, 100, 12, '#f7a8c6', 60)}${drip(108.6, 100, 20, '#f7a8c6', 380)}
      <path class="ld-spread" d="M84 101.4Q86 97 93 97H107Q114 97 116 101.4Q115 105 108 104.4H92Q85 105 84 101.4Z" fill="#f7a8c6" />
      <g class="ld-sink"><path d="M92.4 89H107.6L101 57.4Q100 56 99 57.4Z" fill="#b9732f" stroke="#b9732f" stroke-linejoin="round" /><path d="M94 83L104.6 88.6M96 73.6L106 82M98 64.4L103.6 70.6M106 83L95.4 88.6M104 73.6L94 82M102 64.4L96.4 70.6" stroke="#7d4716" stroke-width=".9" /></g>
      <g class="ld-melt"><circle cx="100" cy="94" r="7.8" fill="#f7a8c6" /><path d="M95.6 92l1.6 1M102 90.4l1.4-.8M99 97l1.6-.4M104 95.4l.6-1.6" stroke="#7a3e2a" stroke-width="1.1" stroke-linecap="round" /></g></g>`,
  },
  donut: {
    isTasty: true, foot: [105.4, 145.2],
    art: `<g transform="translate(105.4 132.6) scale(1.28) translate(-108 -134.6)"><circle cx="108" cy="134.6" r="6.2" fill="none" stroke="#d79a52" stroke-width="7.4" /><circle cx="108" cy="134.2" r="6.2" fill="none" stroke="#f472b6" stroke-width="5.2" />
        <path d="M102.4 131.4l1 1.4M106.4 127.4l1.6.4M112.6 129.6l-.8 1.4M114.4 135l.2-1.6M103 138l1.4-.8M110.6 139.6l1.4-.8M101.6 135.4l.2-1.4" stroke="#fff" stroke-width="1.1" stroke-linecap="round" />
        <path d="M109.6 128l1.2.8M113.4 132.4l.8.4M105.4 139.8l1.4.4M103.4 129.6l1-.8" stroke="#ffe066" stroke-width="1.1" stroke-linecap="round" /></g>`,
    // Icing down, of course.
    landed: () => `<g class="ld-slow ld-stick">${drip(90.6, 100, 11, '#f472b6', 160)}${drip(97, 100, 17, '#f472b6', 300, 4.4)}${drip(108, 100, 13, '#f472b6', 80)}
      <g class="ld-dent"><rect x="86" y="86.4" width="28" height="11.6" rx="5.8" fill="#d79a52" /><path d="M91 89.4Q100 87.4 108 89.2" fill="none" stroke="#f0c48a" stroke-width="1.4" stroke-linecap="round" /><path d="M85.4 95.4Q100 92.6 114.6 95.4Q116 102.6 109 102.6H91Q84 102.6 85.4 95.4Z" fill="#f472b6" />
      <path d="M90 97.6l1.6 1M97 99.6l1.8-.6M104 97.4l1.4 1.2M110 99.4l1.2-1" stroke="#fff" stroke-width="1.1" stroke-linecap="round" /></g>
      ${[[88, 90, -14, '#fff'], [95, 170, -6, '#ffe066'], [106, 130, 8, '#fff'], [112, 210, 15, '#ffe066']].map(([x, delay, dx, color]) => falling(+x, 100, +dx, +delay, `<rect x="-1.6" y="-.6" width="3.2" height="1.2" rx=".6" fill="${color}" />`)).join('')}</g>`,
  },
  pizza: {
    isTasty: true, foot: [113, 150],
    art: `<path d="M100.8 124.6L121.4 134.4Q118.6 143.6 110.4 148.6Z" fill="#fbc04a" /><path d="M121.2 133.6Q118.6 144 109.6 149" fill="none" stroke="#c4853d" stroke-width="4.4" stroke-linecap="round" />
        ${dots([[107.4, 131], [113.6, 134], [110.2, 139.4]], 2.2, '#c93a2b')}<path d="M104.6 128.4l.8.8M116 138.2l-1 1M112 130.6l1.2.2M107.6 135.6l.6 1" stroke="#3f8f5b" stroke-width="1.1" stroke-linecap="round" />`,
    // Caught by the crust, with the tip hanging and the cheese running.
    landed: () => `<g class="ld-slow ld-stick">${drip(90.5, 108, 19, '#fbc04a', 160, 3.4)}${drip(95.6, 116, 24, '#fbc04a', 300, 3.8)}${drip(103.6, 116, 15, '#fbc04a', 80, 3.4)}${drip(109.4, 108, 23, '#fbc04a', 380, 3.6)}
      <g class="ld-hang"><path d="M83 99Q100 93 117 99L101.6 128Q100 130 98.4 128Z" fill="#fbc04a" /><g fill="#c93a2b"><circle cx="92.6" cy="104" r="3.4" /><circle cx="106.6" cy="105" r="3.6" /><circle cx="99.6" cy="115.4" r="3.2" /></g>
      <path d="M99 101.4l1.8 1M98 108.6l1.6-1M103.4 111.4l.8 1.6M100.6 122l-.8 1.4" stroke="#4d8b3a" stroke-width="1.2" stroke-linecap="round" /></g>
      <path d="M82.6 99.4Q100 91.6 117.4 99.4" fill="none" stroke="#c4853d" stroke-width="6.4" stroke-linecap="round" /><path d="M84 97.6Q100 90.6 116 97.6" fill="none" stroke="#e0a860" stroke-width="1.8" stroke-linecap="round" />
      ${falling(99, 120, 4, 420, '<circle r="3" fill="#c93a2b" />')}</g>`,
  },
  mancuerna: {
    foot: [114, 153.4],
    art: `<rect x="100" y="143.2" width="28" height="3.6" rx="1.8" fill="#cbd2dc" /><g fill="#2a2d34"><rect x="103.8" y="136.6" width="4.6" height="16.8" rx="1.8" /><rect x="119.6" y="136.6" width="4.6" height="16.8" rx="1.8" /></g>
        <g fill="#454a55"><rect x="100.4" y="139" width="3.8" height="12" rx="1.6" /><rect x="123.8" y="139" width="3.8" height="12" rx="1.6" /></g><path d="M105.2 138.8v5M121 138.8v5" stroke="#fff" stroke-opacity=".25" stroke-width="1" stroke-linecap="round" />`,
    // Iron on iron: no bounce, and sparks.
    landed: (standing) => `<g class="ld-stick">${standing}${spark(84, 98, 1, 0)}${spark(116, 97, 1.2, 40)}${spark(79, 88, 0.6, 90)}${spark(122, 86, 0.7, 70)}</g>`,
  },
  movil: {
    foot: [112.5, 152],
    art: `<path d="M117.4 119V113.4" stroke="#c84c8c" stroke-width="2" stroke-linecap="round" /><rect x="105.6" y="118" width="13.8" height="15.4" rx="2.8" fill="#f27fb2" /><rect x="107.6" y="120.4" width="9.8" height="9.6" rx="1.2" fill="#c7efff" />
        <path d="M112.5 127.6l-2.6-2.5q-.6-1.6 1-1.8q1.1 0 1.6 1.1q.5-1.1 1.6-1.1q1.6.2 1 1.8Z" fill="#f2518d" /><rect x="105.6" y="135" width="13.8" height="17" rx="2.8" fill="#f27fb2" /><rect x="106.6" y="132.8" width="11.8" height="2.8" rx="1.2" fill="#c84c8c" />
        ${dots([[109, 138.4], [112.5, 138.4], [116, 138.4], [109, 141.2], [112.5, 141.2], [116, 141.2]], 0.95, '#fff')}
        <path d="M119 137q3.4 1.6 2.6 6" fill="none" stroke="#fff" stroke-width=".8" /><path transform="translate(121.6 145.4) scale(.52)" d="M0-5L1.5-1.6L5-1.3L2.3 1L3.2 4.6L0 2.6L-3.2 4.6L-2.3 1L-5-1.3L-1.5-1.6Z" fill="#ffe066" />`,
    // Open like a laptop, with the screen cracked and the charm swinging.
    landed: () => `<path d="M107.4 82V75.6" stroke="#c84c8c" stroke-width="2" stroke-linecap="round" /><rect x="91" y="79" width="18" height="17.4" rx="2.8" fill="#f27fb2" /><rect x="93.4" y="81.6" width="13.2" height="11.6" rx="1.2" fill="#c7efff" />
      <path d="M100 91l-3.2-3q-.7-1.9 1.2-2.1q1.3 0 2 1.3q.7-1.3 2-1.3q1.9.2 1.2 2.1Z" fill="#f2518d" /><path class="ld-show" d="M105.6 81.6L102.6 85L104.2 87L99.6 89.4L98.6 93.2M102.6 85L98 83.4M99.6 89.4L94.4 88.6" fill="none" stroke="#33475a" stroke-width=".7" stroke-linejoin="round" />
      <path d="M91.4 96.4H108.6L112 101.4Q112.4 103.4 110.4 103.4H89.6Q87.6 103.4 88 101.4Z" fill="#f27fb2" /><rect x="91.4" y="95.2" width="17.2" height="2.2" rx="1.1" fill="#c84c8c" />${dots([[95, 99], [100, 99], [105, 99], [94.4, 101.4], [100, 101.4], [105.6, 101.4]], 0.85, '#fff')}
      <g class="ld-swing" style="transform-origin:110.6px 102px"><path d="M110.6 102V111" stroke="#fff" stroke-width=".9" /><path transform="translate(110.6 113.4) scale(.6)" d="M0-5L1.5-1.6L5-1.3L2.3 1L3.2 4.6L0 2.6L-3.2 4.6L-2.3 1L-5-1.3L-1.5-1.6Z" fill="#ffe066" /></g>`,
  },
  trofeo: {
    foot: [113, 154],
    art: `<path d="M105 123.6Q98.6 123 100.4 128.4Q102 132.4 107 132.6M121 123.6Q127.4 123 125.6 128.4Q124 132.4 119 132.6" fill="none" stroke="#e0a21a" stroke-width="1.8" stroke-linecap="round" />
        <path d="M103.8 120H122.2Q122.6 135 113 137.4Q103.4 135 103.8 120Z" fill="#fbc531" /><rect x="102.8" y="118.6" width="20.4" height="3" rx="1.5" fill="#ffdd6e" /><path d="M111.4 136.6H114.6L115.4 148.6H110.6Z" fill="#e0a21a" />
        <rect x="105.6" y="148" width="14.8" height="6" rx="1.6" fill="#5b3a26" /><path transform="translate(113 128.2) scale(.8)" d="M0-5L1.5-1.6L5-1.3L2.3 1L3.2 4.6L0 2.6L-3.2 4.6L-2.3 1L-5-1.3L-1.5-1.6Z" fill="#fff6d8" />`,
    // A perfect landing: it is a trophy.
    landed: (standing) => `<g class="ld-wobble">${standing}</g>${spark(82, 72, 1.1, 260)}${spark(119, 66, 1.4, 360)}${spark(116, 88, 0.8, 460)}`,
  },
  peluche: {
    foot: [112, 154],
    art: `${dots([[106.2, 121.4], [117.8, 121.4]], 3, '#a56f40')}${dots([[106.2, 121.4], [117.8, 121.4]], 1.5, '#e7c69c')}
        ${dots([[106.6, 151], [117.4, 151]], 3.1, '#a56f40')}<ellipse cx="112" cy="143.6" rx="7.2" ry="8.2" fill="#b98350" /><ellipse cx="112" cy="144.6" rx="4.4" ry="5.2" fill="#e7c69c" />
        <path d="M106 138.6l-3.4 4.4M118 138.6l3.4 4.4" stroke="#a56f40" stroke-width="4" stroke-linecap="round" /><circle cx="112" cy="127.4" r="7.8" fill="#b98350" /><ellipse cx="112" cy="130.2" rx="3.6" ry="2.8" fill="#e7c69c" />
        ${dots([[108.8, 126.2], [115.2, 126.2]], 1.05, '#1b1d22')}<ellipse cx="112" cy="129.2" rx="1.3" ry=".95" fill="#1b1d22" /><path d="M112 135.8L107.6 133.6V138ZM112 135.8L116.4 133.6V138Z" fill="#cd3b3b" stroke="#cd3b3b" stroke-linejoin="round" />`,
    // Sitting, as soft as it left, with its feet hanging.
    landed: (standing) => `<g class="ld-plop"><g transform="translate(0 3.4)">${standing}</g></g>`,
  },
  flores: {
    foot: [112.4, 154],
    art: `<path d="M106 131l-3.6-5.4M119 131l3.8-5.6M112.4 129v-9" stroke="#3f8f5b" stroke-width="1.8" stroke-linecap="round" /><path d="M102 129.4L123 129.4L115.6 153.4H109.4Z" fill="#f3e3c8" /><path d="M123 129.4L112.4 141L115.6 153.4Z" fill="#dfc9a4" />
        ${flower(104, 126, '#ff8fb8', '#ffe066')}${flower(121, 126, '#ff8fb8', '#ffe066')}${flower(112.4, 119.4, '#ffd84d', '#b9772a')}${flower(108.4, 129.2, '#fff', '#fbc531')}${flower(116.8, 129.2, '#b79bf0', '#ffe066')}${flower(112.6, 125.4, '#f2518d', '#ffe066')}`,
    // On its side, losing petals.
    landed: (standing) => `<g class="ld-slow">${topple(standing, 103, 84)}
      ${[[126, 560, 8, '#ff8fb8'], [121, 640, -6, '#ffd84d'], [131, 700, 12, '#b79bf0'], [124, 800, 2, '#fff'], [129, 900, 7, '#f2518d']].map(([x, delay, dx, color]) => falling(+x, 98, +dx, +delay, `<ellipse rx="2.6" ry="1.6" fill="${color}" />`)).join('')}</g>`,
  },
};

const plain = (markup: string): string => markup.replace(/ (class|pathLength)="[^"]*"/g, '');

// «nada» has none: both arms hang.
export const isHolding = (id: string): boolean => id in ITEMS;
export const isTasty = (id: string): boolean => !!ITEMS[id]?.isTasty;
export const itemArt = (id: string): string => ITEMS[id]?.art ?? '';
export function landedArt(id: string): string {
  const item = ITEMS[id];
  if (!item) return '';
const standing = `<g transform="translate(${(100 - item.foot[0]).toFixed(1)} ${(102 - item.foot[1]).toFixed(1)})">${plain(item.art)}</g>`;
  return item.landed ? item.landed(standing) : standing;
}
