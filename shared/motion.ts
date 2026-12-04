// Small motion helpers shared by every app: short, ease-out, interruptible, and off for reduced motion.

export const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';

export function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

// One-off animation through the Web Animations API; nothing is left behind once it ends.
export function animate(element: Element | null | undefined, keyframes: Keyframe[], options: KeyframeAnimationOptions = {}): void {
  if (!element || prefersReducedMotion()) return;
  element.animate(keyframes, { duration: 240, easing: EASE_OUT, ...options });
}

// Tactile "pop" for something that just became active (a ticked set, a completed card).
export function pop(element: Element | null | undefined): void {
  animate(element, [
    { transform: 'scale(0.86)' },
    { transform: 'scale(1.06)', offset: 0.6 },
    { transform: 'scale(1)' },
  ], { duration: 320 });
}
