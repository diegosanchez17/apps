// The sheet at the end of a workout: the muscles it worked and the Minimi celebrating it, on the day's colour, and under
// them what it added up to (summary-view.ts).

import './finish.css';
import { celebrate, type CelebrationStyle } from './celebrate';
import type { Character } from './character';
import { rigSvg } from './character-art';
import { mix, paintFor } from '../shared/color';
import { prefersReducedMotion } from '../shared/motion';
import { poseRig } from './rig';
import { closeSheet, openSheet } from './sheet';
import type { WorkoutSummary } from './summary';
import { finishSheetHtml, type Won } from './summary-view';

// The jumps of the Minimi (finish.css) last this long; after them it raises its beer to whoever is looking.
const JUMPS_MS = 2300;
// The show starts once the sheet is nearly up.
const SHOW_MS = 260;

// Drawn as what it holds (character-items.ts): lit from the left and with no outlines, but for a hand that is mirrored:
// left is right here. The hand goes over its lower half.
const DROPS = [[-6, -17], [0, -19], [6, -17]];
const BEER = `<path d="M-9.4-8.6H-13.4Q-16.6-8.6-16.6-5.4V.6Q-16.6 3.8-13.4 3.8H-9.4" fill="none" stroke="#dfe9f2" stroke-width="3" />
  <path d="M-10.4-13H10.4L9.2 7.6Q9 10 6.6 10H-6.6Q-9 10-9.2 7.6Z" fill="#e8f0f7" />
  <path d="M-8.4-11H8.4L7.4 6.2Q7.3 7.6 5.9 7.6H-5.9Q-7.3 7.6-7.4 6.2Z" fill="#f7b32b" />
  <path d="M-2.6-11H-8.4L-7.4 6.2Q-7.3 7.6-5.9 7.6H-2.6Z" fill="#e0901a" /><path d="M5.2-3.4V4" stroke="#ffe08a" stroke-width="2" stroke-linecap="round" />
  <g fill="#ffe9a8"><circle cx=".8" cy="6" r=".9" /><circle cx="-3.4" cy="-4.4" r=".9" /><circle cx="1.4" cy="-6.4" r=".8" /></g>
  <path d="M-11.6-10.4Q-14-15.6-8.8-16.6Q-7.4-20.6-2.8-19.2Q.8-22 4.4-19.2Q9.4-20 9.8-15.8Q13.6-14 11.4-10.2Q8.6-8 6-9.8Q5.6-5.6 3.4-5.8Q1.4-6 1.4-9.6Q-4-7.6-6.6-9.6Q-9.6-8-11.6-10.4Z" fill="#fffaf0" />
  <path d="M-8.8-16.6Q-14-15.6-11.6-10.4Q-9.6-8-6.6-9.6Q-9-12-8.8-16.6Z" fill="#eadfca" />
  ${DROPS.map(([cx, cy]) => `<circle class="fin-drop" cx="${cx}" cy="${cy}" r="1.7" fill="#fffaf0" />`).join('')}`;

export interface FinishOptions {
  title: string;
  character: Character;
  // The celebration, behind all that is said: the colours of the routine and the style bought in «Tienda».
  show: { colors: string[]; style: CelebrationStyle };
  // Hands over the picture of the workout, and gives what the button says from then on, if anything.
  share(): Promise<string | undefined>;
  // What can come next, when there is something to stretch.
  stretch?: { label: string; run(): void };
  returnFocus?(): HTMLElement | null | undefined;
}

// On the coloured part of the sheet, title included, and behind its text. The title lets it through until the sheet is
// scrolled: from then on it has to cover what goes under it.
function celebrateIn(body: HTMLElement, day: string, { colors, style }: FinishOptions['show']): void {
  if (prefersReducedMotion()) return;
  // The day's own would not show on itself. White joins in only under dark text, which would be lost in it if it were white.
  const light = paintFor(day).on === '#ffffff' ? [mix(day, '#000000', 0.45)] : ['#ffffff', '#ffffff'];
  const sparks = [...light, ...colors.filter((color) => color !== day)];
  const sheet = body.querySelector<HTMLElement>('.fin')!;
  const stage = body.querySelector<HTMLElement>('.fin-stage')!;
  const panel = body.parentElement!;
  const cover = (): void => {
    if (panel.scrollTop <= 0) return;
    sheet.classList.remove('is-lit');
    panel.removeEventListener('scroll', cover);
  };
  stage.style.setProperty('--head', `${stage.offsetTop - sheet.offsetTop}px`);
  sheet.classList.add('is-lit');
  panel.addEventListener('scroll', cover, { passive: true });
  window.setTimeout(() => { if (stage.isConnected) celebrate(sparks, { style, host: stage }); }, SHOW_MS);
}

export function openFinish(summary: WorkoutSummary, won: Won, { title, character, show, share, stretch, returnFocus }: FinishOptions): void {
  const minimi = rigSvg({ ...character, mood: 'carcajada' }, '', 0, BEER);
  openSheet(finishSheetHtml(summary, won, { title, minimi, stretch: stretch?.label }), {
    setup(body) {
      celebrateIn(body, summary.color, show);
      const rig = body.querySelector<SVGSVGElement>('.rig')!;
      const jumps = !prefersReducedMotion();
      rig.dataset.act = jumps ? 'cheer' : 'toast';
      if (jumps) window.setTimeout(() => { if (rig.isConnected) poseRig(rig, 'toast'); }, JUMPS_MS);
      const button = body.querySelector<HTMLButtonElement>('[data-share]')!;
      button.addEventListener('click', async () => {
        button.disabled = true;
        const said = await share();
        button.disabled = false;
        if (said) button.querySelector('span')!.textContent = said;
      });
      body.querySelector('[data-stretch]')?.addEventListener('click', () => { closeSheet(); stretch!.run(); });
    },
    returnFocus,
  });
}
