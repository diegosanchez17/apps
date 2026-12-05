import type { DestinationTab } from '../ui/router';
import { topbar } from './common';

export function renderDestination(root: HTMLElement, id: string, tab: DestinationTab): void {
  root.innerHTML = `${topbar('')}<div class="page"><h1 class="page-title">${id} ${tab}</h1></div>`;
}
