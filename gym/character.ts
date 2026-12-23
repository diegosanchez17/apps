// The person's own character: one option id per trait. Pure data; character-art.ts draws it.
// Only ids are ever stored or read from a backup, never markup.

export interface Option { id: string; label: string; color?: string }

const CLOTHES: readonly Option[] = [
  { id: 'negro', label: 'Negro', color: '#202227' }, { id: 'blanco', label: 'Blanco', color: '#eceef2' },
  { id: 'gris', label: 'Gris', color: '#7b818c' }, { id: 'granate', label: 'Granate', color: '#7d1f33' },
  { id: 'rosa', label: 'Rosa', color: '#e58bb0' }, { id: 'amarillo', label: 'Amarillo', color: '#e6b422' },
  { id: 'verde', label: 'Verde', color: '#3f8f5b' }, { id: 'oliva', label: 'Verde oliva', color: '#6b7a3a' },
  { id: 'azul', label: 'Azul', color: '#3566b8' }, { id: 'morado', label: 'Morado', color: '#7a4fc0' },
  { id: 'crema', label: 'Crema', color: '#ebe0c9' }, { id: 'marron', label: 'Marrón', color: '#7b5236' },
  { id: 'naranja', label: 'Naranja', color: '#d96b2f' }, { id: 'celeste', label: 'Celeste', color: '#8dbbe0' },
  { id: 'lila', label: 'Lila', color: '#b9a2e0' }, { id: 'vaquero', label: 'Azul vaquero', color: '#5b7da6' },
  { id: 'vaquero-oscuro', label: 'Vaquero oscuro', color: '#34486a' },
];

