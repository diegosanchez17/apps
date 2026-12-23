// The backgrounds a book can have behind its cover, in its page and in «Mis favoritos». All of them pastel.

export const TONES = [
  { id: 'rosa', name: 'Rosa', color: '#f4cdd1' },
  { id: 'melocoton', name: 'Melocotón', color: '#f9d3b8' },
  { id: 'vainilla', name: 'Vainilla', color: '#f7e6a9' },
  { id: 'salvia', name: 'Salvia', color: '#cfdfbf' },
  { id: 'menta', name: 'Menta', color: '#bfe3d7' },
  { id: 'cielo', name: 'Cielo', color: '#c2dbf0' },
  { id: 'lavanda', name: 'Lavanda', color: '#d5cdf0' },
  { id: 'malva', name: 'Malva', color: '#ebcbe6' },
] as const;

export type ToneId = (typeof TONES)[number]['id'];

export const isTone = (value: unknown): value is ToneId => TONES.some(({ id }) => id === value);
