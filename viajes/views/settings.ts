import { topbar } from './common';

export function renderSettings(root: HTMLElement): void {
  root.innerHTML = `${topbar('')}<div class="page"><h1 class="page-title">settings</h1></div>`;
}
