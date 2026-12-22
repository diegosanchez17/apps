// Small motion helpers shared by every app: short, ease-out, interruptible, and off for reduced motion.

export const EASE_OUT = 'cubic-bezier(0.23, 1, 0.32, 1)';
// The curve iOS uses for sheets and navigation pushes: quick start, long soft settle.
export const EASE_IOS = 'cubic-bezier(0.32, 0.72, 0, 1)';
// A spring with a slight overshoot, for things that "land": switches, ticks, badges.
export const SPRING = 'linear(0, 0.009, 0.035 2.1%, 0.141 4.4%, 0.723 12.9%, 0.938 16.7%, 1.017 19.4%, 1.067, 1.099 24.3%, 1.108 26%, 1.103, 1.085 30.6%, 1.002 38.4%, 0.982 41.8%, 0.974 45.4%, 0.982 53.2%, 1.001 64.1%, 1.003 70.2%, 1)';

export function prefersReducedMotion(): boolean {
  // The system setting, or an app's own switch written on <html data-motion="reduce">.
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.motion === 'reduce';
}

// One-off animation through the Web Animations API; nothing is left behind once it ends.
export function animate(element: Element | null | undefined, keyframes: Keyframe[], options: KeyframeAnimationOptions = {}): void {
  if (!element || prefersReducedMotion()) return;
  element.animate(keyframes, { duration: 240, easing: EASE_OUT, ...options });
}

// Tactile "pop" for something that just became active (a ticked set, a completed card).
export function pop(element: Element | null | undefined): void {
  animate(element, [{ transform: 'scale(0.86)' }, { transform: 'scale(1)' }], { duration: 420, easing: SPRING });
}

// Screen changes, iOS style. «push» drills into a detail and «pop» comes back; «next»/«prev» move sideways
// between siblings (days); «fade» swaps a whole section. The CSS in base.css draws each kind.
export type NavKind = 'push' | 'pop' | 'next' | 'prev' | 'fade' | 'zoom' | 'dive' | 'surface';

// Runs `update` (a synchronous re-render) inside a view transition when the browser has them. `update` is told
// whether the transition animates, so it can fall back to its own entry animation when it does not.
export function navigate(kind: NavKind, update: (animated: boolean) => void): void {
  const start = (document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } }).startViewTransition;
  if (!start || prefersReducedMotion()) {
    update(false);
    return;
  }
  const root = document.documentElement;
  root.dataset.nav = kind;
  const transition = start.call(document, () => update(true));
  transition.finished.finally(() => {
    if (root.dataset.nav === kind) delete root.dataset.nav;
  });
}

// Drag-to-dismiss for a panel that slides along one axis (the side menu to the left, a sheet down).
// The panel follows the finger 1:1; on release it closes past a third of its size or on a quick flick,
// and otherwise springs back. `handle` is where a drag may start.
export function dragToDismiss(options: {
  panel: HTMLElement;
  handle: HTMLElement;
  backdrop?: HTMLElement;
  axis: 'x' | 'y';
  direction: -1 | 1;
  isOpen(): boolean;
  onDismiss(): void;
  // Lets a drag start only when it should, e.g. not while the sheet's content is scrolled.
  canStart?(event: PointerEvent): boolean;
}): void {
  const { panel, handle, backdrop, axis, direction } = options;
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let pointer: number | undefined;
  let dragging = false;
  let offset = 0;

  const reset = (): void => {
    panel.style.transform = '';
    panel.style.transition = '';
    if (backdrop) { backdrop.style.opacity = ''; backdrop.style.transition = ''; }
  };

  handle.addEventListener('pointerdown', (event) => {
    if (!options.isOpen() || event.button !== 0 || (options.canStart && !options.canStart(event))) return;
    pointer = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    startTime = event.timeStamp;
    dragging = false;
    offset = 0;
  });

  handle.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer) return;
    const along = (axis === 'x' ? event.clientX - startX : event.clientY - startY) * direction;
    const across = axis === 'x' ? event.clientY - startY : event.clientX - startX;
    if (!dragging) {
      // Decide once: a move mostly along the axis, towards closing, starts the drag; anything else is a scroll or tap.
      if (Math.abs(along) < 8 && Math.abs(across) < 8) return;
      if (along <= 0 || Math.abs(across) > Math.abs(along)) { pointer = undefined; return; }
      dragging = true;
      handle.setPointerCapture(event.pointerId);
      panel.style.transition = 'none';
      if (backdrop) backdrop.style.transition = 'none';
    }
    // Pulling the wrong way meets growing resistance instead of a hard stop.
    offset = along > 0 ? along : -Math.sqrt(-along) * 2;
    const size = axis === 'x' ? panel.offsetWidth : panel.offsetHeight;
    panel.style.transform = axis === 'x' ? `translateX(${offset * direction}px)` : `translateY(${offset * direction}px)`;
    if (backdrop) backdrop.style.opacity = String(Math.max(0, 1 - offset / size));
  });

  const release = (event: PointerEvent): void => {
    if (event.pointerId !== pointer) return;
    pointer = undefined;
    if (!dragging) return;
    dragging = false;
    const size = axis === 'x' ? panel.offsetWidth : panel.offsetHeight;
    const velocity = offset / Math.max(1, event.timeStamp - startTime);
    // Let the CSS transition (with its iOS curve) carry the panel from where the finger left it.
    panel.style.transition = '';
    if (backdrop) backdrop.style.transition = '';
    if (offset > size / 3 || velocity > 0.5) {
      // The closed state and the cleared offset land in one style change, so the transition starts
      // from where the finger left the panel rather than from the open position.
      options.onDismiss();
      reset();
    } else {
      reset();
    }
  };
  handle.addEventListener('pointerup', release);
  handle.addEventListener('pointercancel', release);
  // A click that ends a drag must not reach the item under the finger.
  handle.addEventListener('click', (event) => { if (offset > 8) { event.stopPropagation(); event.preventDefault(); offset = 0; } }, true);
}
