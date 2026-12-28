// The house in «Minimi» is drawn 375 pixels wide and grows or shrinks as one to the width there is (ui.css, --zoom). It is
// measured here: dividing two lengths in the styles, with tan(atan2()), gives 0 in Safari.

const DRAWN = 375;

// Before it is seen, and again whenever the width changes. Returns how to stop it.
export function fitHome(app: HTMLElement): () => void {
  const room = app.querySelector<HTMLElement>('.pf-room');
  const stage = room?.querySelector<HTMLElement>('.pf-stage');
  if (!room || !stage) return () => {};
  const fit = (width: number): void => { if (width > 0) stage.style.setProperty('--zoom', (width / DRAWN).toFixed(4)); };
  fit(room.offsetWidth);
  const size = new ResizeObserver(([entry]) => fit(entry.contentRect.width));
  size.observe(room);
  return () => size.disconnect();
}
