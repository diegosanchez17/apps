// Every ⋯ of the app: a small floating menu over the page, so the card it belongs to never grows. The view draws it
// closed and handles its actions like any other button; this opens, places and closes it.

import { escapeHtml } from '../shared/html';
import { icon, type IconName } from '../shared/icons';

export interface MenuItem {
  action: string;
  icon: IconName;
  label: string;
  // A quiet word after the label.
  hint?: string;
  disabled?: boolean;
  isDanger?: boolean;
}

export interface MoreMenu {
  // What the actions are about: each one carries it as `data-<key>`.
  key: 'id' | 'ex-id';
  id: string;
  name: string;
  items: readonly MenuItem[];
  // Hangs from the right edge of the button instead of the left one.
  isEnd?: boolean;
  buttonClass?: string;
}

export function moreMenuHtml({ key, id, name, items, isEnd = false, buttonClass = 'icon-act' }: MoreMenu): string {
  const about = `data-${key}="${escapeHtml(id)}"`;
  const menuId = `more-${key}-${escapeHtml(id)}`;
  return `<div class="more${isEnd ? ' is-end' : ''}">
          <button type="button" class="${buttonClass} more-btn" data-more ${about} aria-haspopup="menu" aria-expanded="false" aria-controls="${menuId}" aria-label="Más opciones de ${escapeHtml(name)}">${icon('more')}</button>
          <div class="more-menu" id="${menuId}" role="menu" aria-label="${escapeHtml(name)}" inert>${items.map((item) => `
            <button type="button" class="more-item${item.isDanger ? ' is-danger' : ''}" role="menuitem" tabindex="-1" data-action="${item.action}" ${about}${item.disabled ? ' disabled' : ''}>${icon(item.icon)}<span>${escapeHtml(item.label)}</span>${item.hint ? `<small>${escapeHtml(item.hint)}</small>` : ''}</button>`).join('')}
          </div>
        </div>`;
}

// Below the button when it fits over what covers the foot of the screen; else above it.
export const opensUp = (button: { top: number; bottom: number }, height: number, floor: number, ceiling: number): boolean =>
  button.bottom + height > floor && button.top - height >= ceiling;

const GAP_PX = 14;

export function setupMoreMenus(app: HTMLElement): void {
  const current = (): HTMLElement | null => app.querySelector<HTMLElement>('.more.is-open');
  const buttonOf = (box: HTMLElement): HTMLElement => box.querySelector<HTMLElement>('[data-more]')!;
  const itemsOf = (box: HTMLElement): HTMLElement[] => [...box.querySelectorAll<HTMLElement>('.more-item:not(:disabled)')];

  function close(box: HTMLElement, refocus = false): void {
    // Before it goes inert, or the focus inside it would fall to the page.
    if (refocus || box.querySelector('.more-menu')!.contains(document.activeElement)) buttonOf(box).focus({ preventScroll: true });
    box.classList.remove('is-open');
    box.querySelector<HTMLElement>('.more-menu')!.inert = true;
    buttonOf(box).setAttribute('aria-expanded', 'false');
  }

  function open(box: HTMLElement, byKey: boolean): void {
    const menu = box.querySelector<HTMLElement>('.more-menu')!;
    // The tab bar, the rest timer and a workout's footer float over the end of the list.
    const covers = [...document.querySelectorAll<HTMLElement>('.tabbar, .bottom:not(.is-hidden)')].map((el) => el.getBoundingClientRect()).filter((r) => r.height > 0);
    const floor = Math.min(innerHeight, ...covers.map((r) => r.top));
    const ceiling = app.querySelector('main')?.getBoundingClientRect().top ?? 0;
    box.classList.toggle('is-up', opensUp(buttonOf(box).getBoundingClientRect(), menu.offsetHeight + GAP_PX, floor, ceiling));
    menu.inert = false;
    box.classList.add('is-open');
    buttonOf(box).setAttribute('aria-expanded', 'true');
    if (byKey) itemsOf(box)[0]?.focus({ preventScroll: true });
  }

  // A tap anywhere else only closes it, as on the phone's own menus: what is under the finger is not pressed.
  let swallow = false;
  document.addEventListener('pointerdown', (event) => {
    const box = current();
    swallow = !!box && !box.contains(event.target as Node);
    if (swallow) close(box!);
  }, true);
  // Fields take the focus (and bring up the keyboard) here, before the click.
  document.addEventListener('mousedown', (event) => { if (swallow) event.preventDefault(); }, true);
  document.addEventListener('click', (event) => {
    if (swallow) {
      swallow = false;
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    const target = event.target as HTMLElement;
    const button = target.closest<HTMLElement>('[data-more]');
    const box = target.closest<HTMLElement>('.more');
    if (button && box) {
      // A click with no pointer behind it comes from the keyboard.
      if (box.classList.contains('is-open')) close(box); else open(box, event.detail === 0);
    } else if (box && target.closest('.more-item')) {
      // main.ts does the action next; closed first, so what it opens gives the focus back to ⋯.
      close(box, true);
    }
  }, true);

  document.addEventListener('keydown', (event) => {
    const box = current();
    if (!box) return;
    if (event.key === 'Escape') {
      event.stopPropagation();
      close(box, true);
      return;
    }
    if (event.key === 'Tab') { close(box); return; }
    const items = itemsOf(box);
    const at = items.indexOf(document.activeElement as HTMLElement);
    const next = ({ ArrowDown: (at + 1) % items.length, ArrowUp: (at <= 0 ? items.length : at) - 1, Home: 0, End: items.length - 1 } as Record<string, number>)[event.key];
    if (next === undefined) return;
    event.preventDefault();
    items[next]?.focus({ preventScroll: true });
  }, true);
}
