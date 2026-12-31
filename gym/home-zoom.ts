// The house in «Minimi» is drawn 375 pixels wide and grows or shrinks as one to the width there is (ui.css, --zoom), but
// where the screen is short for its width, only until what hangs highest is right under the level: there it shows more of
// the room at the sides. It is measured here: dividing two lengths in the styles, with tan(atan2()), gives 0 in Safari.

const DRAWN = 375;
// All there is to show of the drawing with the Minimi in the middle: the right side ends sooner.
const WIDEST = 480;
// The coins and the level, with the air under them; and from the floor of the drawing to the highest medals with their label.
const HEADER = 162;
const REACH = 366;

// The same floor as in ui.css, `.pf-stage`.
const floorOf = (height: number): number => 80 + Math.min(170, Math.max(36, (height - 530) * 0.4));
export const zoomFor = (width: number, height: number): number =>
  Math.max(width / WIDEST, Math.min(width / DRAWN, (height - floorOf(height) - HEADER) / REACH));

// Before it is seen, and again whenever the room changes. Returns how to stop it.
export function fitHome(app: HTMLElement): () => void {
  const room = app.querySelector<HTMLElement>('.pf-room');
  const stage = room?.querySelector<HTMLElement>('.pf-stage');
  if (!room || !stage) return () => {};
  const fit = (width: number, height: number): void => {
    if (!width) return;
    const zoom = zoomFor(width, height);
    stage.style.setProperty('--zoom', zoom.toFixed(4));
    stage.style.setProperty('--aside', `${((width - DRAWN * zoom) / 2).toFixed(2)}px`);
  };
  fit(room.offsetWidth, room.offsetHeight);
  const size = new ResizeObserver(([entry]) => fit(entry.contentRect.width, entry.contentRect.height));
  size.observe(room);
  return () => size.disconnect();
}
