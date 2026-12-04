// Lightweight toast in the spirit of Sonner: slides up above the bottom bar, tap or wait to dismiss.
import './toast.css';
import { paintFor } from './color';
import { icon as drawIcon } from './icons';

const VISIBLE_MS = 3200;
let region: HTMLElement | null = null;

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
export function showToast(title: string, detail = '', options: { icon?: string; color?: string } = {}): void {
  const { icon = drawIcon('check'), color } = options;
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
  getRegion().appendChild(toast);
  window.setTimeout(dismiss, VISIBLE_MS);
}
