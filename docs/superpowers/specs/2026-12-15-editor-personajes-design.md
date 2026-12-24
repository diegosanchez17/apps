# Editor de personajes — diseño (aprobado el 2026-12-15)

## Por qué
El menú lateral y la intro muestran siempre al mismo chico con un batido. La idea es que cada persona que use la app tenga su propio personaje. Lo que tiene que sentir al terminar es **«ese soy yo»**: manda el parecido, no el coleccionismo.

## Objetivos, no objetivos y anti-objetivos
- **Objetivos**
  - Crear un personaje que se parezca a quien usa la app, con todo gratis desde el primer día.
  - Que salga en el menú lateral y en la intro completa.
  - Que el chico actual siga existiendo y se pueda recrear tal cual.
- **No objetivos (por ahora)**
  - Ropa de pago en la Tienda, varios personajes por móvil, compartirlo como imagen, cuentas o sincronización.
- **Anti-objetivos**
  - Que dos opciones se pisen o dejen huecos: una combinación fea rompe el «ese soy yo».
  - Que la intro tarde más en arrancar o enseñe un instante al chico de siempre antes que al tuyo.
  - Preguntar el género, o repartir peinados y ropa por género. Todo está disponible para todos.

## Cómo es hoy
- El personaje es un SVG por capas, repetido en dos sitios: la intro (`gym/index.html`, `#splash`) y el menú lateral (`gym/drawer.ts`).
- La intro es HTML y CSS puros que se pintan antes de que cargue la app. Tiene varias poses: tranquilo con un brazo colgando y otro con el batido, mirando arriba, asustado con los dos brazos en alto y una mano que asoma bajo la pesa.
- Los datos viven en `localStorage`, en cada móvil. `GymData` (`apps:gym`) entra en la copia de seguridad y pasa siempre por `migrate()`. Los ajustes (`apps:gym-settings`) no entran en la copia.
- `index.html` ya lee `localStorage` antes del primer pintado, para aplicar el tema.

## Enfoques
**El dibujo**
- **Ampliar el dibujo actual con piezas nuevas del mismo estilo (elegido).** Encaja con la intro y sus animaciones. A cambio, hay que dibujar todas las piezas.
- Una librería de avatares: más rápida, pero rompe el estilo y no encaja con las poses de la intro.
- Generarlo desde una foto: obligaría a enviar caras a un servicio externo.

**La intro**
- **Guardar ya dibujadas las piezas de la intro (elegido).** Al cambiar el personaje, la app dibuja sus piezas y las guarda en `localStorage`; un script mínimo en `index.html` las coloca antes del primer pintado. El código de dibujo está en un solo sitio y el arranque no carga nada más.
- Meter todo el código de dibujo dentro de `index.html`: más peso en cada arranque y código duplicado.
- Esperar a que cargue la app: se vería un hueco o al chico de siempre durante un instante.

## El personaje
Es un objeto pequeño con un identificador por opción, sin texto libre ni imágenes. Va en `GymData.character`, que es opcional: si falta, la persona no ha creado el suyo.

| Grupo | Opciones |
|---|---|
| Cara | 10 tonos de piel. Ojos: felices (cerrados, como ahora), redondos, almendrados, rasgados, grandes, con pestañas. 5 colores de ojos. Cejas: finas, normales, gruesas, sin cejas. Pecas sí o no. |
| Cuerpo | Complexión: delgada, media (la actual), ancha. |
| Pelo | 16: puntas (el actual), rapado, calvo, corto, con raya, tupé, rizado corto, rizado largo, afro, media melena, melena lisa, melena ondulada, coleta, moño, trenzas, rastas. 10 colores: negro, castaño oscuro, castaño, castaño claro, rubio, pelirrojo, canoso, blanco, rosa, azul. |
| Barba | Ninguna, de tres días, bigote, perilla, corta, larga. Del color del pelo. |
| Extras | Gafas: ninguna, redondas, cuadradas, de sol. Pendientes: ninguno, aros (los actuales), botón. Cabeza: nada, gorra, cinta, pañuelo. Color del accesorio de cabeza. |
| Ropa | Arriba: sudadera con el estampado actual, sudadera lisa, camiseta, tirantes, top. Abajo: pantalón con bolsillos (el actual), pantalón corto, mallas. 10 colores para cada parte. |

**Valores por defecto:** los del chico actual. Dibujado con ellos, el resultado debe ser idéntico al de hoy. Eso incluye ojos «felices» y «sin cejas», porque hoy solo tiene cejas en el susto.

**Reglas entre piezas**
- Con gorra o cinta, los peinados voluminosos se dibujan en una versión recogida por arriba. Cada peinado indica qué parte queda visible.
- El pañuelo cubre el pelo, las orejas y los pendientes. El peinado elegido se conserva para cuando se quite.
- Las mangas dependen de la prenda: largas con sudadera, cortas con camiseta y brazo desnudo con tirantes o top. Vale para todas las poses, incluida la mano que asoma bajo la pesa.
- El estampado solo existe en la sudadera que lo lleva, que es negra y no cambia de color.
- Las cejas van del color del pelo. En el susto siempre hay cejas levantadas, porque son parte de la expresión: las tuyas, o las oscuras de hoy si elegiste «sin cejas».
- Ningún peinado es más ancho que el hueco entre los brazos en alto del susto. Si el peinado es alto, el «!» de la intro sube para no pisarlo.
- Las zapatillas, los calcetines y el batido no se editan.

