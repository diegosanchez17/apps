// Lightweight toast in the spirit of Sonner: slides up above the bottom bar, tap or wait to dismiss.
import './toast.css';
import { paintFor } from './color';
import { icon as drawIcon } from './icons';

const VISIBLE_MS = 3200;
// Toasts with an action stay longer, so there is time to reach it.
const ACTION_VISIBLE_MS = 6000;
let region: HTMLElement | null = null;

export interface ToastOptions {
  icon?: string;
  color?: string;
  // Optional button such as «Deshacer»; tapping it runs onClick and dismisses the toast.
  action?: { label: string; onClick(): void };
}

function getRegion(): HTMLElement {
  if (!region) {
    region = document.createElement('div');
    region.className = 'toast-region';
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    document.body.appendChild(region);
  }
  return region;
}

// `icon` is trusted SVG markup, normally from shared/icons.ts.
export function showToast(title: string, detail = '', options: ToastOptions = {}): void {
  const { icon = drawIcon('check'), color, action } = options;
  const toast = document.createElement('div');
  toast.className = 'toast';
  if (color) {
    toast.style.setProperty('--accent', color);
    toast.style.setProperty('--accent-text', paintFor(color).on);
  }
  toast.innerHTML = '<span class="toast-icon"></span><div><strong></strong><span class="toast-detail"></span></div>';
  toast.querySelector('.toast-icon')!.innerHTML = icon;
  toast.querySelector('strong')!.textContent = title;
  toast.querySelector('.toast-detail')!.textContent = detail;

  const dismiss = (): void => {
    if (toast.classList.contains('leaving')) return;
    toast.classList.add('leaving');
    toast.addEventListener('animationend', () => toast.remove(), { once: true });
  };
  toast.addEventListener('click', dismiss);

  if (action) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'toast-action';
    button.textContent = action.label;
    button.addEventListener('click', () => {
      if (toast.classList.contains('leaving')) return;
      action.onClick();
    });
    toast.appendChild(button);
  }

  getRegion().appendChild(toast);
  window.setTimeout(() => {
    // Never pull the action away from under the keyboard focus: wait until focus leaves the toast.
    if (toast.contains(document.activeElement)) toast.addEventListener('focusout', dismiss, { once: true });
    else dismiss();
  }, action ? ACTION_VISIBLE_MS : VISIBLE_MS);
}
