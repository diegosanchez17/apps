# Gimnasio: monedas y tienda

Fecha: 2026-12-08 · App: `gym/` · Se apoya en los juegos del descanso (`gym/games/`).

## Intención

Gamificar la app: cada entreno terminado da monedas, y en una tienda del menú lateral se gastan en **personalizar la app**. El usuario lo eligió frente a ventajas en los juegos o colecciones: lo que le ilusiona es ver la app cambiar a su gusto. Entrena 3–4 veces por semana y juega 3–4 partidas por entreno.

## Objetivos

- **1 moneda** por entreno terminado. **2** si durante ese entreno se terminan los 4 juegos distintos (sopa, crucigrama, palabra oculta, parejas).
- **Tienda** en el menú lateral, como escaparate: todo a la vista con su precio. Se compra si hay saldo.
- Lo comprado se activa y se puede volver siempre a lo de serie.

## No objetivos

- Ventajas en los juegos, cofres al azar, niveles, logros o medallas.
- Comprar monedas o cualquier pago real.

## Anti-objetivos

- Que la tienda moleste durante el entreno o tape algo del flujo actual.
- Que se pierdan monedas o compras al restaurar una copia o cambiar de móvil.

## Enfoques

1. **Escaparate con precios** (*elegido por el usuario*): claro y motiva a ahorrar para algo concreto.
2. Cofres sorpresa: descartado porque frustran los repetidos.
3. Desbloqueo por niveles: descartado porque es más complejo y da menos control.

## Catálogo (aprobado por el usuario)

| Familia | Artículos | Precio | Dónde se elige |
|---|---|---|---|
| Paletas de colores para los días | Neón, Pastel, Tierra, Océano (6 colores cada una) | 10–15 | Selector de color del día en Rutinas |
| Celebraciones al terminar el entreno | Confeti, Estrellas, Tesoro (antes «Lluvia dorada»), Corazones (de serie: Fuegos artificiales) | 8–20 | Ajustes |
| Temas de fondo | Medianoche, Arena, Bosque (de serie: Claro, Oscuro, Como el móvil) | 25–40 | Ajustes, junto al tema |
| Sonidos de fin de descanso | Campana, Silbato, Gong (de serie: pitido) | 5 cada uno | Ajustes, junto a «Sonido» |

Precios exactos, *mi decisión*:

- Paletas: Pastel 10, Tierra 10, Océano 12, Neón 15.
- Celebraciones: Confeti 8, Corazones 10, Estrellas 12, Tesoro 20.
- Temas: Arena 25, Bosque 30, Medianoche 40.
- Sonidos: 5 cada uno.

Total: 207 monedas, aproximadamente un año entrenando 4 días por semana con algún doble.

## Diseño

**Ganar.** El borrador del entreno (`Session` en `drafts`) apunta qué juegos se terminan mientras está abierto: `games?: GameId[]`, sin repetir. «Terminado» quiere decir partida acabada, ganada o perdida (en palabra oculta perder también cuenta). Al pulsar «Terminar», la sesión guardada lleva `coins: 1 | 2`. El aviso de «Entreno guardado» dice cuántas monedas ganaste, y con 2 lo celebra.

**Qué juegos cuentan** (*mis decisiones*). Los juegos solo se abren desde la barra de descanso, así que siempre se juegan durante un descanso. Una partida cuenta para el entreno del día en pantalla en el momento de terminarla, aunque se hubiera empezado en otro entreno. `openGames` recibe a quién apuntar lo terminado; `finished(id)` lo apunta en ese borrador.

**Saldo.** Saldo = suma de `coins` de las sesiones − suma de los precios comprados. Todo vive en `GymData` (va en la copia):

- `coins` en cada sesión.
- `shop: { owned: string[] }`.

Borrar un entreno del historial le quita sus monedas. Lo ya comprado nunca se pierde. Si el saldo baja de cero se muestra 0 y no se puede comprar hasta recuperarlo (*mi decisión*: lo justo, sin castigar).

**Entrenos anteriores.** Las sesiones guardadas antes de este cambio no tienen `coins` y valen 0: se empieza de cero (*decidido por el usuario*).

**Tienda.** Nueva vista «Tienda» en el menú lateral (icono propio):

- Arriba, el saldo grande.
- Debajo, las cuatro familias, cada una con tarjetas que muestran el artículo: muestra de colores, mini animación, fondo o «escuchar».
- Botón «Comprar · N». Si falta saldo, aparece desactivado con «Te faltan N».
- Comprar pide confirmación en una hoja («¿Comprar Neón por 15?»).
- Lo ya comprado aparece como «Tuyo», con un botón «Usar» que lleva a donde se elige.

**Usar lo comprado.** Las elecciones son del móvil y viven en `GymSettings`:

- `celebration`, `theme` (amplía `Theme`) y `restSound`.
- Las paletas no se eligen aparte: sus colores aparecen en el selector de color de los días de Rutinas.

En otro móvil, o tras restaurar una copia, las compras llegan con la copia pero las elecciones vuelven a lo de serie. Si una elección apunta a algo que ya no tienes (por ejemplo, tras restaurar una copia más antigua), vuelve a lo de serie sin avisar (*mi decisión*).

El interruptor «Sonido» sigue igual. Cuando está encendido, aparece debajo «Sonido del aviso»: Pitido más los comprados (*mi decisión*).