// Every trait with its options, in the order the editor shows them.
export const OPTIONS = {
  skin: [
    { id: 'porcelana', label: 'Porcelana', color: '#f9dcc7' }, { id: 'claro', label: 'Claro', color: '#f2c9a8' },
    { id: 'beige', label: 'Beige', color: '#e9b994' }, { id: 'calido', label: 'Cálido', color: '#e2ad86' },
    { id: 'miel', label: 'Miel', color: '#d09a6a' }, { id: 'aceituna', label: 'Aceituna', color: '#b98a5e' },
    { id: 'canela', label: 'Canela', color: '#a8714a' }, { id: 'castano', label: 'Castaño', color: '#8a5836' },
    { id: 'moreno', label: 'Moreno', color: '#6b4128' }, { id: 'ebano', label: 'Ébano', color: '#553424' },
  ],
  mood: [
    { id: 'sonrisa', label: 'Sonrisa' }, { id: 'carcajada', label: 'Carcajada' }, { id: 'dientes', label: 'De oreja a oreja' }, { id: 'guino', label: 'Guiño' },
    { id: 'picara', label: 'Pícara' }, { id: 'lengua', label: 'Lengua fuera' }, { id: 'beso', label: 'Beso' }, { id: 'enamorada', label: 'Enamorada' },
    { id: 'sorprendida', label: 'Sorprendida' }, { id: 'seria', label: 'Seria' }, { id: 'cansada', label: 'Cansada' }, { id: 'triste', label: 'Triste' },
    { id: 'enfadada', label: 'Enfadada' },
  ],
  eyes: [
    { id: 'felices', label: 'Felices' }, { id: 'redondos', label: 'Redondos' }, { id: 'almendrados', label: 'Almendrados' },
    { id: 'rasgados', label: 'Rasgados' }, { id: 'grandes', label: 'Grandes' }, { id: 'pestanas', label: 'Con pestañas' },
  ],
  eyeColor: [
    { id: 'negros', label: 'Negros', color: '#1b1d22' }, { id: 'marrones', label: 'Marrones', color: '#6b3f1f' },
    { id: 'avellana', label: 'Avellana', color: '#8d7436' }, { id: 'miel', label: 'Miel', color: '#b07a2a' },
    { id: 'ambar', label: 'Ámbar', color: '#dd951f' }, { id: 'oliva', label: 'Oliva', color: '#727c38' },
    { id: 'verdes', label: 'Verdes', color: '#3f8a55' }, { id: 'verde-claro', label: 'Verde claro', color: '#7dba6a' },
    { id: 'turquesa', label: 'Turquesa', color: '#22a3a0' }, { id: 'celestes', label: 'Celestes', color: '#79bce9' },
    { id: 'azules', label: 'Azules', color: '#3b82c4' }, { id: 'azul-oscuro', label: 'Azul oscuro', color: '#2a4a94' },
    { id: 'grises', label: 'Grises', color: '#8792a0' }, { id: 'violetas', label: 'Violetas', color: '#8a5cc9' },
    { id: 'rosas', label: 'Rosas', color: '#e0679f' }, { id: 'rojos', label: 'Rojos', color: '#c5303b' },
  ],
  brows: [
    { id: 'sin', label: 'Sin cejas' }, { id: 'finas', label: 'Finas' }, { id: 'normales', label: 'Normales' }, { id: 'gruesas', label: 'Gruesas' },
  ],
  freckles: [{ id: 'no', label: 'Sin pecas' }, { id: 'si', label: 'Con pecas' }],
  build: [{ id: 'delgada', label: 'Delgada' }, { id: 'media', label: 'Media' }, { id: 'ancha', label: 'Ancha' }],
  height: [{ id: 'baja', label: 'Baja' }, { id: 'media', label: 'Media' }, { id: 'alta', label: 'Alta' }],
  armInk: [
    { id: 'nada', label: 'Sin tatuaje' }, { id: 'alambre', label: 'Alambre' }, { id: 'tribal', label: 'Tribal' }, { id: 'corazon', label: 'Corazón' },
    { id: 'estrellas', label: 'Estrellas' }, { id: 'mariposa', label: 'Mariposa' }, { id: 'rosa', label: 'Rosa' }, { id: 'manga', label: 'Brazo entero' },
  ],
  bodyInk: [
    { id: 'nada', label: 'Sin tatuaje' }, { id: 'cuello', label: 'Estrellas en el cuello' }, { id: 'alas', label: 'Corazón con alas' }, { id: 'pecho', label: 'Mariposa' }, { id: 'rosas', label: 'Rosas' },
    { id: 'sol', label: 'Sol en el ombligo' }, { id: 'enredadera', label: 'Enredadera' }, { id: 'cadera', label: 'Estrellas en la cadera' },
  ],
  legInk: [
    { id: 'nada', label: 'Sin tatuaje' }, { id: 'alambre', label: 'Alambre' }, { id: 'tribal', label: 'Tribal' }, { id: 'rosa', label: 'Rosa' },
    { id: 'rayo', label: 'Rayo' }, { id: 'estrella', label: 'Estrella' }, { id: 'mariposa', label: 'Mariposa' },
  ],
  marks: [
    { id: 'nada', label: 'Ninguna' }, { id: 'vitiligo', label: 'Vitíligo' }, { id: 'lunares', label: 'Lunares' }, { id: 'cicatriz', label: 'Cicatrices' }, { id: 'estrias', label: 'Estrías' },
  ],
  hair: [
    { id: 'puntas', label: 'De punta' }, { id: 'rapado', label: 'Rapado' }, { id: 'calvo', label: 'Calvo' }, { id: 'corto', label: 'Corto' },
    { id: 'raya', label: 'Con raya' }, { id: 'tupe', label: 'Tupé' }, { id: 'rizado-corto', label: 'Rizado corto' }, { id: 'rizado-largo', label: 'Rizado largo' },
    { id: 'afro', label: 'Afro' }, { id: 'media-melena', label: 'Media melena' }, { id: 'lisa', label: 'Melena lisa' }, { id: 'ondulada', label: 'Melena ondulada' },
    { id: 'coleta', label: 'Coleta' }, { id: 'mono', label: 'Moño' }, { id: 'trenzas', label: 'Trenzas' }, { id: 'rastas', label: 'Rastas' },
    { id: 'cortina', label: 'Cortina noventera' }, { id: 'degradado', label: 'Degradado' }, { id: 'rizos-degradado', label: 'Rizos con degradado' }, { id: 'cresta', label: 'Cresta' },
    { id: 'mullet', label: 'Mullet' }, { id: 'de-lado', label: 'Flequillo de lado' }, { id: 'bob', label: 'Bob con flequillo' }, { id: 'flequillo', label: 'Melena con flequillo' },
    { id: 'mechas', label: 'Mechas delanteras' }, { id: 'coletas', label: 'Dos coletas' }, { id: 'dos-monos', label: 'Dos moños' }, { id: 'coleta-alta', label: 'Coleta alta' },
    { id: 'trenza', label: 'Trenza de lado' }, { id: 'pegadas', label: 'Trenzas pegadas' },
  ],
  hairColor: [
    { id: 'negro', label: 'Negro', color: '#1d1a1c' }, { id: 'castano-oscuro', label: 'Castaño oscuro', color: '#3b2416' },
    { id: 'castano', label: 'Castaño', color: '#5f3b22' }, { id: 'castano-claro', label: 'Castaño claro', color: '#8a5f3c' },
    { id: 'rubio-oscuro', label: 'Rubio oscuro', color: '#ab8549' }, { id: 'rubio', label: 'Rubio', color: '#d9b061' },
    { id: 'platino', label: 'Platino', color: '#efe0b9' }, { id: 'pelirrojo', label: 'Pelirrojo', color: '#b4532a' },
    { id: 'cobrizo', label: 'Cobrizo', color: '#d0743a' }, { id: 'caoba', label: 'Caoba', color: '#64221f' },
    { id: 'canoso', label: 'Canoso', color: '#8f9196' }, { id: 'blanco', label: 'Blanco', color: '#e6e6ea' },
    { id: 'rojo', label: 'Rojo', color: '#c92e38' }, { id: 'naranja', label: 'Naranja', color: '#f07d2c' },
    { id: 'amarillo', label: 'Amarillo', color: '#f3d044' }, { id: 'verde', label: 'Verde', color: '#3da262' },
    { id: 'menta', label: 'Menta', color: '#8fdcc0' }, { id: 'turquesa', label: 'Turquesa', color: '#22b0b6' },
    { id: 'celeste', label: 'Celeste', color: '#8cc7f0' }, { id: 'azul', label: 'Azul', color: '#3f7fd6' },
    { id: 'azul-noche', label: 'Azul noche', color: '#27366f' }, { id: 'morado', label: 'Morado', color: '#6f3fae' },
    { id: 'lila', label: 'Lila', color: '#b79be6' }, { id: 'rosa-palo', label: 'Rosa palo', color: '#f4b8cf' },
    { id: 'rosa', label: 'Rosa', color: '#e879b0' }, { id: 'fucsia', label: 'Fucsia', color: '#d6247f' },
  ],
  beard: [
    { id: 'ninguna', label: 'Sin barba' }, { id: 'tres-dias', label: 'De tres días' }, { id: 'bigote', label: 'Bigote' },
    { id: 'perilla', label: 'Perilla' }, { id: 'corta', label: 'Corta' }, { id: 'larga', label: 'Larga' },
  ],
  glasses: [
    { id: 'ninguna', label: 'Sin gafas' }, { id: 'redondas', label: 'Redondas' }, { id: 'cuadradas', label: 'Cuadradas' }, { id: 'sol', label: 'De sol' },
    { id: 'gato', label: 'Ojo de gato' }, { id: 'media-montura', label: 'Media montura' }, { id: 'aviador', label: 'De aviador' }, { id: 'sin-montura', label: 'Sin montura' },
    { id: 'alargadas', label: 'Ovaladas' }, { id: 'envolventes', label: 'Envolventes' }, { id: 'corazon', label: 'De corazón' }, { id: 'estrella', label: 'De estrella' },
  ],
  earrings: [
    { id: 'ninguno', label: 'Sin pendientes' }, { id: 'aros', label: 'Aros' }, { id: 'boton', label: 'De botón' },
    { id: 'aros-grandes', label: 'Aros grandes dorados' }, { id: 'aros-grandes-plata', label: 'Aros grandes plateados' }, { id: 'varios', label: 'Varios aros' }, { id: 'perla', label: 'Perlas' }, { id: 'largos', label: 'Largos' },
    { id: 'cruz', label: 'Cruz' }, { id: 'estrella', label: 'Estrella' }, { id: 'corazon', label: 'Corazón' }, { id: 'cerezas', label: 'Cerezas' },
    { id: 'dilatacion', label: 'Dilatación' },
  ],
  head: [
    { id: 'nada', label: 'Nada' }, { id: 'gorra', label: 'Gorra' }, { id: 'cinta', label: 'Cinta' }, { id: 'panuelo', label: 'Pañuelo' },
    { id: 'gorra-atras', label: 'Gorra hacia atrás' }, { id: 'gorro', label: 'Gorro de lana' }, { id: 'pescador', label: 'De pescador' }, { id: 'vaquero', label: 'Sombrero vaquero' },
    { id: 'visera', label: 'Visera' }, { id: 'bandana', label: 'Bandana' }, { id: 'diadema', label: 'Diadema' }, { id: 'lazo', label: 'Lazo' },
    { id: 'mariposas', label: 'Pinzas mariposa' }, { id: 'orejas', label: 'Orejas de gato' }, { id: 'cascos', label: 'Cascos' }, { id: 'corona', label: 'Corona' },
  ],
  headColor: CLOTHES,
  item: [
    { id: 'batido', label: 'Batido' }, { id: 'botella', label: 'Agua' }, { id: 'cafe', label: 'Café con hielo' }, { id: 'burbujas', label: 'Té de burbujas' },
    { id: 'lata', label: 'Energética' }, { id: 'platano', label: 'Plátano' }, { id: 'helado', label: 'Helado' }, { id: 'donut', label: 'Dónut' },
    { id: 'pizza', label: 'Pizza' }, { id: 'mancuerna', label: 'Mancuerna' }, { id: 'movil', label: 'Móvil con tapa' }, { id: 'trofeo', label: 'Trofeo' },
    { id: 'peluche', label: 'Peluche' }, { id: 'flores', label: 'Flores' }, { id: 'nada', label: 'Nada' },
  ],
  top: [
    { id: 'estampada', label: 'Sudadera estampada' }, { id: 'sudadera', label: 'Sudadera lisa' }, { id: 'camiseta', label: 'Camiseta' },
    { id: 'tirantes', label: 'Tirantes' }, { id: 'top', label: 'Top' },
    { id: 'oversize', label: 'Camiseta ancha' }, { id: 'compresion', label: 'De compresión' },
    { id: 'corta', label: 'Sudadera corta' }, { id: 'asimetrico', label: 'Top de un hombro' },
    { id: 'chandal', label: 'Chándal de rayas' }, { id: 'terciopelo', label: 'Chándal de terciopelo' },
    { id: 'baby', label: 'Camiseta mariposa' }, { id: 'superpuesta', label: 'Doble manga' },
    { id: 'bandana', label: 'Top bandana' }, { id: 'baloncesto', label: 'De baloncesto' },
    { id: 'universitaria', label: 'Universitaria' }, { id: 'rugby', label: 'Polo de rugby' },
    { id: 'vaquera', label: 'Cazadora vaquera' }, { id: 'rombos', label: 'Chaleco de rombos' },
  ],
  topColor: CLOTHES,
  bottom: [
    { id: 'bolsillos', label: 'Con bolsillos' }, { id: 'corto', label: 'Pantalón corto' }, { id: 'mallas', label: 'Mallas' },
    { id: 'cargo', label: 'Cargo largo' }, { id: 'jogger', label: 'Jogger' }, { id: 'ciclista', label: 'Ciclista' },
    { id: 'campana', label: 'De campana' }, { id: 'baggy', label: 'Vaquero ancho' },
    { id: 'pantalon-chandal', label: 'Chándal de rayas' }, { id: 'piratas', label: 'Piratas' }, { id: 'vaquera', label: 'Minifalda vaquera' },
    { id: 'plisada', label: 'Falda plisada' }, { id: 'rectos', label: 'Vaquero con vuelta' },
  ],
  bottomColor: CLOTHES,
  shoes: [
    { id: 'clasicas', label: 'Zapatillas' }, { id: 'gruesas', label: 'De suela gorda' }, { id: 'chanclas', label: 'Chanclas de plataforma' },
    { id: 'peludas', label: 'Botas de pelo' }, { id: 'lona', label: 'Botas de lona' }, { id: 'retro', label: 'De correr retro' },
  ],
  shoesColor: CLOTHES,
} as const satisfies Record<string, readonly Option[]>;

