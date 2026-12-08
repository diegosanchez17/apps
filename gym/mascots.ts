// Original mascots for two shop themes, drawn for this app: «Mochi», a round cream bunny lifting a tiny pink
// dumbbell (Hello Kitty theme), and «Chispa», a teal blob with lightning ears and a yellow training headband,
// with its hexagonal capture orb (Pokémon theme). Both sit in the markup always; gym.css shows the one
// whose theme is active and hides them otherwise. Decorative only, so screen readers skip them.

const MOCHI = `
<svg class="mascot mascot-mochi" viewBox="0 0 120 120" aria-hidden="true">
  <g stroke="#3a1426" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <ellipse cx="44" cy="30" rx="11" ry="25" fill="#fff6e6" transform="rotate(-12 44 30)"/>
    <ellipse cx="44" cy="32" rx="5" ry="16" fill="#ffc2dc" stroke="none" transform="rotate(-12 44 32)"/>
    <ellipse cx="76" cy="30" rx="11" ry="25" fill="#fff6e6" transform="rotate(12 76 30)"/>
    <ellipse cx="76" cy="32" rx="5" ry="16" fill="#ffc2dc" stroke="none" transform="rotate(12 76 32)"/>
    <circle cx="60" cy="74" r="38" fill="#fff6e6"/>
  </g>
  <ellipse cx="46" cy="72" rx="4" ry="5.5" fill="#3a1426"/>
  <ellipse cx="74" cy="72" rx="4" ry="5.5" fill="#3a1426"/>
  <circle cx="47.5" cy="70" r="1.4" fill="#fff"/>
  <circle cx="75.5" cy="70" r="1.4" fill="#fff"/>
  <ellipse cx="37" cy="84" rx="7" ry="4.5" fill="#ff9cc6" opacity=".8"/>
  <ellipse cx="83" cy="84" rx="7" ry="4.5" fill="#ff9cc6" opacity=".8"/>
  <path d="M55 82q5 5 10 0" fill="none" stroke="#3a1426" stroke-width="2.5" stroke-linecap="round"/>
  <g stroke="#3a1426" stroke-width="2.5">
    <rect x="36" y="101" width="48" height="5" rx="2.5" fill="#e8559a"/>
    <rect x="30" y="95" width="9" height="17" rx="3" fill="#e8559a"/>
    <rect x="81" y="95" width="9" height="17" rx="3" fill="#e8559a"/>
    <ellipse cx="47" cy="103.5" rx="6" ry="5" fill="#fff6e6"/>
    <ellipse cx="73" cy="103.5" rx="6" ry="5" fill="#fff6e6"/>
  </g>
</svg>`;

const CHISPA = `
<svg class="mascot mascot-chispa" viewBox="0 0 150 120" aria-hidden="true">
  <g stroke="#0b1533" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">
    <path d="M38 52L26 30l10 2-6-24 22 30-10-1 8 17z" fill="#3d7dca"/>
    <path d="M92 52l12-22-10 2 6-24-22 30 10-1-8 17z" fill="#3d7dca"/>
    <path d="M65 40c26 0 40 20 40 42 0 20-18 32-40 32S25 102 25 82c0-22 14-42 40-42z" fill="#3ec7b7"/>
    <path d="M28 66c22-8 52-8 74 0l-2 10c-22-7-48-7-70 0z" fill="#ffcb05"/>
    <path d="M100 70l12-6-2 12zM100 72l10 8-12 2z" fill="#ffcb05"/>
  </g>
  <ellipse cx="52" cy="86" rx="7" ry="8" fill="#fff" stroke="#0b1533" stroke-width="2.5"/>
  <ellipse cx="78" cy="86" rx="7" ry="8" fill="#fff" stroke="#0b1533" stroke-width="2.5"/>
  <circle cx="53.5" cy="88" r="3.6" fill="#0b1533"/>
  <circle cx="79.5" cy="88" r="3.6" fill="#0b1533"/>
  <path d="M59 101q6 4 12 0" fill="none" stroke="#0b1533" stroke-width="2.5" stroke-linecap="round"/>
  <g transform="translate(128 92)" stroke="#0b1533" stroke-width="2.5" stroke-linejoin="round">
    <path d="M-16 0l8-14h16l8 14z" fill="#3d7dca"/>
    <path d="M-16 0l8 14h16l8-14z" fill="#ffcb05"/>
    <path d="M-16 0h32" fill="none"/>
    <path d="M0 -5l4.3 2.5v5L0 5l-4.3-2.5v-5z" fill="#fff"/>
  </g>
</svg>`;

// The owner's own images, if added to public/gym/mascots/ (see the README there), replace the drawn mascots;
// a missing file removes its <img> and the drawing shows instead.
const OWN = (theme: string, file: string): string =>
  `<img class="mascot-img mascot-img-${theme}" src="mascots/${file}" alt="" decoding="async" onerror="this.remove()">`;

export const MASCOTS = `<div class="mascots" aria-hidden="true">${OWN('kawaii', 'hello-kitty.png')}${OWN('trainer', 'pokemon.png')}${MOCHI}${CHISPA}</div>`;
