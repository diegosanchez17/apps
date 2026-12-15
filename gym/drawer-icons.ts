// The objects of the side menu: flat and solid, from the same world as the character and the kettlebell of the opening
// screen. Each one is painted with the tint of its section: `di-a` the colour, `di-b` its shadow, `di-c` its light side
// and `di-p` the paper (gym.css).

const object = (markup: string): string => `<svg class="di" viewBox="0 0 40 40" aria-hidden="true">${markup}</svg>`;

// Eight teeth around the hub.
const teeth = [0, 45, 90, 135].map((turn) => `<rect x="16.2" y="3.5" width="7.6" height="33" rx="2.4" transform="rotate(${turn} 20 20)" />`).join('');

export const DRAWER_ICONS = {
  // The kettlebell that falls on the character.
  workout: object(`
    <path d="M12.6 18C9.6 1.4 30.4 1.4 27.4 18" fill="none" class="di-line" stroke-width="5" />
    <path class="di-a" d="M20 12.5C30 12.5 35 19.4 35 26C35 30 33.3 33.4 31.4 35.3Q30.2 36.5 28.4 36.5H11.6Q9.8 36.5 8.6 35.3C6.7 33.4 5 30 5 26C5 19.4 10 12.5 20 12.5Z" />
    <path class="di-b" d="M26 13.7C32 15.7 35 20.8 35 26C35 30 33.3 33.4 31.4 35.3Q30.2 36.5 28.4 36.5H22.5C29 33 31.6 22 26 13.7Z" />
    <rect class="di-p" x="11" y="21.6" width="18" height="8.4" rx="2.6" />
    <path d="M16.4 23.6V28M23.6 23.6V28M14.2 24.6V27M25.8 24.6V27M16.4 25.8H23.6" fill="none" class="di-line" stroke-width="1.7" />`),
  // A clipboard with the exercises ticked off.
  routines: object(`
    <rect class="di-b" x="6" y="6" width="28" height="31" rx="5" />
    <rect class="di-a" x="6" y="5" width="28" height="30" rx="5" />
    <rect class="di-p" x="9.6" y="9.4" width="20.8" height="22" rx="2" />
    <rect class="di-b" x="13.4" y="2.6" width="13.2" height="7.6" rx="2.8" /><circle class="di-p" cx="20" cy="5.8" r="1.3" />
    <path d="M12.8 16.4L14.5 18.1L17.5 14.8M12.8 24.9L14.5 26.6L17.5 23.3" fill="none" class="di-line" stroke-width="2.1" />
    <path d="M20.8 16.6H27M20.8 25.1H25" fill="none" class="di-soft" stroke-width="2.3" />`),
  // Steps up to a flag.
  stats: object(`
    <path d="M30 18V4.6" fill="none" class="di-line" stroke-width="2.2" />
    <path class="di-a" d="M29.4 4.2L18.6 7.6Q17.6 8 18.6 8.5L29.4 12.4Z" />
    <path class="di-c" d="M4 29.4Q4 27 6.4 27H14V36.5H6.4Q4 36.5 4 34.1Z" />
    <path class="di-a" d="M14 23.4Q14 21 16.4 21H25V36.5H14Z" />
    <path class="di-b" d="M25 18.4Q25 16 27.4 16H33.6Q36 16 36 18.4V34.1Q36 36.5 33.6 36.5H25Z" />`),
  // A market stall.
  shop: object(`
    <path class="di-c" d="M7 17H33V34Q33 36.5 30.5 36.5H9.5Q7 36.5 7 34Z" />
    <path class="di-b" d="M21.6 24.4Q21.6 22.6 23.4 22.6H27.4Q29.2 22.6 29.2 24.4V36.5H21.6Z" />
    <rect class="di-p" x="10.6" y="22.6" width="7.8" height="7" rx="1.6" />
    <path class="di-a" d="M8.6 4.6H13.4L11.4 16.4A4.2 4.2 0 0 1 3 16.4ZM18 4.6H22L24.2 16.4A4.2 4.2 0 0 1 15.8 16.4ZM26.6 4.6H31.4L37 16.4A4.2 4.2 0 0 1 28.6 16.4Z" />
    <path class="di-p" d="M13.4 4.6H18L15.8 16.4A2.2 3.4 0 0 1 11.4 16.4ZM22 4.6H26.6L28.6 16.4A2.2 3.4 0 0 1 24.2 16.4Z" />
    <path class="di-b" d="M9.4 3H30.6Q31.6 3 32 4L32.6 6H7.4L8 4Q8.4 3 9.4 3Z" />`),
  settings: object(`
    <g class="di-b">${teeth}</g><circle class="di-a" cx="20" cy="20" r="12" /><circle class="di-b" cx="20" cy="20" r="6.8" /><circle class="di-p" cx="20" cy="20" r="3.6" />`),
};
