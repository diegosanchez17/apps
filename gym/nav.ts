// The tab bar at the bottom: one tap to each section, always at hand except while typing.

import { icon, type IconName } from '../shared/icons';

export type NavId = 'workout' | 'routines' | 'stats' | 'shop' | 'profile';

export const NAV_ITEMS: readonly { id: NavId; label: string; icon: IconName | 'avatar' }[] = [
  { id: 'workout', label: 'Entreno', icon: 'dumbbellSolid' },
  { id: 'routines', label: 'Rutinas', icon: 'calendarSolid' },
  { id: 'stats', label: 'Progreso', icon: 'medalSolid' },
  { id: 'shop', label: 'Tienda', icon: 'bagSolid' },
  { id: 'profile', label: 'Perfil', icon: 'avatar' },
];

// The tab a screen belongs to: the tabs of «Progreso» stay in it, and «Ajustes», «Logros», «Amigos» and its plaza are opened from «Perfil».
export function navFor(view: string): NavId {
  if (view === 'history' || view === 'days' || view === 'stats') return 'stats';
  if (view === 'settings' || view === 'profile' || view === 'medals' || view === 'friends' || view === 'plaza') return 'profile';
  return view as NavId;
}

// The buttons inside the bar; `avatar` is the face of the character for «Perfil».
export function navHtml(current: NavId, avatar: string): string {
  return NAV_ITEMS.map((item) => `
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
