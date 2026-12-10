// Word lists for the rest games, written for this app (no third-party lists). Source text keeps its accents
// for readability; everything is normalized when the module loads, so games compare plain capitals.

// Capitals without accents or diaeresis, Ñ kept apart from N, anything that is not a letter dropped.
export function normalize(text: string): string {
  return text
    .toUpperCase()
    .replace(/Ñ/g, '\u0000')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/\u0000/g, 'Ñ')
    .replace(/[^A-ZÑ]/g, '');
}

import { AR_STEMS, ER_STEMS, FOUR_LETTER_VOWEL, IR_STEMS, MORE_ANSWERS, MORE_CROSS, MORE_SEARCH, MORE_VALID as MORE_VALID_TEXT, FOUR_LETTER_VOWEL_2, MORE_VALID_2, MORE_VALID_3, AR4_STEMS, ERIR4_STEMS, MORE_ANSWERS_2 } from './words-more';

const words = (text: string): string[] => text.split(/\s+/).filter(Boolean).map(normalize);

// ---- Sopa de letras: gym vocabulary first, then everyday words for variety. ----

export const SEARCH_WORDS: readonly string[] = words(`
  pesas barra disco mancuerna press banca sentadilla remo dominada fondos zancada plancha bíceps tríceps
  hombro pecho espalda pierna glúteo gemelo femoral cuádriceps abdomen core serie repetición descanso rutina
  cardio cinta elíptica bici comba polea máquina jaula agarre carga fuerza potencia sudor toalla botella
  agua proteína batido creatina magnesio calentar estirar movilidad técnica récord marca meta progreso
  energía músculo tendón rodilla codo muñeca tobillo cadera lumbar dorsal trapecio deltoides oblicuo pectoral
  peso kilo gimnasio entreno esfuerzo constancia disciplina salto carrera yoga pilates boxeo natación ciclismo
  atleta medalla trofeo campeón podio
  sol luna mar playa montaña río bosque árbol flor nube lluvia nieve viento tormenta fuego tierra cielo
  estrella planeta cometa casa puerta ventana mesa silla libro papel lápiz reloj camino ciudad pueblo plaza
  puente torre castillo música guitarra piano tambor canción baile fiesta verano otoño invierno primavera
  mañana noche tarde café pan queso tomate naranja manzana plátano fresa limón perro gato caballo tigre león
  zorro ballena delfín águila búho pingüino tortuga conejo ardilla viaje mapa brújula mochila tren avión
  barco coche moto
` + MORE_SEARCH);

// ---- Mini crucigrama: short words that cross well, each with a short clue. ----