**Temas nuevos.** Son conjuntos de variables CSS: `data-theme="midnight|sand|forest"` sobre las variables de `shared/base.css` y `gym/gym.css`. Medianoche es oscuro; Arena y Bosque son claros con fondo teñido. `index.html` debe aplicar el tema antes de pintar, como ya hace.

**Celebraciones.** `celebrate(colors, { bursts, style })` con un estilo por artículo. La celebración elegida se usa también al ganar un juego, con menos ráfagas, igual que hoy (*mi decisión*: coherente). Respeta el movimiento reducido igual que hoy.

**Sonidos.** Sintetizados con el `AudioContext` que ya existe, sin archivos.

## Queda al constructor

Diseño visual de la tienda y de las tarjetas (siguiendo Emil Kowalski, Impeccable, Taste), colores exactos de paletas y temas (contraste AA en ambos modos), forma de cada celebración y sonido, icono de la tienda.

## Ampliación (2026-12-08, pedida por el usuario)

**Tipografías.** Nueva familia en la tienda que cambia **toda la app** (texto y títulos), y se elige en Ajustes, en «Tipografía»:

| Fuente | Precio |
|---|---|
| Fraunces | 15 |
| Space Grotesk | 15 |
| Nunito | 15 |
| Outfit | 18 |
| Lexend | 20 |

La de serie es Montserrat con Archivo. Bebas Neue se descartó porque no se lee en texto normal. Las fuentes se instalan con @fontsource y se sirven sin conexión.

**«Lluvia dorada» pasa a llamarse «Tesoro».** Mantiene el id `gold`, así que las compras hechas siguen valiendo.

**Bloque de juegos por entreno.** Los 4 juegos forman un bloque:

- Cada juego completado (ganado o perdido) queda marcado con ✓ en el selector y no se puede volver a jugar en ese entreno (sin «Otra»).
- Con los 4 completados, se anuncia «¡Bloque completado!».
- El bloque se reinicia con cada entreno: lo marca `games` del borrador abierto.
- Sin borrador abierto no hay bloque que llevar, y los juegos se juegan libres.

## Cambio (2026-12-08): fuera tipografías, más catálogo

**Tipografías retiradas** a petición del usuario: se quitan de la tienda, de Ajustes, del CSS y de las dependencias. Una compra de fuente guardada se descarta al cargar y sus monedas vuelven al saldo.

**Añadidos:**

| Familia | Artículo | Precio |
|---|---|---|
| Paletas | Caramelo | 10 |
| | Atardecer | 12 |
| | Selva | 12 |
| | Retro | 15 |
| Celebraciones | Burbujas | 10 |
| | Nieve | 12 |
| | Globos | 15 |
| | Lluvia de pesas | 18 |
| Temas claros | Lavanda | 25 |
| | Melocotón | 25 |
| Temas oscuros | Carbón | 30 |
| | Abismo | 35 |

El catálogo pasa a 26 artículos y 426 monedas.

## Cambio (2026-12-08): fuera sonidos, dos temas más

**Sonidos retirados de la tienda.** Ajustes conserva el interruptor «Pitido al acabar el descanso» con el pitido de siempre. Una compra de sonido guardada se descarta y sus monedas vuelven al saldo.

**Temas «Kawaii» y «Entrenador».** El usuario los pidió inspirados en Hello Kitty y Pokémon. Por ser marcas registradas, solo toman los colores:

- Kawaii: rosa pastel con lunares suaves.
- Entrenador: azul marino con amarillo.

No llevan personajes, logos ni nombres de marca. Cuestan 30 monedas cada uno.

El catálogo queda en 24 artículos, que suman 471 monedas.

**Nombres y mascotas.** A petición del usuario, los temas se llaman «Hello Kitty» y «Pokémon». Llevan mascotas **originales** dibujadas para la app, no parecidas a personajes existentes:

- **Mochi:** conejito crema con una mancuerna rosa. Va en el tema Hello Kitty.
- **Chispa:** criatura turquesa con orejas de rayo, cinta amarilla y su orbe de captura hexagonal. Va en el tema Pokémon.

Aparecen en la cabecera de la Tienda y en el selector de juegos, solo con su tema activo. El fondo de cada tema lleva sus propios motivos: lunares y corazones en Hello Kitty, estrellas en Pokémon.

**Imágenes del propietario.** El usuario aportó sus propias imágenes de los personajes y dijo tener permiso para usarlas. Con ellas:

- Sus imágenes sustituyen a Mochi y Chispa en la cabecera.
- Los fondos de ambos temas son mosaicos con sus personajes repartidos al azar (`public/gym/mascots/*-bg.png`), en lugar de lunares y estrellas.
- Los mosaicos se enlazan desde `gym/index.html`.

## Cambio (2026-12-08): orden por precio, Vino, precios de Hello Kitty y Pokémon

- Cada familia de la Tienda se muestra de más barato a más caro (`shopFamily`). A igual precio, se mantiene el orden del catálogo.
- Nuevo tema oscuro **Vino** (granate con texto rosado), 35 monedas, para que haya 10 temas.
- **Hello Kitty** y **Pokémon** pasan a 50 monedas: son los temas más caros.
- El catálogo queda en 25 artículos, que suman 546 monedas.
