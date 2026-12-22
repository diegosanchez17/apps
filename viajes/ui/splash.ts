// The end of the opening screen (its scene is in index.html): the globe flies to the place of the one on the home
// screen, turns to face the same way and hands over to it. On any other screen it just fades.
import { prefersReducedMotion } from '../../shared/motion';
import { globeCentre } from './worldmap';

declare global {
  interface Window {
    splashGlobe?: { start: number; turnTo: (to: () => { lng: number; lat: number }, ms: number) => void };
  }
}

/** One lap of the plane, at least. */
const LAP = 2200;
/** How much longer to wait for the home globe to be drawn. */
const PATIENCE = 1600;
const LANDING = 720;
const EASE_IOS = 'cubic-bezier(0.32, 0.72, 0, 1)';
const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';

export function hideSplash(): void {
  const splash = document.getElementById('splash');
  if (!splash) return;
  const root = document.documentElement;
  const still = prefersReducedMotion();
  const start = window.splashGlobe?.start ?? 0;
  let leaving = false;

  const remove = (): void => {
    root.classList.remove('splash-landing');
    splash.remove();
  };
  const fade = (duration: number): void => {
    leaving = true;
    splash.style.pointerEvents = 'none';
    root.classList.remove('splash-landing');
    splash.animate([{ opacity: 1 }, { opacity: 0 }], { duration, easing: 'ease-out', fill: 'forwards' });
    window.setTimeout(remove, duration);
  };

  const land = (shade: HTMLElement): void => {
    leaving = true;
    const world = splash.querySelector<HTMLElement>('.splash-world')!;
    const from = world.getBoundingClientRect();
    const to = shade.getBoundingClientRect();
    const dx = to.left + to.width / 2 - (from.left + from.width / 2);
    const dy = to.top + to.height / 2 - (from.top + from.height / 2);
    // The real globe stays hidden until this one is on top of it, or there would be two.
    root.classList.add('splash-landing');
    window.splashGlobe?.turnTo(() => globeCentre() ?? { lng: 10, lat: 22 }, LANDING);
    splash.querySelectorAll('.splash-flight').forEach((flight) => {
      flight.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, easing: 'ease-out', fill: 'forwards' });
    });
    splash.querySelector('.splash-bg')!.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, delay: 80, easing: 'ease-out', fill: 'forwards' });
    world.animate(
      [{ transform: 'none' }, { transform: `translate(${dx}px, ${dy}px) scale(${to.width / from.width})` }],
      { duration: LANDING, easing: EASE_IOS, fill: 'forwards' },
    );
    window.setTimeout(() => { if (splash.isConnected) fade(240); }, LANDING);
  };

  splash.addEventListener('pointerdown', () => { if (!leaving) fade(200); });

  const check = (): void => {
    if (leaving) return;
    const now = performance.now() - start;
    if (now < (still ? 900 : LAP)) {
      window.setTimeout(check, 50);
      return;
    }
    const map = document.querySelector('.world-map');
    if (!map || still) {
      leave();
      return;
    }
    const shade = map.querySelector<HTMLElement>('.globe-shade:not(.off)');
    if (map.classList.contains('globe-ready') && shade && shade.offsetWidth) land(shade);
    else if (now < LAP + PATIENCE && !map.classList.contains('leaflet-container')) window.setTimeout(check, 50);
    else leave();
  };
  const leave = (): void => {
    if (!still) {
      splash.querySelector('.splash-world')!.animate([{ transform: 'none' }, { transform: 'scale(1.08)' }], { duration: 360, easing: EASE_OUT, fill: 'forwards' });
    }
    fade(360);
  };
  check();
}