const CROSS_SOURCE = `
  pesas|Se levantan en el gimnasio
  barra|Larga, de acero, con discos a los lados
  disco|Se carga a los lados de la barra
  remo|Ejercicio de espalda, o lo que mueve una barca
  serie|Grupo de repeticiones seguidas
  banco|Donde te tumbas para el press
  pecho|Lo trabaja el press banca
  codo|Articulación del brazo
  hombro|Lo trabaja el press militar
  rodilla|Articulación entre muslo y pierna
  cadera|Articulación que mueve el hip thrust
  gemelo|Músculo de la pantorrilla
  glúteo|Músculo del trasero
  sudor|Lo seca la toalla
  toalla|Imprescindible en la bolsa del gimnasio
  agua|Bébela entre series
  polea|Máquina de cable y peso
  comba|Cuerda para saltar
  cardio|Ejercicio para el corazón
  fuerza|Capacidad de mover mucho peso
  meta|Objetivo que persigues
  récord|Tu mejor marca
  marca|Tiempo o peso conseguido
  kilo|Mil gramos
  dieta|Lo que comes habitualmente
  avena|Cereal del desayuno de muchos atletas
  huevo|Proteína clásica de la gallina
  atún|Pescado en lata con mucha proteína
  arroz|Grano blanco, base de la paella
  pollo|Carne de ave muy de gimnasio
  batido|Bebida de proteína
  salto|Lo haces con la comba
  carrera|Se hace corriendo
  yoga|Posturas y respiración
  boxeo|Deporte de guantes
  atleta|Persona que hace deporte
  medalla|Premio de un podio
  podio|Lugar de los tres mejores
  trofeo|Copa del ganador
  sol|Estrella que nos da luz
  luna|Satélite de la Tierra
  mar|Agua salada inmensa
  río|Corriente de agua dulce
  playa|Arena junto al mar
  nube|Flota en el cielo
  lluvia|Agua que cae del cielo
  nieve|Lluvia helada y blanca
  viento|Aire en movimiento
  fuego|Arde y calienta
  cielo|Allí están las nubes
  árbol|Tiene tronco y ramas
  flor|La rosa es una
  hoja|Cae del árbol en otoño
  casa|Donde vives
  mesa|Mueble para comer
  silla|Mueble para sentarse
  libro|Tiene páginas
  papel|Se escribe en él
  lápiz|Escribe y se borra
  reloj|Marca la hora
  puerta|Se abre para entrar
  plaza|Espacio abierto en la ciudad
  puente|Cruza un río
  torre|Construcción alta
  piano|Instrumento de teclas
  tambor|Instrumento que se golpea
  baile|Se hace con música
  fiesta|Celebración
  verano|Estación del calor
  otoño|Estación de las hojas caídas
  noche|Cuando sale la luna
  tarde|Entre mediodía y noche
  café|Bebida que despierta
  pan|Se hace con harina
  queso|Se hace con leche
  tomate|Fruto rojo de la ensalada
  naranja|Fruta y color
  manzana|Fruta de Blancanieves
  fresa|Fruta roja con semillas fuera
  limón|Fruta ácida y amarilla
  uva|Fruta del vino
  pera|Fruta con forma de bombilla
  perro|Mejor amigo del hombre
  gato|Animal que maúlla
  tigre|Felino a rayas
  león|Rey de la selva
  zorro|Animal astuto de cola roja
  oso|Animal que hiberna
  lobo|Aúlla a la luna
  pato|Hace cua cua
  rana|Salta y croa
  búho|Ave nocturna sabia
  tortuga|Lleva su casa a cuestas
  conejo|Orejas largas, come zanahorias
  ratón|Lo persigue el gato
  delfín|Mamífero marino muy listo
  ballena|El animal más grande del mar
  tren|Va por vías
  avión|Vuela con pasajeros
  barco|Navega
  coche|Tiene cuatro ruedas
  moto|Tiene dos ruedas y motor
  mapa|Dibujo de un territorio
  viaje|Ir de un sitio a otro
  maleta|Se lleva en un viaje
  isla|Tierra rodeada de agua
  lago|Agua quieta rodeada de tierra
  monte|Elevación del terreno
  valle|Entre montañas
  selva|Bosque tropical
  arena|Hay mucha en la playa
  ola|Se forma en el mar
  rosa|Flor con espinas
  oro|Metal dorado de la primera medalla
  plata|Segunda medalla
  hierro|Metal de las pesas
  acero|Aleación del hierro muy dura
  sal|Condimento blanco
  azúcar|Endulza el café
  miel|La hacen las abejas
  leche|Bebida blanca de la vaca
  sopa|Plato caliente con cuchara
  pasta|Macarrones o espaguetis
  pizza|Plato italiano redondo
  ojo|Órgano de la vista
  oreja|Órgano del oído
  nariz|Órgano del olfato
  boca|Sirve para comer y hablar
  mano|Tiene cinco dedos
  dedo|Hay cinco en cada mano
  pie|Está al final de la pierna
  brazo|Del hombro a la mano
  pierna|Sirve para caminar
  espalda|Parte de atrás del tronco
  diente|Sirve para morder
  pelo|Crece en la cabeza
  amigo|Persona querida
  madre|Te dio la vida
  padre|Progenitor
  hermano|Hijo de tus padres
  rey|Lleva corona
  reina|Esposa del rey
  música|Arte de los sonidos
  canción|Música con letra
  radio|Aparato que emite música y noticias
  cine|Lugar para ver películas
  teatro|Lugar de obras y actores
  museo|Lugar con obras de arte
  hotel|Alojamiento en un viaje
  calle|Vía de la ciudad
  ciudad|Población grande
  pueblo|Población pequeña
  tierra|Planeta donde vivimos
  estrella|Brilla de noche
  cometa|Juguete que vuela con el viento
  idea|Se te ocurre
  sueño|Lo tienes al dormir
  risa|Expresión de alegría
  nota|Do, re, mi…
  letra|A, be, ce…
  número|Uno, dos, tres…
  color|Rojo, azul o verde
  rojo|Color de la sangre
  verde|Color de la hierba
  azul|Color del cielo
  negro|Color de la noche
`;

