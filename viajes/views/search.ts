import { topbar } from './common';

export function renderSearch(root: HTMLElement): void {
  root.innerHTML = `${topbar('')}<div class="page"><h1 class="page-title">search</h1></div>`;
}
