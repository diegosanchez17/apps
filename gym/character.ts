// The person's own character: one option id per trait. Pure data; character-art.ts draws it.
// Only ids are ever stored or read from a backup, never markup.

export interface Option { id: string; label: string; color?: string }

// Two by two, as the editor shows them: each pair is a column.
const CLOTHES: readonly Option[] = [
  { id: 'negro', label: 'Negro', color: '#202227' }, { id: 'blanco', label: 'Blanco', color: '#eceef2' },
  { id: 'antracita', label: 'Antracita', color: '#454a55' }, { id: 'perla', label: 'Gris perla', color: '#c3c8d1' },
  { id: 'gris', label: 'Gris', color: '#7b818c' }, { id: 'crema', label: 'Crema', color: '#ebe0c9' },
  { id: 'marron', label: 'Marrón', color: '#7b5236' }, { id: 'camel', label: 'Camel', color: '#c1935a' },
  { id: 'granate', label: 'Granate', color: '#7d1f33' }, { id: 'rojo', label: 'Rojo', color: '#cf3438' },
  { id: 'naranja', label: 'Naranja', color: '#d96b2f' }, { id: 'coral', label: 'Coral', color: '#f27c6c' },
  { id: 'amarillo', label: 'Amarillo', color: '#e6b422' }, { id: 'melocoton', label: 'Melocotón', color: '#f6bd94' },
  { id: 'lima', label: 'Lima', color: '#a3c93a' }, { id: 'limon', label: 'Limón', color: '#f4e36e' },
  { id: 'oliva', label: 'Verde oliva', color: '#6b7a3a' }, { id: 'verde', label: 'Verde', color: '#3f8f5b' },
  { id: 'botella', label: 'Verde botella', color: '#1f4f3b' }, { id: 'menta', label: 'Menta', color: '#a5dec3' },
  { id: 'turquesa', label: 'Turquesa', color: '#22a3a3' }, { id: 'celeste', label: 'Celeste', color: '#8dbbe0' },
  { id: 'azul', label: 'Azul', color: '#3566b8' }, { id: 'electrico', label: 'Azul eléctrico', color: '#2f55f0' },
  { id: 'marino', label: 'Azul marino', color: '#1f2c55' }, { id: 'vaquero', label: 'Azul vaquero', color: '#5b7da6' },
  { id: 'vaquero-oscuro', label: 'Vaquero oscuro', color: '#34486a' }, { id: 'lila', label: 'Lila', color: '#b9a2e0' },
  { id: 'morado', label: 'Morado', color: '#7a4fc0' }, { id: 'berenjena', label: 'Berenjena', color: '#4b2a5c' },
  { id: 'fucsia', label: 'Fucsia', color: '#d2358c' }, { id: 'rosa', label: 'Rosa', color: '#e58bb0' },
];