export const CROSS_ENTRIES: readonly { word: string; clue: string }[] = `${CROSS_SOURCE.trim()}\n${MORE_CROSS.trim()}`.split('\n').map((line) => {
  const [word, clue] = line.split('|');
  return { word: normalize(word), clue: clue.trim() };
});

// ---- Palabra oculta: answers are common words; any guess must be in VALID_5. ----

export const ANSWERS_5: readonly string[] = words(`
  acero actor aguja aleta altar amigo ancho ángel ánimo apodo árbol arena armar aroma arroz asado atlas avena
  avión ayuda baile balón banco barco barra batir beber bello besos bicho blusa bolsa bomba borde botas brazo
  brisa broma bueno burro cable cabra calle calma calor campo canal canto carga carne carro carta casco causa
  cebra cerca cerdo cesta chico cielo circo claro clave clima cobre coche codos color comba coral corte costa
  crema cruce cuero culpa curva datos dedos dieta disco dolor dorso ducha dulce duque enero entre error esquí
  etapa éxito falda falso farol favor fecha feria fibra firma flaco flota fondo forma fresa frito fruta fuego
  fuera gafas gallo ganar ganso gasto gatos genio gente girar globo golpe gordo gorra gotas grado grano grasa
  grave grifo grupo guapo gusto haber hacha harto hielo higos hogar hojas hongo horno hotel hueso huevo humor
  ideal ideas igual islas jabón jamón jarra jaula joven juego jugar junio junto justo labio lados lagos lápiz
  largo latón leche lento letra libre libro limón línea listo llama llano llave lleno lugar luces madre magia
  mango manos manta marca marzo mayor media medir melón menta mesas metro miedo mismo monte moral motor mundo
  museo muslo nadar nariz naves negro nieve niños noche norte novio nubes nuevo nunca obras ocaso olivo ollas
  ondas orden oreja oruga ostra otoño padre pagar palco palma panel papel pared parte paseo pasta patio patos
  pausa peine perla perro pesas piano picar pieza pilar pinta piñas pista plano plato playa plaza pluma pobre
  polea pollo potro prado primo prisa punto puños queso radio ramas rango ratón razón reina reloj remar risas
  ritmo roble rosas rueda ruido rumbo saber salsa salto salud secar selva señal serie siglo silla sobre socio
  solar sonar suave sudor suelo sueño sumar tabla talla tarde tarta techo temas tigre timón tinta tomar torre
  torta traje tramo trigo trozo turno unido usado vacío valle vapor vasos velas venta verde verso viaje viejo
  vista vivir volar vuelo yates yemas zorro zumos
` + MORE_ANSWERS + MORE_ANSWERS_2);

