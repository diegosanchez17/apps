import { topbar } from './common';

export function renderWishlist(root: HTMLElement): void {
  root.innerHTML = `${topbar('')}<div class="page"><h1 class="page-title">wishlist</h1></div>`;
}
