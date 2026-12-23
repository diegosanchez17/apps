// A phrase of their own: what the Minimi says in «Perfil», to their friends and in the plaza.
// It stays until it is changed. Pure; status-sheet.ts is where it is written.

export const STATUS_LENGTH = 40;

// One line, without control characters or the marks that turn a text round (they would upset whatever comes after it).
export const fixStatus = (raw: unknown): string | undefined =>
  (typeof raw === 'string' && [...raw.replace(/[\p{Cc}\u202a-\u202e\u2066-\u2069]/gu, ' ').replace(/\s+/g, ' ').trim()].slice(0, STATUS_LENGTH).join('').trim()) || undefined;

export const STATUS_IDEAS = ['Día de pierna', 'A por el récord', 'Con agujetas', 'Modo descanso', '¿Quién se apunta?'] as const;
