// The logo of Gimchop: its name in Space Grotesk, with the «m» leaning forward and a plate for the «o». Wherever the logo is
// shown it comes from here, on a page (logo.css) or in a picture.

import '@fontsource/space-grotesk/latin-700.css';
import './logo.css';

// As big as the letters around it, or as `className` says. Read out as one word.
export const logoHtml = (className = ''): string =>
  `<span class="logo ${className}" role="img" aria-label="Gimchop"><span>g\u0131</span><span class="lg-m">m</span><span>ch</span><span class="lg-plate"></span><span>p</span></span>`;

// ---------- On a canvas ----------

// With the measures of logo.css, in em. In its own colours, on a white tag: its red would be lost on some days' colours.
const LOGO = { size: 48, ink: '#1c1a1b', red: '#cd3b3b', height: 80, padding: 30 };
// To wait for before drawing: a canvas does not do it by itself.
export const LOGO_FONT = `700 ${LOGO.size}px "Space Grotesk", system-ui, sans-serif`;

// From its left edge, around the height of its middle.
export function drawLogo(ctx: CanvasRenderingContext2D, left: number, middle: number): void {
  const { size, ink, red, height, padding } = LOGO;
  const em = (value: number): number => value * size;
  const tight = em(-0.03);
  ctx.font = LOGO_FONT;
  const widthOf = (text: string): number => ctx.measureText(text).width;
  const spanOf = (text: string): number => widthOf(text) + text.length * tight;
  // As tall as its small letters.
  const plate = ctx.measureText('x').actualBoundingBoxAscent;
  const width = spanOf('g\u0131') + em(-0.05) + spanOf('m') + em(0.11) + spanOf('ch') + em(0.06) + plate + widthOf('p');

  ctx.save();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.roundRect(left, middle - height / 2, width + padding * 2, height, height / 2);
  ctx.fill();

  const baseline = middle + plate / 2;
  let x = left + padding;
  // Letter by letter, as not every browser spaces them on a canvas.
  const write = (text: string, color: string): void => {
    ctx.fillStyle = color;
    [...text].forEach((letter, i) => ctx.fillText(letter, x + widthOf(text.slice(0, i + 1)) - widthOf(letter) + i * tight, baseline));
    x += spanOf(text);
  };
  write('g\u0131', ink);
  x += em(-0.05);
  const pivot = { x: x + spanOf('m') / 2, y: baseline + em(0.154) };
  ctx.save();
  ctx.translate(pivot.x, pivot.y);
  ctx.rotate(Math.PI / 12);
  ctx.translate(-pivot.x, -pivot.y);
  write('m', red);
  ctx.restore();
  x += em(0.11);
  write('ch', ink);
  x += em(0.03);
  ctx.strokeStyle = red;
  ctx.lineWidth = em(0.13);
  ctx.beginPath();
  ctx.arc(x + plate / 2, baseline - plate / 2, (plate - em(0.13)) / 2, 0, Math.PI * 2);
  ctx.stroke();
  x += plate + em(0.03);
  write('p', ink);
  ctx.restore();
}
