// The end of a rest, seen from the corner of the eye: the screen lights up twice in the colour of the day. On an iPhone it
// is the only sign, as pages cannot vibrate there. Over everything, games included, and never in the way of a tap.

import { prefersReducedMotion } from '../shared/motion';

const TWICE: Keyframe[] = [{ opacity: 0 }, { opacity: 1, offset: 0.12 }, { opacity: 0.12, offset: 0.46 }, { opacity: 1, offset: 0.58 }, { opacity: 0 }];
// A single light that comes and goes slowly.
const CALM: Keyframe[] = [{ opacity: 0 }, { opacity: 0.8, offset: 0.35 }, { opacity: 0 }];

export function flashScreen(): void {
  const light = document.createElement('div');
  light.className = 'rest-flash';
  light.setAttribute('aria-hidden', 'true');
  document.body.append(light);
  const calm = prefersReducedMotion();
  light.animate(calm ? CALM : TWICE, { duration: calm ? 1600 : 1300, easing: 'ease-out' }).finished.finally(() => light.remove()).catch(() => undefined);
}
