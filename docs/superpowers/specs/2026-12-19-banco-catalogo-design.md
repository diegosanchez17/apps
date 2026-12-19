# Banco de ejercicios: buscador y «Tus ejercicios»

Fecha: 2026-12-19 · Tamaño: cambio acotado a una pantalla (`gym/bank-browser.ts` y su CSS).

## Por qué

El banco se usa sobre todo para **buscar un ejercicio concreto y ver su técnica**. Hoy es un listado de 641 filas casi
idénticas: el mapa muscular de las miniaturas sale igual en todo un grupo (ruido, no información), la cabecera pesa
(título, buscador, chips cortados y contador) y las fotos de cada ejercicio no se aprovechan.

## Objetivos

- Llegar a la técnica de un ejercicio propio con un toque, sin escribir.
- Que el buscador sea lo primero y que los resultados se reconozcan por la foto.
- Explorar por grupo sin tener que pasar por un muro de filas.

**Fuera del alcance:** la ficha del ejercicio (fotos, mapa, técnica), el selector de ejercicios al editar una rutina
(comparte `bank-rows.ts`, que se mantiene tal cual) y los datos del banco.

**Sería un fracaso si:** buscar uno concreto cuesta más que ahora; la lista descarga cientos de fotos de golpe; o sin
conexión aparecen huecos grises.

## Enfoques considerados

- **A. Buscador + «Tus ejercicios» + grupos (elegido).** Lo que buscas casi siempre está a un toque y las fotos solo se
  cargan en lo que se ve. A cambio, hay que guardar en el dispositivo los ejercicios vistos hace poco.
- **B. Solo buscador y grupos.** Más sencillo, pero para tus ejercicios hay que seguir escribiendo o navegando.
- **C. Catálogo primero (grupos a pantalla completa, lupa en la cabecera).** Descartado: va contra el uso principal.

Para «Tus ejercicios» se eligió el **carrusel de fotos** frente a una lista corta (maqueta en `.superpowers/brainstorm`).

## Diseño

**Portada** (sin búsqueda y sin grupo elegido), de arriba abajo:

1. Cabecera: «Banco de ejercicios» y «Listo». Sin contador aparte: el placeholder del buscador dice «Buscar entre 641
   ejercicios».
2. Buscador. No coge el foco al abrir, porque el teclado taparía el carrusel.
3. **Tus ejercicios**, un carrusel horizontal de tarjetas (~104 px de ancho, foto 4:3, punto del color del grupo y
   nombre en dos líneas como máximo). La etiqueta de la derecha es el nombre de la rutina activa.
   - Orden: primero los últimos que has abierto en el banco (el más reciente delante) y luego el resto de ejercicios con
     `bankId` de la rutina activa, sin repetir y con un tope de unos 12.
   - Si no hay rutina activa ni vistos, la sección no aparece.
   - Al tocar una tarjeta se abre la ficha, como una fila.
4. **Por grupo**: rejilla de 2 columnas, una tarjeta por grupo de `BANK_GROUPS` con el fondo tintado del color del
   grupo, el nombre, el número de ejercicios y una silueta pequeña con la zona del grupo resaltada (con `muscle-map.ts`).

**Buscando** (hay texto): la portada se sustituye por «N resultados» y filas con foto (56 px), el nombre con el texto
buscado resaltado y «Equipo · Grupo». Se mantiene el orden actual (exacto, empieza por, contiene). La ✕ del buscador
vacía el texto y vuelve a la portada.

**Dentro de un grupo:**
- Cabecera con flecha atrás y el nombre del grupo, pintada con su color.
- Buscador «Buscar en <grupo>».
- Chips de equipo: «Todos» y solo los equipos que tiene ese grupo, con su número.
- Filas con foto y «Equipo · músculo principal».
- La flecha atrás vuelve a la portada y recupera su scroll.

Si se abre desde la ficha de un ejercicio (`start`), se entra en el grupo de ese ejercicio, en su fila, y la flecha
vuelve a la ficha, como hoy.

**Fotos:**
- Se usa la primera foto (`/0.jpg` de la misma base que la ficha) y se carga perezosamente con el
  IntersectionObserver que ya existe.
- Si la foto falla (sin conexión y sin caché), su hueco muestra el mapa muscular (`muscleThumbSvg`).

**Vistos hace poco:**
- Al abrir una ficha desde el banco, su id se pone el primero de una lista en `localStorage` (máximo unos 12).
- La clave lleva el prefijo por cuenta `apps:u:<usuario>:` que ya usa `account.ts`, para que se borre al cerrar sesión y no se mezclen
  cuentas.

**Movimiento:** se mantiene la transición lateral entre lista y ficha. Pasar de la portada a un grupo usa la misma
transición. Pasar de la portada a resultados es un cambio inmediato, sin animación, porque se escribe a la vez. Se
respeta `prefersReducedMotion`.

## A criterio de quien lo construya

Tamaños y espaciados exactos dentro del sistema de `gym.css`, el dibujo exacto de la silueta de las tarjetas, el tope
exacto del carrusel y cómo partir `bank-browser.ts` si crece demasiado. Tests unitarios para el orden de «Tus
ejercicios» y para la lista de vistos (sin duplicados, con tope y por cuenta).

## Ampliación (2026-12-19): el selector de ejercicios de las rutinas

El selector de `gym/exercise-sheet.ts` («Añadir ejercicios» / «Cambiar ejercicio») pasa a la misma estructura que el
banco. Se eligió esto frente a cambiar solo el aspecto (menos riesgo, pero seguía siendo un listado largo).

- **Portada.** Buscador «Buscar o crear», carrusel «Tus ejercicios» (mismo orden que en el banco) y rejilla de grupos
  con una tarjeta más al final, «Personalizados», con el icono de la mancuerna.
  - Al añadir, tocar una tarjeta del carrusel la marca o desmarca, con un ✓ sobre la foto.
  - Al cambiar, la elige directamente.
  - Las que ya están en el día salen en gris y no se pueden tocar.
- **Grupo.** Flecha atrás a la portada, «Buscar en <grupo>», chips de equipo y filas con foto, círculo de marcar y (i).
  «Personalizados» lista los propios con «Renombrar» y «Ocultar», sin chips.
- **Búsqueda.** Desde la portada busca en banco y personalizados; dentro de un grupo, solo en él. Se mantienen
  «Parecido», «Crear "…"» y Enter para elegir.
- **Se mantienen.** La selección entre vistas y la barra «Añadir N ejercicios»; la vista de series, repeticiones y
  descanso; el aviso al cambiar con series apuntadas; la ✕ «Salir sin guardar»; la ficha (i) con «Añadir a la selección».
- Abrir la ficha (i) desde el selector también cuenta como «visto hace poco».
- Las piezas que repiten los dos (carrusel, rejilla, resaltado de la búsqueda, chips de equipo) se sacan a
  `gym/bank-views.ts`.
