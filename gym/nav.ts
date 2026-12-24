// The tab bar at the bottom: one tap to each section, always at hand except while typing.

import { icon, type IconName } from '../shared/icons';
import { rootOf, type View } from './screens';

export type NavId = 'workout' | 'stats' | 'profile' | 'friends';

export const NAV_ITEMS: readonly { id: NavId; label: string; icon: IconName | 'avatar' }[] = [
  { id: 'workout', label: 'Entreno', icon: 'dumbbellSolid' },
  { id: 'stats', label: 'Progreso', icon: 'chartSolid' },
  { id: 'profile', label: 'Minimi', icon: 'avatar' },
  { id: 'friends', label: 'Amigos', icon: 'peopleSolid' },
];

// The tab a screen belongs to.
export const navFor = (view: View): NavId => rootOf(view) as NavId;

// The buttons inside the bar, over the pill that slides to the current one; `avatar` is the face of the character for «Minimi».
export function navHtml(current: NavId, avatar: string): string {
  return `<i class="tab-pill" aria-hidden="true"></i>` + NAV_ITEMS.map((item) => `
    <button type="button" class="tab" data-view="${item.id}"${item.id === current ? ' aria-current="page"' : ''}>
      ${item.icon === 'avatar' ? avatar : icon(item.icon)}<span>${item.label}</span>
    </button>`).join('');
}

// Back to the top of the screen: only the content under the bar scrolls (gym.css, app shell).
export function scrollPageTop(): void {
  document.querySelector('#app > .container')?.scrollTo(0, 0);
}

const NO_KEYBOARD = new Set(['checkbox', 'radio', 'range', 'button', 'submit', 'reset', 'color', 'file', 'image']);

export function isTypingField(el: { tagName: string; type?: string; isContentEditable?: boolean } | null): boolean {
  if (!el) return false;
  if (el.isContentEditable || el.tagName === 'TEXTAREA') return true;
  return el.tagName === 'INPUT' && !NO_KEYBOARD.has((el.type || 'text').toLowerCase());
}

// Marks `root` with `kb-open` while a field that brings up the keyboard has the focus, so the bar steps aside.
// Returns the check itself: a focused field that is removed (a sheet closed by a swipe) fires no focusout, so
// redraws and taps run it again and the bar never stays hidden.
export function watchKeyboard(root: HTMLElement): () => void {
  const sync = () => { root.classList.toggle('kb-open', isTypingField(document.activeElement)); };
  document.addEventListener('focusin', sync);
  // Moving from one field to the next blurs before it focuses: decide once the focus has landed.
  const later = () => requestAnimationFrame(sync);
  document.addEventListener('focusout', later);
  document.addEventListener('pointerup', later, true);
  return sync;
}