const EXTRA_VALID = words(`
  casas mesas cosas vacas patas tazas copas sopas ranas pipas lunas dunas focas bocas rocas motos fotos dados
  toros pelos lobos cajas camas canas cañas capas caras cimas colas cunas dardo gomas filas latas lanas limas
  minas notas nudos pasos pesos picos pilas pinos pisos ratas rayos ramos redes rimas ropas salas setas sogas
  tapas tiras tubos vinos votos zonas
  comer comes comen beber beben bebes vivir viven vives subir suben subes salir salen sales abrir abren abres
  canta cante hablo habla hable mirar miran miras lavar lavan salta salte nadan nadas corre corro tomas toman
  pasar pasan pasas lleva llevo lleve dejar dejan dejas tirar tiran echar echan sacar sacan hacer haces hacen
  poner pones ponen venir viene tener tiene tengo quiso poder puede puedo decir dices dicen sabes saben llega
  llego juega pedir pides piden mover mueve muevo vuela romper rompe rompo coger coges cogen coser toser traer
  traes traen trajo caída reñir ganas gana
`).filter((word) => word.length === 5);

const MORE_VALID = words(`
  altos altas bajos bajas calvo calva corto larga ricos ricas sanos sanas sucio lenta flojo firme final total
  legal vital fatal bravo ciego sordo lista pleno rojos rojas negra pardo tibio fríos frías
  cinco trece siete nueve doble abajo antes luego ahora donde mucho pocos menos tanto basta adiós
  abeja acera álamo álbum aldea algas almas ancla arcos artes asilo atajo audio aulas autor aviso bahía balde
  banda barba barro bases botón bolas bolos botes brasa bruja buzón canoa cerco cerro cifra cinta citas clase
  clavo corro credo cueva cuota damas dátil deber desde diosa domar dosis drama dudas enano envío época faros
  ficha fiera finca fleco focos folio forro fosos freno fugas funda galas gamba garra gases gemas gorro guion
  guías habas hadas hebra helar hiena hilos himno honor horas hoyos humos impar indio jefes judía jugos junco
  junta lazos lecho lemas lente leona leyes ligas lirio litro llaga local logro loros lotes lucha malla manto
  mapas mares masas mates mazos medio menor mente metas migas milla mitad molde monos moras mosca motas móvil
  muela mujer mulas muros nabos natas nidos nivel noble nuera oasis obrar odiar oliva ópera osado oveja pacto
  pagos palas palos pares pavos penas peras pizza plata poema poeta polvo porra poste presa prima prosa pulga
  pulpo pumas puros queja rasgo regla reino renta resto reyes rifas riego riñón robot rodar rollo ronda rubio
  ruina sabio sacos salón santo sauce sauna sedas sello sidra signo sitio sobra sofás soles sonda suela suero
  susto tacos talón tarea tecla telas temor tenis termo tesis tocar todos tomos tonos toque tordo trato trapo
  tribu truco unión urbes usual vagos valor varas veces veloz venas venda verbo vidas vigor virus visor voces
  yerno zanja zueco
  ácido actuó agrio aguas aires alaba alado alambre alzar amaba amado amor andar anexo anillo anual apoyo
  apto aquel árabe arcén arder arduo argot arpón arroyo asado asilo asno astro atado atrás audaz aullar
  avaro azote bache bajar balsa barco bebida besar bingo bizco bocas bodas bollo bombo borla bravo brote
  bucle bulto cacao cadena caído calar calvo canje caoba carey caspa catar caudal cazar cedro ceder celda
  cenar cenit cerco chapa charla chico chile chino chiste cieno cirio cisne claro cobra cofre cojín cólera
  combo cómic conde corral crear creer crisis cubo cubrir cuajo cuñas curar daños dañar dátil debut dejar
  denso deseo diana dicha dique dirá divan dogma donar dosel dotar ducto dueño duelo durar ebrio ecuador
  efecto elfos elegir elite emoji enojo envase equis estar estos falla fallo fango fauna feliz fiado fijar
  filón final finos flaco fluir forjar frase freír frío fumar furia gaita galgo ganso garza gasto gemir
  girar golfo gozar grabar grado gramo grúa guiño gusano hábil habla hacia halar hallar helio herir
  héroe hervir hielo hilar hondo hueco huida hurto icono ídolo iglú imagen India inglés ira jabalí
  jarra jerga jinete jugo juicio julio jurar labor lacio lamer lanza lápida latir laurel lavar lazo
  legar lejos lento lepra lerdo leído libra licor lidia ligar limbo limar lindo lirón llano lloro lobos
  lomo losas lucir lunar macho madera mafia magro malva mamar mamut manar manía marea mareo matiz mayor
  mecha medir mejor mella menú mermo mesón metal miope mirar mismo mixto modal moler monja mono morir
  mover mudar muela mullir multa nacer nadie nadar nardo necio negar nevar nieto ninfa nobel nogal
  normal noveno nuevo ocupa ocupar oeste ojera oler olivo opaco optar orden órgano orgía oruga otear
  pacer padre pagar pajar palco panza papas parar parche pardo parir pasmo patín pausa pavor pecar
  pecho pegar peine pelar penal pensó perla pesar pescar piano picor pilar pinza pique pirata
  pisar pitar pizca placa plaga planta pleno pliegue plomo poder podar podio pomos ponche porche posar
  potro pozos prado preso prever prima probar prole pudor pugna pulir pulso puñal purga quema quedo
  queja quizá rabia rabos radar rajar rampa rapar raspa rayar razón recio regar regio reloj remos reñir
  retar reto rezar rico riego rifle rigor rival rizar robar rocío rodeo rogar rosca roto rozar rubor rugir
  rumor rural sabor sacro sagaz salar salvo sanar sarna secar sedal segar selva senda señor serio servir
  sexto sidra siena silbo sismo sobar solar soler solos sopla sorbo sordo sosía suave subir sucio
  sudar sueco suela sufrir suizo sumar sumo surco tabaco tacón tajar talar tallo tanga tapar tapón
  tardar tasar tejer tejón telón temer tenaz tener tenue terco tibio tieso tilde tímido tinte tirar
  tocar tomar tonto tosco trago tramo trapo trazo trepa tribu tripa triste trono trufa tumba turbio
  turno ubicar ufano untar uñero urnas usado usual vagar vaivén valer valla vaina vasco vasto vejez
  velar velero vello vendo vengo verbo verja vestir vetar viaje vicio video viga viola virar visto viudo
  vocal volcó voraz yegua yerba yesca zafar zarpa zorra zurdo
`).filter((word) => word.length === 5);

