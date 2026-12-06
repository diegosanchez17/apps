// Pinch to zoom inside a scrolling box (the document viewer), instead of zooming the whole page.
// The content is made wider, not transformed, so the box's own scrolling pans around it.
// Two fingers zoom around the point between them; a double tap zooms in there or back out;
// on a computer, ctrl + wheel (a trackpad pinch) does the same.

const MAX = 5;
const DOUBLE_TAP = 2.5;

export interface ZoomOptions {
  /** Called when a zoom ends, with the new scale (1 = fitted). */
  onSettle?: (scale: number) => void;
}

/** Makes `content` zoomable inside `scroller`; returns a function that removes the listeners. */
export function pinchZoom(scroller: HTMLElement, content: HTMLElement, options: ZoomOptions = {}): () => void {
  let scale = 1;
  let base = 0; // Fitted width of the content, measured at scale 1.
  let start: { distance: number; scale: number } | null = null;
  let lastTap = 0;
  let tapPoint: { x: number; y: number } | null = null;
  let settleTimer = 0;

  const measure = (): void => {
    if (scale === 1) base = content.getBoundingClientRect().width;
  };

  /** Zooms to `next`, keeping the content point under (x, y) where it is on screen. */
  const zoomTo = (next: number, x: number, y: number): void => {
    next = Math.min(MAX, Math.max(1, next));
    if (next === scale) return;
    measure();
    if (!base) return;
    const before = content.getBoundingClientRect();
    const px = (x - before.left) / before.width;
    const py = (y - before.top) / before.height;
    scale = next;
    const zoomed = scale > 1.01;
    if (!zoomed) scale = 1;
    content.classList.toggle('zoomed', zoomed);
    content.parentElement?.classList.toggle('zoomed', zoomed);
    content.style.width = zoomed ? `${base * scale}px` : '';
    const after = content.getBoundingClientRect();
    scroller.scrollLeft += after.left + px * after.width - x;
    scroller.scrollTop += after.top + py * after.height - y;
  };

  const settle = (): void => {
    window.clearTimeout(settleTimer);
    settleTimer = window.setTimeout(() => options.onSettle?.(scale), 120);
  };

  const distance = (a: Touch, b: Touch): number => Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);

  const onTouchStart = (event: TouchEvent): void => {
    if (event.touches.length === 2) {
      measure();
      start = { distance: distance(event.touches[0], event.touches[1]), scale };
      tapPoint = null;
      return;
    }
    if (event.touches.length === 1) tapPoint = { x: event.touches[0].clientX, y: event.touches[0].clientY };
  };
  const onTouchMove = (event: TouchEvent): void => {
    if (tapPoint && event.touches.length === 1
      && Math.hypot(event.touches[0].clientX - tapPoint.x, event.touches[0].clientY - tapPoint.y) > 10) tapPoint = null;
    if (!start || event.touches.length !== 2) return;
    event.preventDefault(); // Not the page's own zoom.
    const [a, b] = [event.touches[0], event.touches[1]];
    zoomTo(start.scale * (distance(a, b) / start.distance), (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
  };
  const onTouchEnd = (event: TouchEvent): void => {
    if (start && event.touches.length < 2) {
      start = null;
      settle();
      return;
    }
    if (!tapPoint || event.touches.length) return;
    const now = event.timeStamp;
    if (now - lastTap < 300) {
      event.preventDefault();
      zoomTo(scale > 1 ? 1 : DOUBLE_TAP, tapPoint.x, tapPoint.y);
      settle();
      lastTap = 0;
    } else {
      lastTap = now;
    }
    tapPoint = null;
  };
  const onWheel = (event: WheelEvent): void => {
    if (!event.ctrlKey) return;
    event.preventDefault();
    zoomTo(scale * Math.exp(-event.deltaY / 100), event.clientX, event.clientY);
    settle();
  };
  // Old iOS Safari zooms the page on these whatever touch-action says.
  const onGesture = (event: Event): void => event.preventDefault();

  scroller.classList.add('zoom-box');
  scroller.addEventListener('touchstart', onTouchStart, { passive: true });
  scroller.addEventListener('touchmove', onTouchMove, { passive: false });
  scroller.addEventListener('touchend', onTouchEnd, { passive: false });
  scroller.addEventListener('wheel', onWheel, { passive: false });
  scroller.addEventListener('gesturestart', onGesture);
  scroller.addEventListener('gesturechange', onGesture);
  return () => {
    window.clearTimeout(settleTimer);
    scroller.removeEventListener('touchstart', onTouchStart);
    scroller.removeEventListener('touchmove', onTouchMove);
    scroller.removeEventListener('touchend', onTouchEnd);
    scroller.removeEventListener('wheel', onWheel);
    scroller.removeEventListener('gesturestart', onGesture);
    scroller.removeEventListener('gesturechange', onGesture);
  };
}
