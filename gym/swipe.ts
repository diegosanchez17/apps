// Swipe a row to the left to reveal the actions behind it (iOS Mail style). The card follows the finger
// 1:1, snaps open past half the action's width or on a quick flick, and springs shut otherwise.
// Only one row is open at a time; tapping anywhere else, or scrolling, closes it.
const OPEN_CLASS = 'is-open';

export function enableSwipeRows(root: HTMLElement, rowSelector: string, cardSelector: string): void {
  let row: HTMLElement | null = null;
  let card: HTMLElement | null = null;
  let pointer: number | undefined;
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let base = 0;
  let offset = 0;
  let dragging = false;
  let dragged = false;

  // How far the card slides: the actions behind it (one or several), plus a little air.
  const width = (target: HTMLElement): number =>
    (target.querySelector<HTMLElement>('.swipe-actions, .swipe-action')?.offsetWidth ?? 88) + 8;

  const setOpen = (target: HTMLElement, open: boolean): void => {
    const targetCard = target.querySelector<HTMLElement>(cardSelector);
    if (targetCard) { targetCard.style.transform = open ? `translateX(${-width(target)}px)` : ''; targetCard.style.transition = ''; }
    target.classList.toggle(OPEN_CLASS, open);
  };

  const closeAll = (except?: HTMLElement | null): void => {
    root.querySelectorAll<HTMLElement>(`${rowSelector}.${OPEN_CLASS}`).forEach((open) => { if (open !== except) setOpen(open, false); });
  };

  root.addEventListener('pointerdown', (event) => {
    dragged = false;
    const target = (event.target as HTMLElement).closest<HTMLElement>(rowSelector);
    if (!target?.closest('.swipe-action')) closeAll(target);
    if (!target || event.button !== 0 || (event.target as HTMLElement).closest('.swipe-action')) return;
    row = target;
    card = target.querySelector<HTMLElement>(cardSelector);
    pointer = event.pointerId;
    startX = event.clientX;
    startY = event.clientY;
    startTime = event.timeStamp;
    base = target.classList.contains(OPEN_CLASS) ? -width(target) : 0;
    offset = base;
    dragging = false;
  });

  root.addEventListener('pointermove', (event) => {
    if (event.pointerId !== pointer || !row || !card) return;
    const dx = event.clientX - startX;
    const dy = event.clientY - startY;
    if (!dragging) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      // Mostly vertical: it is a scroll, let the page have it.
      if (Math.abs(dy) > Math.abs(dx)) { pointer = undefined; return; }
      dragging = true;
      dragged = true;
      card.setPointerCapture(event.pointerId);
      card.style.transition = 'none';
    }
    const max = width(row);
    const raw = base + dx;
    // Past fully open or past closed, the card meets growing resistance instead of a hard stop.
    offset = raw < -max ? -max - Math.sqrt(-max - raw) * 2 : raw > 0 ? Math.sqrt(raw) * 2 : raw;
    card.style.transform = `translateX(${offset}px)`;
  });

  const release = (event: PointerEvent): void => {
    if (event.pointerId !== pointer) return;
    pointer = undefined;
    if (!dragging || !row) return;
    dragging = false;
    const max = width(row);
    const velocity = (offset - base) / Math.max(1, event.timeStamp - startTime);
    const open = velocity < -0.4 ? true : velocity > 0.4 ? false : offset < -max / 2;
    setOpen(row, open);
  };
  root.addEventListener('pointerup', release);
  root.addEventListener('pointercancel', release);

  // A tap that ends a drag must not reach what is under the finger.
  // Tapping an open row's card just closes it.
  root.addEventListener('click', (event) => {
    const target = event.target as HTMLElement;
    const openRow = target.closest<HTMLElement>(`${rowSelector}.${OPEN_CLASS}`);
    const onCard = openRow && !target.closest('.swipe-action');
    // An action that is used shuts its row behind it (the sheet or dialog it opens names the workout).
    if (openRow && !onCard && !dragged) { setOpen(openRow, false); return; }
    if (!dragged && !onCard) return;
    if (onCard && !dragged) setOpen(openRow, false);
    dragged = false;
    event.stopPropagation();
    event.preventDefault();
  }, true);

  // Keyboard users reach the action with Tab: the row slides open to show it, and shuts when focus leaves.
  root.addEventListener('focusin', (event) => {
    const action = (event.target as HTMLElement).closest('.swipe-action');
    const target = action?.closest<HTMLElement>(rowSelector);
    closeAll(target);
    // Only for the keyboard: focus coming back to the action after its sheet closes must not reopen the row.
    if (target && action?.matches(':focus-visible')) setOpen(target, true);
  });

  // Scroll does not bubble, and the screen scrolls inside its content (gym.css): listen in the capture phase.
  document.addEventListener('scroll', () => closeAll(), { passive: true, capture: true });
}