// Every trait with its options, in the order the editor shows them.
export const OPTIONS = {
  skin: [
    { id: 'porcelana', label: 'Porcelana', color: '#f9dcc7' }, { id: 'rosado', label: 'Rosado', color: '#f4c5b3' }, { id: 'claro', label: 'Claro', color: '#f2c9a8' },
    { id: 'beige', label: 'Beige', color: '#e9b994' }, { id: 'calido', label: 'Cálido', color: '#e2ad86' },
    { id: 'dorado', label: 'Dorado', color: '#d9a45f' }, { id: 'miel', label: 'Miel', color: '#d09a6a' }, { id: 'aceituna', label: 'Aceituna', color: '#b98a5e' },
    { id: 'canela', label: 'Canela', color: '#a8714a' }, { id: 'bronce', label: 'Bronce', color: '#9c5f33' }, { id: 'castano', label: 'Castaño', color: '#8a5836' },
    { id: 'moreno', label: 'Moreno', color: '#6b4128' }, { id: 'ebano', label: 'Ébano', color: '#553424' }, { id: 'azabache', label: 'Azabache', color: '#3f271d' },
  ],
  mood: [
    { id: 'sonrisa', label: 'Sonrisa' }, { id: 'carcajada', label: 'Carcajada' }, { id: 'dientes', label: 'De oreja a oreja' }, { id: 'guino', label: 'Guiño' },
    { id: 'picara', label: 'Pícara' }, { id: 'lengua', label: 'Lengua fuera' }, { id: 'beso', label: 'Beso' }, { id: 'enamorada', label: 'Enamorada' },
    { id: 'sorprendida', label: 'Sorprendida' }, { id: 'seria', label: 'Seria' }, { id: 'cansada', label: 'Cansada' }, { id: 'triste', label: 'Triste' },
    { id: 'enfadada', label: 'Enfadada' }, { id: 'risa', label: 'Llorando de risa' }, { id: 'alucinada', label: 'Alucinada' }, { id: 'esfuerzo', label: 'A tope' },
    { id: 'chicle', label: 'Con chicle' }, { id: 'silbando', label: 'Silbando' }, { id: 'timida', label: 'Tímida' }, { id: 'bostezo', label: 'Bostezo' }, { id: 'mareada', label: 'Mareada' },
  ],
  eyes: [
    { id: 'felices', label: 'Felices' }, { id: 'redondos', label: 'Redondos' }, { id: 'almendrados', label: 'Almendrados' },
    { id: 'rasgados', label: 'Rasgados' }, { id: 'grandes', label: 'Grandes' }, { id: 'pestanas', label: 'Con pestañas' },
    { id: 'gatunos', label: 'Gatunos' }, { id: 'caidos', label: 'Caídos' }, { id: 'dormilones', label: 'Dormilones' }, { id: 'brillantes', label: 'Brillantes' }, { id: 'puntos', label: 'De botón' },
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
    // The left one; the other is in ODD_EYE.
    { id: 'dispares', label: 'Uno de cada color', color: '#3b82c4' },
  ],
  brows: [
    { id: 'sin', label: 'Sin cejas' }, { id: 'finas', label: 'Finas' }, { id: 'normales', label: 'Normales' }, { id: 'gruesas', label: 'Gruesas' },
    { id: 'rectas', label: 'Rectas' }, { id: 'arqueadas', label: 'Arqueadas' }, { id: 'corte', label: 'Con un corte' }, { id: 'pobladas', label: 'Pobladas' }, { id: 'unidas', label: 'Unidas' },
  ],
  freckles: [{ id: 'no', label: 'Sin pecas' }, { id: 'si', label: 'Con pecas' }, { id: 'nariz', label: 'En la nariz' }, { id: 'muchas', label: 'Muchas' }],
  build: [{ id: 'delgada', label: 'Delgada' }, { id: 'media', label: 'Media' }, { id: 'ancha', label: 'Ancha' }, { id: 'musculosa', label: 'Musculosa' }, { id: 'grande', label: 'Grande' }],
  figure: [{ id: 'recta', label: 'Recta' }, { id: 'femenina', label: 'Femenina' }, { id: 'masculina', label: 'Masculina' }],
  height: [{ id: 'baja', label: 'Baja' }, { id: 'media', label: 'Media' }, { id: 'alta', label: 'Alta' }],
  armInk: [
    { id: 'nada', label: 'Sin tatuaje' }, { id: 'alambre', label: 'Alambre' }, { id: 'tribal', label: 'Tribal' }, { id: 'corazon', label: 'Corazón' },
    { id: 'estrellas', label: 'Estrellas' }, { id: 'mariposa', label: 'Mariposa' }, { id: 'rosa', label: 'Rosa' }, { id: 'manga', label: 'Brazo entero' },
    { id: 'mancuerna', label: 'Mancuerna' }, { id: 'ancla', label: 'Ancla' }, { id: 'calavera', label: 'Calavera' }, { id: 'serpiente', label: 'Serpiente' },
    { id: 'golondrina', label: 'Golondrina' }, { id: 'geometrico', label: 'Geométrico' },
  ],
  bodyInk: [
    { id: 'nada', label: 'Sin tatuaje' }, { id: 'cuello', label: 'Estrellas en el cuello' }, { id: 'alas', label: 'Corazón con alas' }, { id: 'pecho', label: 'Mariposa' }, { id: 'rosas', label: 'Rosas' },
    { id: 'sol', label: 'Sol en el ombligo' }, { id: 'enredadera', label: 'Enredadera' }, { id: 'cadera', label: 'Estrellas en la cadera' },
    { id: 'golondrinas', label: 'Golondrinas' }, { id: 'lunas', label: 'Fases de la luna' }, { id: 'latido', label: 'Latido' }, { id: 'loto', label: 'Loto en el vientre' },
  ],
  legInk: [
    { id: 'nada', label: 'Sin tatuaje' }, { id: 'alambre', label: 'Alambre' }, { id: 'tribal', label: 'Tribal' }, { id: 'rosa', label: 'Rosa' },
    { id: 'rayo', label: 'Rayo' }, { id: 'estrella', label: 'Estrella' }, { id: 'mariposa', label: 'Mariposa' },
    { id: 'llamas', label: 'Llamas' }, { id: 'ancla', label: 'Ancla' }, { id: 'calavera', label: 'Calavera' }, { id: 'serpiente', label: 'Serpiente' }, { id: 'geometrico', label: 'Geométrico' },
  ],
  marks: [
    { id: 'nada', label: 'Ninguna' }, { id: 'vitiligo', label: 'Vitíligo' }, { id: 'lunares', label: 'Lunares' }, { id: 'estrias', label: 'Estrías' },
    { id: 'nacimiento', label: 'De nacimiento' }, { id: 'acne', label: 'Granitos' }, { id: 'hoyuelos', label: 'Hoyuelos' },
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
    { id: 'mosca', label: 'Mosca' }, { id: 'manillar', label: 'Bigote de manillar' }, { id: 'candado', label: 'De candado' }, { id: 'patillas', label: 'Patillas' },
    { id: 'poblada', label: 'Poblada' }, { id: 'vikinga', label: 'Vikinga' },
  ],
  glasses: [
    { id: 'ninguna', label: 'Sin gafas' }, { id: 'redondas', label: 'Redondas' }, { id: 'cuadradas', label: 'Cuadradas' }, { id: 'sol', label: 'De sol' },
    { id: 'gato', label: 'Ojo de gato' }, { id: 'media-montura', label: 'Media montura' }, { id: 'aviador', label: 'De aviador' }, { id: 'sin-montura', label: 'Sin montura' },
    { id: 'alargadas', label: 'Ovaladas' }, { id: 'envolventes', label: 'Envolventes' }, { id: 'corazon', label: 'De corazón' }, { id: 'estrella', label: 'De estrella' },
    { id: 'hexagonales', label: 'Hexagonales' }, { id: 'flor', label: 'De margarita' }, { id: 'persiana', label: 'De persiana' }, { id: 'natacion', label: 'De natación' },
    { id: 'pixel', label: 'Pixeladas' }, { id: 'monoculo', label: 'Monóculo' }, { id: 'parche', label: 'Parche' },
  ],
  earrings: [
    { id: 'ninguno', label: 'Sin pendientes' }, { id: 'aros', label: 'Aros' }, { id: 'boton', label: 'De botón' },
    { id: 'aros-grandes', label: 'Aros grandes dorados' }, { id: 'aros-grandes-plata', label: 'Aros grandes plateados' }, { id: 'varios', label: 'Varios aros' }, { id: 'perla', label: 'Perlas' }, { id: 'largos', label: 'Largos' },
    { id: 'cruz', label: 'Cruz' }, { id: 'estrella', label: 'Estrella' }, { id: 'corazon', label: 'Corazón' }, { id: 'cerezas', label: 'Cerezas' },
    { id: 'dilatacion', label: 'Dilatación' }, { id: 'industrial', label: 'Industrial' }, { id: 'mancuernas', label: 'Mancuernas' }, { id: 'luna', label: 'Luna' }, { id: 'rayo', label: 'Rayo' },
    { id: 'margaritas', label: 'Margaritas' }, { id: 'plumas', label: 'Plumas' }, { id: 'borlas', label: 'Borlas' }, { id: 'dados', label: 'Dados' },
  ],
  head: [
    { id: 'nada', label: 'Nada' }, { id: 'gorra', label: 'Gorra' }, { id: 'cinta', label: 'Cinta' }, { id: 'panuelo', label: 'Pañuelo' },
    { id: 'gorra-atras', label: 'Gorra hacia atrás' }, { id: 'gorro', label: 'Gorro de lana' }, { id: 'pescador', label: 'De pescador' }, { id: 'vaquero', label: 'Sombrero vaquero' },
    { id: 'visera', label: 'Visera' }, { id: 'bandana', label: 'Bandana' }, { id: 'diadema', label: 'Diadema' }, { id: 'lazo', label: 'Lazo' },
    { id: 'mariposas', label: 'Pinzas mariposa' }, { id: 'orejas', label: 'Orejas de gato' }, { id: 'cascos', label: 'Cascos' }, { id: 'corona', label: 'Corona' },
    { id: 'turbante', label: 'Turbante' }, { id: 'pompon', label: 'Gorro con pompón' }, { id: 'boina', label: 'Boina' }, { id: 'paja', label: 'Sombrero de paja' },
    { id: 'chistera', label: 'Chistera' }, { id: 'flores', label: 'Corona de flores' }, { id: 'conejo', label: 'Orejas de conejo' }, { id: 'aureola', label: 'Aureola' },
    { id: 'cumple', label: 'De cumpleaños' }, { id: 'vikingo', label: 'Casco vikingo' },
  ],
  headColor: CLOTHES,
  item: [
    { id: 'batido', label: 'Batido' }, { id: 'botella', label: 'Agua' }, { id: 'cafe', label: 'Café con hielo' }, { id: 'burbujas', label: 'Té de burbujas' },
    { id: 'lata', label: 'Energética' }, { id: 'platano', label: 'Plátano' }, { id: 'helado', label: 'Helado' }, { id: 'donut', label: 'Dónut' },
    { id: 'pizza', label: 'Pizza' }, { id: 'mancuerna', label: 'Mancuerna' }, { id: 'movil', label: 'Móvil con tapa' }, { id: 'trofeo', label: 'Trofeo' },
    { id: 'peluche', label: 'Peluche' }, { id: 'flores', label: 'Flores' },
    // From «Tienda» (shop.ts, same ids and names); see held.ts.
    { id: 'balon', label: 'Balón' }, { id: 'palomitas', label: 'Palomitas' }, { id: 'microfono', label: 'Micrófono' }, { id: 'camara', label: 'Cámara instantánea' },
    { id: 'mando', label: 'Mando de consola' }, { id: 'varita', label: 'Varita mágica' }, { id: 'guitarra', label: 'Guitarra eléctrica' }, { id: 'sable', label: 'Espada láser' },
    { id: 'nada', label: 'Nada' },
  ],
  top: [
    { id: 'estampada', label: 'Sudadera estampada' }, { id: 'sudadera', label: 'Sudadera lisa' }, { id: 'camiseta', label: 'Camiseta' },
    { id: 'tirantes', label: 'Tirantes' }, { id: 'top', label: 'Top' },
    { id: 'oversize', label: 'Camiseta ancha' }, { id: 'compresion', label: 'De compresión' },
    { id: 'corta', label: 'Sudadera corta' }, { id: 'asimetrico', label: 'Top de un hombro' },
    { id: 'vestido-flores', label: 'Vestido de flores' }, { id: 'vestido-padel', label: 'Vestido de pádel' }, { id: 'vestido-fiesta', label: 'Vestido de fiesta' },
    { id: 'vestido-largo', label: 'Vestido largo' }, { id: 'pichi', label: 'Pichi vaquero' },
    { id: 'entallada', label: 'Chaqueta entallada' }, { id: 'cruzado', label: 'Top de ballet' }, { id: 'camisola', label: 'Camisola de encaje' },
    { id: 'halter', label: 'Top halter' }, { id: 'corse', label: 'Top corsé' }, { id: 'volantes', label: 'Hombros al aire' },
    { id: 'nudo', label: 'Camiseta con nudo' }, { id: 'blusa', label: 'Blusa con lazo' }, { id: 'rebeca', label: 'Rebeca de flores' }, { id: 'pelito', label: 'Chaqueta de pelito' },
    { id: 'culturista', label: 'De culturista' }, { id: 'cortavientos', label: 'Cortavientos' }, { id: 'acolchada', label: 'Plumífero' },
    { id: 'chandal', label: 'Chándal de rayas' }, { id: 'terciopelo', label: 'Chándal de terciopelo' },
    { id: 'baby', label: 'Camiseta mariposa' }, { id: 'superpuesta', label: 'Doble manga' },
    { id: 'bandana', label: 'Top bandana' }, { id: 'baloncesto', label: 'De baloncesto' },
    { id: 'futbol', label: 'De fútbol' }, { id: 'tiedye', label: 'Tie-dye' },
    { id: 'universitaria', label: 'Universitaria' }, { id: 'rugby', label: 'Polo de rugby' },
    { id: 'vaquera', label: 'Cazadora vaquera' }, { id: 'rombos', label: 'Chaleco de rombos' },
    { id: 'hawaiana', label: 'Camisa hawaiana' }, { id: 'cuadros', label: 'Camisa de cuadros' }, { id: 'punto', label: 'Jersey de cuello alto' },
    { id: 'navideno', label: 'Jersey navideño' }, { id: 'cuero', label: 'Chupa de cuero' }, { id: 'traje', label: 'Traje con corbata' }, { id: 'karategi', label: 'Kimono de judo' },
  ],
  topColor: CLOTHES,
  bottom: [
    { id: 'bolsillos', label: 'Con bolsillos' }, { id: 'corto', label: 'Pantalón corto' }, { id: 'mallas', label: 'Mallas' },
    { id: 'cargo', label: 'Cargo largo' }, { id: 'jogger', label: 'Jogger' }, { id: 'ciclista', label: 'Ciclista' },
    { id: 'boxeo', label: 'De boxeo' }, { id: 'banador', label: 'Bañador de flores' }, { id: 'camuflaje', label: 'De camuflaje' }, { id: 'rotos', label: 'Vaquero roto' },
    { id: 'campana', label: 'De campana' }, { id: 'baggy', label: 'Vaquero ancho' },
    { id: 'pantalon-chandal', label: 'Chándal de rayas' }, { id: 'piratas', label: 'Piratas' }, { id: 'vaquera', label: 'Minifalda vaquera' },
    { id: 'plisada', label: 'Falda plisada' }, { id: 'volantes', label: 'Falda de volantes' }, { id: 'tul', label: 'Falda de tul' },
    { id: 'padel', label: 'Falda de pádel' }, { id: 'satinada', label: 'Falda satinada' }, { id: 'larga', label: 'Falda larga' },
    { id: 'cruzadas', label: 'Mallas de talle alto' }, { id: 'calentadores', label: 'Con calentadores' }, { id: 'vaquero-corto', label: 'Vaquero corto' },
    { id: 'palazzo', label: 'Pantalón palazzo' }, { id: 'rectos', label: 'Vaquero con vuelta' },
    { id: 'pinzas', label: 'De traje' }, { id: 'pijama', label: 'De pijama' }, { id: 'karate', label: 'De kimono' },
  ],
  bottomColor: CLOTHES,
  shoes: [
    { id: 'clasicas', label: 'Zapatillas' }, { id: 'gruesas', label: 'De suela gorda' }, { id: 'chanclas', label: 'Chanclas de plataforma' },
    { id: 'peludas', label: 'Botas de pelo' }, { id: 'lona', label: 'Botas de lona' }, { id: 'retro', label: 'De correr retro' },
    { id: 'altas', label: 'De baloncesto' }, { id: 'halterofilia', label: 'De halterofilia' }, { id: 'militares', label: 'Botas militares' },
    { id: 'agua', label: 'Botas de agua' }, { id: 'zapatos', label: 'Zapatos de vestir' }, { id: 'zuecos', label: 'Zuecos de goma' },
    { id: 'patines', label: 'Patines' }, { id: 'conejo', label: 'De conejito' },
    { id: 'bailarinas', label: 'Bailarinas' }, { id: 'merceditas', label: 'Merceditas' }, { id: 'tacones', label: 'Tacones' },
    { id: 'alpargatas', label: 'Alpargatas de cuña' }, { id: 'botas-altas', label: 'Botas altas' },
  ],
  shoesColor: CLOTHES,
} as const satisfies Record<string, readonly Option[]>;

