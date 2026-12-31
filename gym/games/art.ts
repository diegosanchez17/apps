// The pictures of the games: small painted objects (body, shade, light and a dark outline), for the pieces you play
// with. The line icons of shared/icons.ts stay for buttons.

const INK = '#2b1531';

// `o` paints a shape with its outline, `f` without it, `l` draws a stroke and `ol` an outlined one.
const o = (d: string, fill: string, width = 3): string => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${width}"/>`;
const f = (d: string, fill: string, opacity = 1): string => `<path d="${d}" fill="${fill}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
const l = (d: string, color: string, width: number, opacity = 1): string => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"${opacity < 1 ? ` opacity="${opacity}"` : ''}/>`;
const ol = (d: string, color: string, width: number): string => l(d, INK, width + 6) + l(d, color, width);
const turn = (deg: number, body: string): string => `<g transform="rotate(${deg} 32 32)">${body}</g>`;

const circle = (x: number, y: number, r: number): string => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const box = (x: number, y: number, w: number, h: number, r: number): string =>
  `M${x + r} ${y}h${w - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${2 * r - w}a${r} ${r} 0 0 1 ${-r} ${-r}v${2 * r - h}a${r} ${r} 0 0 1 ${r} ${-r}z`;
// The dark side of a ball lit from the upper left, and its shine.
const moon = (x: number, y: number, r: number, color: string, opacity = 1): string =>
  f(`M${x + r * 0.62} ${y - r * 0.78}A${r} ${r} 0 1 1 ${x - r * 0.78} ${y + r * 0.62}A${r * 1.12} ${r * 1.12} 0 0 0 ${x + r * 0.62} ${y - r * 0.78}z`, color, opacity);
const shine = (x: number, y: number, r: number, width: number, opacity = 0.85): string =>
  l(`M${x - r * 0.95} ${y + r * 0.1}A${r} ${r} 0 0 1 ${x - r * 0.2} ${y - r * 0.95}`, '#fff', width, opacity);

interface Paint { end: string; base: string; shade: string; light: string; bar: string; barShade: string }
const BLUE: Paint = { end: '#aebccf', base: '#3d8bff', shade: '#2060d2', light: '#a5caff', bar: '#dfe7f1', barShade: '#9aa9be' };
const GOLD: Paint = { end: '#f0a21c', base: '#ffc93c', shade: '#ea9212', light: '#fff0b0', bar: '#ffe9a0', barShade: '#e09a1e' };
const dumbbellSide = (flip: boolean, p: Paint): string => {
  const x = (at: number, w: number): number => (flip ? 64 - at - w : at);
  return o(box(x(1.5, 6), 27, 6, 10, 2), p.end) + o(box(x(6, 8), 18, 8, 28, 3.5), p.base) + f(box(x(7.5, 5), 34, 5, 10.5, 2), p.shade)
    + f(box(x(7.5, 5), 19.5, 5, 5, 2), p.light) + o(box(x(14, 9), 12, 9, 40, 4), p.base) + f(box(x(15.5, 6), 35, 6, 15.5, 2.5), p.shade)
    + f(box(x(15.5, 6), 13.5, 6, 7, 2.5), p.light);
};
const dumbbell = (p: Paint): string =>
  turn(-32, o(box(20, 27.5, 24, 9, 1), p.bar) + f(box(21.5, 32.5, 21, 3, 1), p.barShade) + dumbbellSide(false, p) + dumbbellSide(true, p));

const HEART = 'M32 56C14 43 6 33 6 22.500C6 14 12.5 8 20 8C25 8 29.5 10.5 32 15C34.5 10.5 39 8 44 8C51.5 8 58 14 58 22.500C58 33 50 43 32 56z';
const STAR = 'M32 5.500L39.7 22.200L58 24.500L44.5 37L48 55.200L32 46.200L16 55.200L19.5 37L6 24.500L24.3 22.200z';

