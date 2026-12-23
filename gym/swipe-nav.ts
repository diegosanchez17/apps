// On iPhone and iPad a swipe from either edge moves through the browser's history and slides a picture of the
// other page in, even in the installed app. No CSS or event turns it off there; what decides whether it does
// anything is having somewhere to go. So on those devices the games and the editors leave no history entry (which
// the swipe from the right would bring back as a ghost once they are closed), and everything closes with its own
// cross. Elsewhere the entries stay: they are what makes Android's «back» close the layer and not the app.

type Device = Pick<Navigator, 'userAgent' | 'platform' | 'maxTouchPoints'>;

// An iPad says it is a Mac; only its touch screen gives it away.
export const swipesThroughHistory = (device: Device): boolean =>
  /iP(hone|ad|od)/.test(device.userAgent) || (device.platform === 'MacIntel' && device.maxTouchPoints > 1);

// The entry of a layer that just opened, named `key` in history.state.
export function pushLayerEntry(key: string): void {
  if (!swipesThroughHistory(navigator)) history.pushState({ [key]: true }, '');
}

// How far from the left edge the system takes a touch as «back».
const EDGE_PX = 24;
const TAP_SLOP_PX = 10;

// In a Safari tab there can still be a page behind the app (the list of apps, a search): refusing the touches that
// start on the left edge is the only way to stop the swipe back to it. Refusing one also cancels its tap, so a
// finger lifted where it landed is turned into the click it would have been. The installed app has nothing behind.
export function blockEdgeSwipe(): void {
  if (!swipesThroughHistory(navigator)) return;
  let start: { x: number; y: number; target: EventTarget } | undefined;
  document.addEventListener('touchstart', (event) => {
    start = undefined;
    const touch = event.touches[0];
    if (history.length < 2 || event.touches.length > 1 || touch.clientX > EDGE_PX || !event.cancelable) return;
    event.preventDefault();
    start = { x: touch.clientX, y: touch.clientY, target: touch.target };
  }, { passive: false });
  document.addEventListener('touchend', (event) => {
    if (!start) return;
    const { x, y, target } = start;
    start = undefined;
    const touch = event.changedTouches[0];
    if (Math.hypot(touch.clientX - x, touch.clientY - y) > TAP_SLOP_PX || !(target instanceof Element)) return;
    const field = target.closest<HTMLElement>('input, textarea, select');
    if (field) field.focus();
    target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
  });
  document.addEventListener('touchcancel', () => { start = undefined; });
}