export type Trait = keyof typeof OPTIONS;
export type Character = Record<Trait, string>;

export const TRAITS = Object.keys(OPTIONS) as Trait[];

// The character of the opening screen, drawn exactly as it always was.
export const DEFAULT_CHARACTER: Readonly<Character> = {
  skin: 'calido', mood: 'sonrisa', eyes: 'felices', eyeColor: 'negros', brows: 'sin', freckles: 'no', build: 'media', figure: 'recta', height: 'media',
  armInk: 'nada', bodyInk: 'nada', legInk: 'nada', marks: 'nada',
  hair: 'puntas', hairColor: 'castano-oscuro', beard: 'ninguna', glasses: 'ninguna', earrings: 'aros', head: 'nada', headColor: 'granate', item: 'batido',
  top: 'estampada', topColor: 'negro', bottom: 'bolsillos', bottomColor: 'oliva', shoes: 'clasicas', shoesColor: 'negro',
};

const known = (trait: Trait, id: unknown): id is string => (OPTIONS[trait] as readonly Option[]).some((option) => option.id === id);

// The other eye of whoever has one of each colour.
export const ODD_EYE = '#6b3f1f';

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
// Not over a scarf or a turban, which cover the hair on purpose: those are never taken off, nor to sleep.
// Only on the drawings of the app; the character itself and the editor stay as chosen.
export const isChristmas = (now: Date): boolean => now.getMonth() === 11 || (now.getMonth() === 0 && now.getDate() <= 6);
export const isKept = (head: string): boolean => head === 'panuelo' || head === 'turbante';
// In the middle of it, New Year's Eve and New Year's Day: a party hat instead. And the twelve grapes in the hand from
// the morning of the 31st until that night is over, whatever they hold.
export const isNewYear = (now: Date): boolean => (now.getMonth() === 11 && now.getDate() === 31) || (now.getMonth() === 0 && now.getDate() === 1);
const NIGHT = { from: 21, to: 7 } as const;
export const isGrapeTime = (now: Date): boolean => isNewYear(now) && (now.getMonth() === 11 || now.getHours() < NIGHT.to);
// The night itself, that of the fireworks over the plaza: the same hours as its night sky (plaza.ts).
export const isNewYearsNight = (now: Date): boolean => isGrapeTime(now) && (now.getMonth() === 0 || now.getHours() >= NIGHT.from);
export function dressForSeason(character: Character, now = new Date()): Character {
  const head = isKept(character.head) || !isChristmas(now) ? character.head : isNewYear(now) ? 'nochevieja' : 'navidad';
  const item = isGrapeTime(now) ? 'uvas' : character.item;
  return head === character.head && item === character.item ? character : { ...character, head, item };
}

export const NAME_LENGTH = 12;
export const fixName = (raw: unknown): string | undefined =>
  (typeof raw === 'string' && [...raw.replace(/\s+/g, ' ').trim()].slice(0, NAME_LENGTH).join('').trim()) || undefined;