export type Trait = keyof typeof OPTIONS;
export type Character = Record<Trait, string>;

export const TRAITS = Object.keys(OPTIONS) as Trait[];

// The character of the opening screen, drawn exactly as it always was.
export const DEFAULT_CHARACTER: Readonly<Character> = {
  skin: 'calido', mood: 'sonrisa', eyes: 'felices', eyeColor: 'negros', brows: 'sin', freckles: 'no', build: 'media', height: 'media',
  armInk: 'nada', bodyInk: 'nada', legInk: 'nada', marks: 'nada',
  hair: 'puntas', hairColor: 'castano-oscuro', beard: 'ninguna', glasses: 'ninguna', earrings: 'aros', head: 'nada', headColor: 'granate', item: 'batido',
  top: 'estampada', topColor: 'negro', bottom: 'bolsillos', bottomColor: 'oliva', shoes: 'clasicas', shoesColor: 'negro',
};

const known = (trait: Trait, id: unknown): id is string => (OPTIONS[trait] as readonly Option[]).some((option) => option.id === id);

// The hex of a colour trait.
export const colorOf = (character: Character, trait: Trait): string =>
  (OPTIONS[trait] as readonly Option[]).find((option) => option.id === character[trait])?.color ?? '#000000';

// What a backup or the phone holds: unknown values fall back one by one; anything that is not an object is no character.
export function fixCharacter(raw: unknown): Character | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const from = raw as Record<string, unknown>;
  return Object.fromEntries(TRAITS.map((trait) => [trait, known(trait, from[trait]) ? from[trait] : DEFAULT_CHARACTER[trait]])) as Character;
}

// The name given to the Minimi: one short line, or none.
// December and up to Twelfth Night (6 January): everyone gets a Christmas hat in place of what they wear on the head.
// Not over a scarf, which covers the hair on purpose.
// Only on the drawings of the app; the character itself and the editor stay as chosen.
export const isChristmas = (now: Date): boolean => now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);
export const dressForSeason = (character: Character, now = new Date()): Character =>
  (character.head !== 'panuelo' && isChristmas(now) ? { ...character, head: 'navidad' } : character);

export const NAME_LENGTH = 12;
export const fixName = (raw: unknown): string | undefined =>
  (typeof raw === 'string' && [...raw.replace(/\s+/g, ' ').trim()].slice(0, NAME_LENGTH).join('').trim()) || undefined;
