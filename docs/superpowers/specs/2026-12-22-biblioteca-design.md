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
  valoración, reseña, favorito manual, portada propia, posición en «Quiero leer».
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
están sus frases. «Leyendo» es un estado del libro que se ve en Inicio, no una sección.

## Diseño visual

De la referencia (MARGIN): papel crema, líneas finas marrones, arcos, grabados en tinta azul y rotulador ocre.

- **Tipos:** Cormorant Garamond (títulos, libros, frases) y Raleway (textos, botones, menús).
- **Color:** papel `#F2EBDF`, tinta `#2B2521`, marrones para texto secundario y líneas. El ocre `#D8B561` es un
  rotulador: marca lo activo y las palabras destacadas. El azul solo aparece en los grabados.
- **Baldas:** las portadas se apoyan en una línea fina continua, con título y autor debajo.
- **Libros sin portada:** tapa de tela en tono apagado con título y autor, nunca un hueco gris.
- **Inicio** es una estantería de madera clara. Encima, el libro que se está leyendo; en las baldas, Quiero leer (de
  frente), Leídos (de lomo, con una tarjeta por año) y Mis favoritos (de frente). Las cifras están en Estadísticas.
- **Lomos:** no hay catálogo de lomos reales, así que cada uno se dibuja con los colores del borde izquierdo de su
  portada, y el título en un color de la propia cubierta que se lea bien. Sin portada, tela con su título.
- **Estadísticas:** cada año es una pila de libros. Un solo color y sin valoración media.
- **Movimiento:** la portada viaja de la balda a la ficha; el resto, respuestas cortas. Nada con teclado ni con
  «reducir movimiento».