// Derived forms: plurals of 4-letter words ending in a vowel, and present/infinitive forms of regular verbs.
const PLURALS = words(FOUR_LETTER_VOWEL + FOUR_LETTER_VOWEL_2).filter((word) => word.length === 4).map((word) => `${word}S`);
const forms = (stems: string, endings: string[]): string[] =>
  words(stems).flatMap((stem) => endings.map((ending) => stem + ending)).filter((word) => word.length === 5);
// Stems ending in c, g or z change spelling before e (-ar: pague) or a (-er/-ir: coja), so those forms are left out.
const SPELLING_CHANGE = /[CGZ]$/;
const VERB_FORMS = [
  ...forms(AR_STEMS, ['AS', 'AN', 'AR']),
  ...forms(words(AR_STEMS).filter((stem) => !SPELLING_CHANGE.test(stem)).join(' '), ['ES', 'EN']),
  ...forms(ER_STEMS, ['ES', 'EN', 'ER']),
  ...forms(IR_STEMS, ['ES', 'EN', 'IR']),
  ...forms(words(ER_STEMS + ' ' + IR_STEMS).filter((stem) => !SPELLING_CHANGE.test(stem)).join(' '), ['AS', 'AN']),
  ...forms(AR4_STEMS + ERIR4_STEMS, ['O', 'A', 'E']),
];

export const VALID_5: ReadonlySet<string> = new Set([
  ...ANSWERS_5, ...EXTRA_VALID, ...MORE_VALID, ...words(MORE_VALID_TEXT + MORE_VALID_2 + MORE_VALID_3).filter((word) => word.length === 5), ...PLURALS, ...VERB_FORMS,
]);
