// The coin of the shop, drawn like the Minimis: flat colours, the same dark outline, a thick edge under the face and
// a star engraved in the middle. Decorative: whoever shows it labels it.

const LINE = '#1b1d22';

export function coinArt(): string {
  return `<svg class="coin-art" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="35" r="26" fill="#b8790f" stroke="${LINE}" stroke-width="3"/>
    <circle cx="32" cy="31" r="26" fill="#f6c533" stroke="${LINE}" stroke-width="3"/>
    <circle cx="32" cy="31" r="19" fill="#fcd54e" stroke="#d99a12" stroke-width="2.5"/>
    <path d="M14.5 22.5a19.5 19.5 0 0 1 9-9" fill="none" stroke="#fff4c2" stroke-width="3.5" stroke-linecap="round"/>
    <polygon points="32,19.5 35.4,27 43.5,27.6 37.3,32.9 39.2,40.8 32,36.6 24.8,40.8 26.7,32.9 20.5,27.6 28.6,27" fill="#a8680a" stroke="#a8680a" stroke-width="1.5" stroke-linejoin="round"/>
  </svg>`;
}

// The same coin at text size (prices, «+1»): no inner ring or glint, a bolder outline and a plain star, so it still
// reads at 16 px.
export function coinMini(): string {
  return `<svg class="coin-mini" viewBox="0 0 64 64" aria-hidden="true">
    <circle cx="32" cy="35" r="26" fill="#b8790f" stroke="${LINE}" stroke-width="5"/>
    <circle cx="32" cy="30" r="26" fill="#f6c533" stroke="${LINE}" stroke-width="5"/>
    <polygon points="32,16 36.5,25.5 47,26.5 39,33.5 41.5,44 32,38.5 22.5,44 25,33.5 17,26.5 27.5,25.5" fill="#8a5207" stroke="#8a5207" stroke-width="2" stroke-linejoin="round"/>
  </svg>`;
}
