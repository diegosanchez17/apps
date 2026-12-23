// The way in, when the app opens on Inicio: the books of the logo drop onto their shelf and the sheet goes up.
import { prefersReducedMotion } from '../../shared/motion';

// The same drawing as public/biblioteca/icon.svg, with each book apart.
const LOGO = `<svg viewBox="78 88 354 304">
  <g><rect x="115" y="158" width="78" height="196" rx="14" fill="#fef8f0"/></g>
  <g><rect x="193" y="108" width="78" height="246" rx="14" fill="#e2948c"/></g>
  <g><rect class="leaning" x="315.4" y="161" width="74" height="196" rx="14" fill="#e5b993"/></g>
  <rect x="78" y="354" width="354" height="38" rx="9" fill="#6c4332"/></svg>`;

// Covers the screen while the data opens. What it returns starts the move; a tap hurries it and a key takes it away.
export function closeEntrance(): () => void {
  if (prefersReducedMotion()) return () => {};
  const entrance = document.createElement('div');
  entrance.className = 'entrance';
  entrance.setAttribute('aria-hidden', 'true');
  entrance.innerHTML = LOGO;
  document.body.append(entrance);
  let hurried = false;
  const moves = (): Animation[] => entrance.getAnimations({ subtree: true });
  const hurry = (): void => { hurried = true; for (const move of moves()) move.updatePlaybackRate(4); };
  const remove = (): void => { entrance.remove(); removeEventListener('keydown', remove, true); };
  entrance.addEventListener('pointerdown', hurry);
  addEventListener('keydown', remove, true);
  return () => {
    entrance.classList.add('is-open');
    if (hurried) hurry();
    void Promise.allSettled(moves().map((move) => move.finished)).then(remove);
  };
}