## La pantalla
Es una pantalla completa que sube desde abajo, como los juegos.

```
╭─────────────────────────────╮
│ ‹      Tu personaje    Listo│
│         (personaje)       ⚄ │
│ Cara  Pelo  Barba  Extras  Ropa
│ ┌────┐ ┌────┐ ┌────┐ ┌────┐ │
│ └────┘ └────┘ └────┘ └────┘ │
│ Color  ● ● ● ● ● ● ● ● ● ●  │
╰─────────────────────────────╯
```

- **Arriba, siempre fijo:** la cabecera, el personaje y las pestañas. Solo se desplazan las opciones. El fondo del personaje es el rojo de la marca (`--brand`).
- **Encuadre:** de cuerpo entero en «Ropa» y de cintura para arriba en las demás pestañas, con una transición entre ambos. La complexión va en «Cara», en una sección «Cuerpo».
- **Miniaturas:** cada opción enseña a tu propio personaje con esa pieza puesta, encuadrado en la parte que cambia. Los colores son círculos.
- **Al elegir:** el cambio se ve al momento, con un rebote corto del personaje. Con movimiento reducido, sin rebote.
- **Al azar (⚄):** cambia todo salvo el tono de piel y la complexión, y ofrece «Deshacer».
- **Guardado:** cada cambio se guarda al momento. «Listo», la flecha y Escape cierran. Abrir y cerrar sin tocar nada no crea un personaje.
- **Volver al original:** quitado el 2026-12-24 a petición del usuario; queda «Deshacer».
- **Fondo (2026-12-24):** detrás del Minimi está siempre su casa, en todas las pestañas, y se acerca con él. Sobre el rojo de antes no se distinguía la ropa roja.
- **Accesibilidad:** pestañas y opciones manejables con teclado, cada opción con su nombre («Pelo: afro»), los colores con nombre y zonas de toque de 44 px como mínimo.

## Dónde sale
- **Menú lateral:** el personaje de la tarjeta se convierte en un botón que abre el editor. Si aún no hay personaje propio, se ve al chico actual y un «Crea tu personaje» en la tarjeta.
- **Ajustes:** una fila «Tu personaje» en «Apariencia», con su miniatura.
- **Intro:** la misma historia y los mismos tiempos, con tu personaje en todas las poses. Las expresiones de tranquilo, de mirar arriba y de susto se mantienen, con tus ojos (color y pestañas), cejas, pecas, barba y gafas. Las gafas de sol no tapan el susto: suben a la frente.
- **Ojos, igual en el menú y en la intro:** si elegiste ojos abiertos, están abiertos en la pose tranquila y se cierran mientras bebe. Con los «felices» están siempre cerrados en esa pose.

## Datos y copia de seguridad
- `migrate()` valida el personaje opción por opción: un valor desconocido pasa al valor por defecto, y un objeto que no es válido se descarta.
- La copia de seguridad guarda solo los identificadores, nunca dibujo. Las piezas de la intro se generan siempre en el propio móvil a partir de esos identificadores validados, así que un fichero importado no puede colar código.
- Al importar una copia sin personaje, se conserva el que ya hay en el móvil. Si trae uno, sustituye al actual.
- «Borrar todos los datos» borra también el personaje y sus piezas guardadas.
- Las piezas de la intro llevan un número de versión. Si no coincide, faltan o están dañadas, sale el chico actual y la app las regenera al cargar.

## Cambios previos en el código
- `--brand` solo existe dentro del menú lateral (`.drawer`). Pasa a ser global para que el editor también lo tenga.
- El menú coge el estampado de la sudadera de la propia intro al arrancar. Como la intro podrá enseñar otra ropa, el estampado pasa a tener su propio sitio.

## Orden de construcción
1. Datos y dibujo: el modelo, su validación y todas las piezas, con una lámina de prueba para revisar combinaciones.
2. El editor, con acceso desde el menú lateral y Ajustes.
3. La intro.

Cada parte funciona por sí sola. Si se para tras la 2, la intro sigue con el chico actual.

## Cómo se comprueba
- Tests: validación, valores por defecto, importar con y sin personaje, borrar datos, y que cada combinación de peinado y accesorio de cabeza dé un dibujo válido.
- A ojo, en el navegador: la lámina de peinados por accesorios de cabeza, los 10 tonos de piel, las 3 complexiones con cada prenda, los temas claro, oscuro, Hello Kitty y Pokémon, y la intro en cada pose con varios personajes.
- El personaje por defecto, comparado con capturas de hoy.

## Queda a criterio de quien lo construya
- Los trazos concretos de cada pieza, los valores exactos de las paletas y los nombres internos.
- Cómo se reparten los ficheros y cómo se generan las miniaturas, siempre que cambiar de pestaña se sienta inmediato en un móvil.

## Más adelante
Ropa especial comprada con monedas. El modelo lo permite: serían opciones nuevas que comprueban si se han comprado.
