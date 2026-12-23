# Mi biblioteca: diseño

Diario de lectura con aspecto editorial: una biblioteca digital donde guardar libros, opiniones y frases, y consultar
el historial lector. Vive en `biblioteca/`, dentro de este repo, como Gimchop y Mis Viajes.

## Decisiones

| Tema | Decisión | Por qué |
|---|---|---|
| Dónde vive | App nueva en este repo (Vite + TypeScript, sin framework) | Reutiliza la publicación y `shared/` |
| Independiente | No comparte datos, cuenta ni código con Gimchop o Mis Viajes | Cada app va por su lado |
| Datos | Solo en el navegador (IndexedDB) y copia de seguridad en un archivo. Sin base de datos ni cuenta, por ahora | Abre al instante y funciona sin conexión |
| Sinopsis | Siempre en español: catálogo, traducción (MyMemory) o Wikipedia | Muchas solo están en inglés o faltan. De Wikipedia, solo el primer párrafo del argumento, para no contar el final |
| Catálogo | Open Library | Sin clave y con ediciones en español. Google Books sin clave tiene cuota 0 (429) |

Limitación conocida: los libros no se ven en otro dispositivo si no se lleva la copia. Si más adelante hace falta, la
app tendrá su propia base de datos, no la de otra.

## Datos

Tres tablas de filas pequeñas, cada una con `id`, `updatedAt` y `deleted`:

- **Book**, lo general: título, autor, género, año de publicación, sinopsis, portada del catálogo, origen.
- **Entry**, lo personal (mismo `id` que el libro): estado (`none`, `want`, `reading`, `read`), año de lectura,
  valoración, reseña, favorito manual, portada propia, posición en «Quiero leer», color de fondo.
- **Quote**: frase, nota y página, con `bookId`.

Reglas:

- **Sin duplicados.** Un libro del catálogo tiene un `id` fijo (`ol-OL278437W`); además se compara título + autor
  normalizados antes de crear cualquier libro, también a mano.
- **Favorito** = marca manual si la hay; si no, `rating === 5`. Al dejar de tener 5 estrellas sale solo, salvo que se
  hubiera marcado a mano.
- **La portada propia** va en Entry, así que actualizar los datos del libro nunca la toca. Las imágenes subidas se
  reducen (600 px, WebP) y se guardan aparte.
- **Dos pestañas** abiertas a la vez se mezclan fila a fila; gana la más reciente.
- **Al cerrar** justo después de un cambio, lo que aún no esté guardado queda anotado y se recupera al volver.

## Secciones

Inicio · Biblioteca · Leídos · Quiero leer · Mis favoritos · Estadísticas, siempre visibles: menú lateral en
ordenador, barra inferior en móvil. Además: ficha del libro (`#/libro/<id>`), donde
están sus frases; todas juntas, en Leídos → Frases (`#/leidos/frases`). «Leyendo» es un estado del libro que se ve en Inicio, no una sección.

## Búsqueda

El catálogo solo entiende palabras enteras, así que se le pregunta dos veces a la vez: lo escrito tal cual y con la
última palabra como principio (`queriesFor`), desde tres letras. Se ordena por parecido y por lo leído que es cada libro. Mientras responde, salen al instante los libros propios que coinciden.

Los filtros de Biblioteca (género, autor, año de publicación, valoración de los lectores y orden) recorren el catálogo
entero, con o sin nada escrito: libros con edición en español, los más leídos primero y de 48 en 48 (`browseCatalog`).
El mínimo de estrellas se aplica aquí porque el catálogo tarda más de diez segundos en hacerlo. No hay filtro de
estado: es algo de mis libros, no del catálogo.

## No sé qué leer

Desde un botón de Biblioteca se abre una ventana: tres preguntas (qué apetece, cuánto tiempo, qué época) y un solo libro del
catálogo, conocido, con portada y buenas opiniones, que no esté ya en mis listas. Si hay menos de cinco, se suelta
primero la época y luego la extensión, y se dice. Los temas de cada respuesta (`data/recommend.ts`) se eligieron
mirando lo que contesta el catálogo; «que me haga llorar» y «parecido a otro» se descartaron porque salían mal.

## Diseño visual

De la referencia (MARGIN): papel crema, líneas finas marrones, arcos y los colores del logo. Sin dibujos: las pantallas
vacías llevan solo texto (los grabados azules se quitaron el 23-12-2026).

- **Tipos:** Raleway para todo; los títulos, en seminegrita. Cormorant Garamond se quitó porque no convencía.
- **Color:** papel `#F2EBDF`, tinta `#2B2521`, marrones para texto secundario y líneas. Del logo salen el marrón
  `#5B4337` (botones principales, arco del menú, avisos) y el rosa `#DBA8A3`, que hace de rotulador: marca lo activo y
  las palabras destacadas. En el cuestionario «No sé qué leer» las
  respuestas son una pila de libros en esos tonos, sobre papel: caen sobre la balda y se saca el que se elige.
- **Menú:** un arco rosa por sección, el de la actual en la madera de la estantería, sin nada entre ellos, con iconos de línea.
- **Botones:** el principal marrón y los demás rosas.
- **Fondos:** cada libro tiene un pastel detrás de la portada, el mismo en su ficha y en Mis favoritos. Sale de su
  título y se cambia con la paleta (ocho colores en `data/tones.ts`, todos pastel).
- **Baldas:** las portadas se apoyan en una línea fina continua, con título y autor debajo.
- **Libros sin portada:** tapa de tela en tono apagado con título y autor, nunca un hueco gris.
- **Inicio** es una estantería de nogal oscuro con veta (`wood-*.webp`, dibujada por código), con la placa del año en la misma madera. Encima, el libro que se está leyendo; en las baldas, Quiero leer (de
  frente), Leídos (de lomo, solo los del año en curso, todos) y Mis favoritos (de frente). Quiero leer y favoritos
  enseñan 8 libros pequeños: dos baldas de cuatro como mucho. Las cifras están en Estadísticas.
- **Lomos:** no hay catálogo de lomos reales, así que cada uno se dibuja con los colores del borde izquierdo de su
  portada, y el título en un color de la propia cubierta que se lea bien. Sin portada, tela con su título.
- **Estadísticas:** cada año es una pila de libros. Un solo color y sin valoración media.
- **Entrada:** al abrir la app en Inicio, los tres libros del logo caen sobre su balda, el último se inclina y la lámina rosa
  sube (1,9 s; `ui/entrance.ts`). Un toque la acelera y una tecla la quita. Se probaron antes una estantería que se aparta y un
  libro que pasa páginas.
- **Movimiento:** la portada viaja de la balda a la ficha; el resto, respuestas cortas. Nada con teclado ni con
  «reducir movimiento».