export const ART = {
  dumbbell: dumbbell(BLUE),

  kettlebell: ol('M20.5 33C15.5 21 19 10.5 32 10.500C45 10.5 48.5 21 43.5 33', '#c9d3e0', 6) + l('M20 22C21 15.5 25 11.5 31 10.6', '#fff', 2.2, 0.9)
    + o('M32 23C44 23 52 31.5 52 42C52 49 48.5 54.5 44 58.500H20C15.5 54.5 12 49 12 42C12 31.5 20 23 32 23z', '#ff4a4f')
    + f('M45.5 27.800C52 33 53 46 43.4 57H20.600C19 55.5 17.6 54 16.5 52C32 55.5 46 46 45.5 27.800z', '#cf2138')
    + shine(31, 41, 14.5, 4) + o(circle(32, 42, 7.5), '#fff6e3', 2.5) + f(box(28.3, 40.4, 7.4, 3.2, 1.5), '#ff4a4f'),

  timer: o(box(27, 2.5, 10, 8, 2.5), '#c9d3e0') + turn(42, o(box(28.5, 5.5, 7, 7, 2), '#c9d3e0')) + o(circle(32, 36, 23), '#ff9a1f')
    + moon(32, 36, 21.5, '#db6a00') + shine(32, 36, 19.6, 2.6) + o(circle(32, 36, 15.5), '#fffaf0', 2.5)
    + f('M32 36V22.500A13.5 13.5 0 0 1 45.5 36z', '#ff5a5f') + l('M32 24V22.500M45.5 36H44M32 49.500V48M18.5 36H20', INK, 2.2) + l('M32 36L32 26.5', INK, 3.2)
    + f(circle(32, 36, 3), INK),

  trophy: ol('M17 13H8.500C8 23 11.5 29 20 30.500M47 13H55.500C56 23 52.5 29 44 30.5', '#ffc02e', 3.6)
    + o('M27.5 38H36.500L38 50H26z', '#f09a0a') + o(box(17.5, 48.5, 29, 10, 3), '#7a3fd0') + f(box(19, 54, 26, 3, 1.5), '#5a28a6') + f(box(27, 51, 10, 3, 1.5), '#ffd55c')
    + o('M15 6H49V21C49 33 42 41 32 41C22 41 15 33 15 21z', '#ffc42e') + f('M40.5 7.500H47.500V21C47.5 32 41 39.5 32 39.500C30.5 39.5 29 39.3 27.6 38.900C37 35 40.5 27 40.5 7.500z', '#ee9410')
    + l('M20 11V21C20 25.5 21.2 29 23.5 32', '#fff3b8', 3.6) + f('M32 12.500L34.7 18.200L41 19L36.4 23.300L37.6 29.500L32 26.400L26.4 29.500L27.6 23.300L23 19L29.3 18.200z', '#fff8dc'),

  shoe: o('M7 20C11 23.5 17 23 21 17.500L27 14.500C31.5 26 39 31 50 33.500C57 35 60 39.5 60 46H5C4 37 4.5 28 7 20z', '#19c9b8')
    + f('M6.3 37C20 41.5 42 42 59 39.500C59.7 41.5 60 43.5 60 44.500H6.200C6 42 6 39.5 6.3 37z', '#0c9187') + f('M46 32.300C55 34 58.5 38 58.6 44.500H45C42.5 40 43 35.5 46 32.300z', '#a9fff0')
    + l('M29.5 21.500L23.5 26M33.5 26.500L27.5 31M38.5 30.300L33.5 35', '#fff', 3) + l('M10.5 24.500C10 28 10 31 10.3 34', '#a9fff0', 3)
    + o('M4 44.500H60.500C61 50.5 58 54 52.5 54H11.500C6.5 54 4 50.5 4 44.500z', '#fffaf0') + f('M6 50C7 51.7 9 52.5 11.5 52.500H52.500C55.5 52.5 57.7 51.5 58.6 49.500z', '#ff7a3d'),

  bottle: turn(14, o(box(28, 2.5, 8, 9, 2.5), '#fffaf0') + o(box(21.5, 9.5, 21, 10, 3.5), '#ff5a5f') + f(box(23, 14.5, 18, 3.5, 1.5), '#cf2f45')
    + o('M20 19.500H44C46 23 47 26 47 30V54C47 58 44.5 60.5 41 60.500H23C19.5 60.5 17 58 17 54V30C17 26 18 23 20 19.500z', '#d6f3ff')
    + f('M18.5 31C23 28.5 27.5 33.5 32 31C36.5 28.5 41 33.5 45.5 31V54C45.5 57 43.7 59 41 59H23C20.3 59 18.5 57 18.5 54z', '#2f9bff')
    + f('M39 31.500C41 32 43.3 32 45.5 31V54C45.5 57 43.7 59 41 59H35C38 57 39 54 39 50z', '#1767cf') + l('M22.5 25V50', '#fff', 3.4, 0.9)
    + l('M37 42H42M37 47.500H42M37 53H42', '#fff', 2.2, 0.8)),

  plate: o(circle(32, 32, 27.5), '#2fce6d') + moon(32, 32, 26, '#149a4d') + shine(32, 32, 22.8, 3.6) + l(circle(32, 32, 17.5), '#0f7a3c', 2.6)
    + f(circle(32, 16.7, 2.2), '#fff') + f(circle(32, 47.3, 2.2), '#fff') + f(circle(16.7, 32, 2.2), '#fff') + f(circle(47.3, 32, 2.2), '#fff')
    + o(circle(32, 32, 10.5), '#d5deea', 2.5) + moon(32, 32, 9.2, '#93a3b9') + f(circle(32, 32, 4.6), INK),

  heart: o(HEART, '#ff3f5e') + f('M51.5 11C60 20 57 36 32 54C28 51 24.5 48.2 21.5 45.500C42 44 54 28 51.5 11z', '#cc1746') + shine(21.5, 22.5, 9, 4.4, 0.95)
    + l('M10 31H22L26.5 23L33 40L38 28L40.5 31H52', '#fff', 3.2),

  ball: o(circle(32, 32, 27), '#ff8a2b') + moon(32, 32, 25.5, '#d95a0c') + l('M32 5.500V58.500M5.5 32H58.500M13 13.500C23 23 23 41 13 50.500M51 13.500C41 23 41 41 51 50.5', INK, 2.8) + shine(32, 32, 20.5, 3.8, 0.9),

  bike: l(circle(14.5, 43, 11), INK, 5.6) + l(circle(49.5, 43, 11), INK, 5.6) + f(circle(14.5, 43, 8.5), '#e9f2fb') + f(circle(49.5, 43, 8.5), '#e9f2fb')
    + l('M14.5 34.500V51.500M6 43H23M49.5 34.500V51.500M41 43H58', '#9fb0c6', 1.8)
    + ol('M14.5 43H30L45 25.500H23.500zM30 43L21.5 18.500M49.5 43L42.5 17', '#ff3f5e', 3.4) + l('M25.5 25H43', '#ffb3bf', 1.5)
    + ol('M42.5 17L50 14.5', '#c9d3e0', 2.6) + ol('M16.5 17.500H26.5', '#4b3a63', 3) + o(circle(30, 43, 4), '#ffc42e', 2.5),

  rope: ol('M17 27C19 45 47 42 47 52C47 61 17 61 17 52C17 42 45 45 47 27', '#ffb21a', 3.8) + l('M18.5 33C21 41 31 42 38 44.5M20 55C24 58 32 58.6 38 57.6', '#ffe59a', 1.7)
    + [-14, 14].map((deg) => `<g transform="translate(${deg < 0 ? 15 : 49} 17) rotate(${deg})">${o(box(-6, -14, 12, 27, 5), '#ff4f9a')}${f(box(1.2, -12, 3.4, 23, 1.7), '#c91f6c')}${l('M-2.6 -9V1', '#ffc0dc', 2.4)}${o(box(-6, 3, 12, 5, 1), '#fffaf0', 2.2)}</g>`).join(''),

  racket: turn(-38, ol('M24.5 35L32 45L39.5 35', '#a56bff', 3.2) + l('M32 19m-13 0a13 16 0 1 0 26 0a13 16 0 1 0 -26 0z', INK, 10) + f('M19 19a13 16 0 1 0 26 0a13 16 0 1 0 -26 0z', '#f5fbff')
    + l('M26 5V33M32 3V35M38 5V33M20 12H44M19 19H45M20 26H44', '#a9bdd6', 1.7) + l('M19 19a13 16 0 1 0 26 0a13 16 0 1 0 -26 0z', '#a56bff', 4.2)
    + l('M19.3 16C20.5 9 25 4 30 3.2', '#e3cfff', 1.9) + o(box(27.5, 43, 9, 20, 3), '#ff8a2b') + l('M28 49.500L36 46.500M28 55L36 52M28 60.500L36 57.5', '#b34a00', 2))
    + o(circle(17, 50, 8.5), '#d8f03c', 2.8) + l('M10.5 46.500C15 47.5 17.5 51.5 16.5 57', '#fff', 2.2),

  medal: o('M12 3H26L36 25L27 31z', '#3d8bff') + f('M20 3H26L36 25L31.5 28z', '#2563d6') + o('M52 3H38L28 25L37 31z', '#ff4a4f') + f('M45 3H38L28 25L32 27.600z', '#ffc9c9')
    + o(circle(32, 42.5, 18), '#ffc42e') + moon(32, 42.5, 16.5, '#ec920e') + l(circle(32, 42.5, 11.8), '#b96400', 1.8) + shine(32, 42.5, 14.2, 2.8)
    + f('M32 33.800L34.7 39.300L40.7 40.200L36.4 44.400L37.4 50.400L32 47.600L26.6 50.400L27.6 44.400L23.3 40.200L29.3 39.300z', '#fff8dc'),

  whistle: l('M44 14L47 6M52.5 17L59 12M35.5 13.500L33.5 6', '#ffb21a', 4) + o('M22 22H59V35H40.500C42.5 48 34 57 23 57C12.5 57 4.5 49.5 4.5 39.500C4.5 29.5 12 22 22 22z', '#19c3e6')
    + f('M57.5 30V33.500H38.700C41.5 46.5 33.5 55.5 23 55.500C16.5 55.5 11 52.5 8.3 48C24 52 34 44 34.5 30z', '#0b86b5') + l('M10 36C11.5 30.5 16 27 22 26.500H40', '#d2f8ff', 3.2)
    + o(circle(22.5, 40, 8), '#0b4a68', 2.5) + f(circle(24, 42, 4.2), '#ffc42e') + o(box(44, 20.5, 5.5, 16, 1.5), '#fffaf0', 2.2),

  glove: o('M20 46C12 39 8 31 9.5 21C11 10 20 4.5 32 4.500C46 4.5 54.5 12 54.5 24C54.5 33 50.5 40 45.5 46z', '#ff3f47')
    + f('M46 8.500C56 16 55 33 44.8 44.500H20.600C18 42 16 39.5 14.3 37C34 38 47 27 46 8.500z', '#c5162f') + shine(29, 21.5, 14.5, 4.4)
    + o('M13.5 27C8 25.5 4 29 5 34.500C6.5 41.5 13 46 21 45.500C27 45 30 40.5 28.5 35.500C27 31 21.5 31.5 18 30.500z', '#ff6a6a') + l('M9.5 33C10 36 12 38.5 15 40', '#ffd0d0', 2.8)
    + o(box(16, 45, 33, 14.5, 4), '#fffaf0') + f(box(17.5, 53.5, 30, 4.5, 2.2), '#e2d4bd') + f(box(27, 48.5, 11, 4, 2), '#ff3f47'),

  target: o(circle(29, 35, 25.5), '#ff4a4f') + f(circle(29, 35, 19), '#fffaf0') + f(circle(29, 35, 13), '#ff4a4f') + f(circle(29, 35, 6.8), '#fffaf0') + moon(29, 35, 24, '#7a0024', 0.24)
    + shine(29, 35, 21.7, 2.8) + ol('M29 35L49 15', '#c9d3e0', 2.6) + o('M46.5 17.500L47 9L54.5 2.500L55.5 8.500L61.5 9.500L55 17z', '#3d8bff', 2.8) + l('M49.5 11.500L53.5 8', '#a5caff', 2.2),

  star: o(STAR, '#ffc42e', 3.4) + f('M32 5.500L39.7 22.200L58 24.500L32 33zM58 24.500L44.5 37L48 55.200L32 33zM48 55.200L32 46.200V33z', '#f59f0a')
    + f('M32 5.500L24.3 22.200L32 33zM6 24.500L19.5 37L32 33zM16 55.200L32 46.200V33z', '#ffe27a') + l('M27 23.500L30.5 15.5', '#fff', 3.2),

  mountain: f(circle(49, 15, 8.5), '#ffc42e') + l(circle(49, 15, 8.5), INK, 3) + o('M27 56L45 25L62 56z', '#6f86d6') + f('M45 25L62 56H48z', '#4b5fb0')
    + o('M2 56L25 10L49 56z', '#4b8dff') + f('M25 10L49 56H30L27 38z', '#2c5fc9') + o('M25 10L15.5 29L20.5 26L25.5 32L30 26.500L34.8 29z', '#fff', 2.4) + f('M25 10L34 27.500L30 25L26.5 29z', '#cfdcf5')
    + o('M2 53H62V58.500H2z', '#2fce6d', 3),

  waves: o('M3 57V44C4 24 17 7 37 7C50.5 7 60 15 61 26.500C54.5 20 45 20.5 41.5 26.500C37.5 34 44.5 42.5 61 43V57z', '#2f9bff')
    + f('M4.5 55.500V50C16 53 26 46.5 36 47C46 47.5 52 52 59.5 50V55.500z', '#1767cf') + l('M12 45C13 30 23 17.5 36.5 15M22 45C22.5 35 27 27 33.5 23.5', '#a9dcff', 3.4)
    + o('M37 7C50.5 7 60 15 61 26.500C57.5 23 54 21.5 50.5 21.300C49.5 25 45.5 24.5 45 20.500C40.5 22 37 19.5 38 15.500C33 16.5 30.5 12 33 7.400C34.3 7.1 35.6 7 37 7z', '#fff', 2.6),

  coffee: l('M22 17C18.5 13 25.5 10 22 5M34 17C30.5 13 37.5 10 34 5', '#fff', 4.2) + l('M22 17C18.5 13 25.5 10 22 5M34 17C30.5 13 37.5 10 34 5', '#b9a3c9', 2.2)
    + ol('M46 30H52C58.5 30 58.5 45 46 45', '#ffe9c7', 3.8) + o('M8 23H48V44C48 53 42 58.5 34 58.500H22C14 58.5 8 53 8 44z', '#fffaf0')
    + f('M41 24.500H46.500V44C46.5 52 41 57 34 57H22C19.5 57 17.2 56.5 15.2 55.500C32 56 41 48 41 24.500z', '#e6d3b4') + o('M8 23H48V27C48 30.5 8 30.5 8 27z', '#8a4b22', 2.8)
    + f('M28 51.500C21.5 47 19 43.5 19 40C19 35.5 25 34 28 38C31 34 37 35.5 37 40C37 43.5 34.5 47 28 51.500z', '#ff4a4f'),
} as const;

export type ArtName = keyof typeof ART;

// The cloth each picture is shown on: a colour its own ones stand out from.
export const ART_CLOTH: Record<ArtName, string> = {
  dumbbell: '#ff9d2e', kettlebell: '#22b8cf', timer: '#6d5bf0', trophy: '#e23d8f', shoe: '#ff6a4d',
  bottle: '#ffb21a', plate: '#a24be8', heart: '#35a7ff', ball: '#2f7be0', bike: '#1fb573',
  rope: '#4a63e8', racket: '#1f9d6b', medal: '#12a594', whistle: '#f0538b', glove: '#f2a516',
  target: '#1aa6c4', star: '#7a4ae0', mountain: '#f58a3c', waves: '#ff7d6b', coffee: '#c0563a',
};

const svg = (body: string): string => `<svg class="art" viewBox="0 0 64 64" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
export const art = (name: ArtName): string => svg(ART[name]);
// The crest on the backs of the cards.
export const goldDumbbell = (): string => svg(dumbbell(GOLD));
