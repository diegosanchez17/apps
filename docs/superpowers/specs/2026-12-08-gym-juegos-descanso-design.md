# Gimnasio: juegos para los descansos

Fecha: 2026-12-08 · App: `gym/`

## Intención

Durante el descanso entre series (1:00–3:00 según el ejercicio) el usuario solo ve una cuenta atrás. Quiere poder abrir un juego sencillo para **entretenerse y que el descanso se haga ameno**. No busca que el juego dure exactamente el descanso: si una partida queda a medias, sigue en el siguiente descanso.

## Objetivos

- Botón **«Jugar»** en la barra del descanso que abre una pantalla de juegos.
- Cuatro juegos, con palabras y pistas en español incluidas en la app:
  1. **Sopa de letras** con vocabulario de gimnasio (y algo general para variar).
  2. **Mini crucigrama** con pistas.
  3. **Palabra oculta**: adivinar una palabra de 5 letras en 6 intentos, con pistas de color por letra (mecánica conocida; nombre, aspecto y listas propios).
  4. **Parejas**: memoria de cartas boca abajo con iconos del gimnasio.
- **Las partidas se guardan** tras cada jugada y se retoman donde se dejaron, en el siguiente descanso o en otro entreno.
- La cuenta atrás del descanso sigue visible mientras juegas, con «+15 s» y «Saltar».
- Al acabar el descanso: suena y vibra como hoy y la cabecera pasa a «¡A por la serie!». **El juego no se cierra solo**: lo cierra el usuario.

## No objetivos

- Puntuaciones, rachas, rankings o estadísticas de juego.
- Jugar fuera del descanso (por ejemplo desde el menú lateral). *Decisión de diseño, se puede abrir más adelante.*
- Generar contenido con IA o descargarlo de internet.
- Incluir los juegos en la copia de seguridad (export/import).

## Anti-objetivos (fallaría aunque funcione)

- Que el usuario pierda la siguiente serie porque el juego tapa el fin del descanso sin que se note.
- Que la pantalla de Entreno vaya más lenta o cambie para quien no juega.
- Que un juego no funcione sin conexión (en el gimnasio suele no haber señal).
- Juegos incómodos con una mano o con el pulgar sudado: objetivos táctiles pequeños o que obliguen a arrastrar con precisión.
- Que se vea o se llame como un juego comercial concreto.

## Restricciones

- Vanilla TS + Vite, sin framework; mismo patrón que `gym/main.ts` (render por strings, delegación de eventos).
- **Sin conexión**: `public/gym/sw.js` cachea con «red primero», solo lo que ya se ha pedido alguna vez. Un trozo de código cargado bajo demanda no estaría disponible offline la primera vez. Los juegos y sus listas de palabras van en el paquete principal, o se precargan al arrancar la app.
- Estado de los juegos en su propio almacén por móvil (`createStore('gym-games')`), aparte de `GymData`, como `gym-settings`.
- Al abrir la hoja actual (`gym/sheet.ts`), `#app` pasa a `inert`, y la barra de descanso está dentro de `#app`. Por eso la pantalla de juegos lleva su propia cabecera de descanso.
- Reutilizar `shared/` (icons, motion, toast, color, html) y los tokens de color del día (`--day`, `--day-ink`, `--day-soft`).
- Prácticas de diseño del usuario: Emil Kowalski (animaciones), Impeccable y Taste. Textos en español. Tema claro y oscuro.
- Objetivos táctiles ≥ 44 px donde se pueda; la sopa de letras se juega tocando la primera y la última letra (también vale arrastrar).

## Enfoques considerados

1. **Partidas que se guardan entre descansos** (*elegido por el usuario*). Puzzles de tamaño normal; si el descanso acaba a medias, la partida sigue en el siguiente. Encaja con «que se haga ameno»: cada puzzle tiene su gracia y no corta a los 90 s.
2. Mini partidas que caben en un descanso (sopa de 6×6, anagrama). Cierran bien, pero se quedan cortas y repetitivas pronto.
3. Mezcla de ambos con catálogo. Lo más completo, pero el doble de trabajo y más menús entre series.

## Diseño

### Entrada y pantalla

- Barra del descanso: `1:42 · [Jugar] [+15 s] [Saltar]`. «Jugar» solo aparece en modo descanso.
- «Jugar» abre una **pantalla completa** de juegos (capa sobre la app, como el menú y la hoja, fuera de `#app`). Arriba, una cabecera fija con la cuenta atrás, una barra de progreso fina, «+15 s», «Saltar» y cerrar.
- Primera vez, o tras cerrar con «Cambiar juego»: una rejilla con los 4 juegos. Cada tarjeta indica «Seguir» si hay una partida a medias. Después, «Jugar» abre directamente el **último juego usado**.
- Al acabar el descanso: suena y vibra como hoy (`restFinished`). La cabecera cambia al color del día con «¡A por la serie!» y un botón «Volver». No se cierra sola. *Decisión de diseño:* una vez acabado, «+15 s» y «Saltar» desaparecen.
- «Saltar» hace lo mismo que hoy: para el descanso sin sonido. En la pantalla de juegos la cabecera pasa a «¡A por la serie!» y el juego sigue abierto. *Decisión de diseño.*
- Cerrar (✕, «Volver», gesto atrás/Escape) vuelve al entreno con el scroll intacto.

```
┌───────────────────────────────┐
│ ✕  Descanso 1:42 ▓▓▓░  +15 s  │
├───────────────────────────────┤
│  Sopa de letras · 4/8   ⇄     │  ⇄ = cambiar juego
│  [ cuadrícula 10×10 ]         │
│  PRENSA ✓  REMO ✓  BÍCEPS …   │
└───────────────────────────────┘
```

### Juegos

- **Sopa de letras**: cuadrícula de unos 10×10 con 8 palabras de una lista incluida, en horizontal, vertical y diagonal (sin palabras del revés, para que sea amena). Se marca una palabra tocando su primera y su última letra, o arrastrando. Palabras encontradas tachadas en la lista y resaltadas en la cuadrícula. Se genera al empezar cada partida.
- **Mini crucigrama**: unas 6–8 palabras que se cruzan, generadas al empezar a partir de una lista de palabra + pista. Tocas una casilla, ves la pista de su palabra y escribes con un **teclado propio en pantalla** (el mismo de Palabra oculta). El del sistema taparía media pantalla, incluida la cuenta atrás. *Decisión de diseño.* Botón «Comprobar» que marca las letras incorrectas. Se puede revelar una letra.
- **Palabra oculta**: 6 intentos de 5 letras; tras cada intento, cada letra indica si está en su sitio, si está en la palabra o si no está. Teclado propio en pantalla con la Ñ, para no depender del teclado del sistema. Solo se aceptan palabras de la lista de palabras válidas incluida. Las tildes no cuentan (á = a).
- **Parejas**: 16 cartas (8 parejas) con iconos de `shared/icons.ts`. Hoy solo hay unos 4 de gimnasio; se añaden los que falten (por ejemplo kettlebell, comba, zapatilla, botella o disco) al fichero compartido, sin tocar los existentes. *Decisión de diseño.* Volteo con animación; las parejas encontradas se quedan boca arriba.

Al terminar una partida: una celebración breve (mismo estilo que los fuegos de fin de entreno, más pequeña) y un botón «Otra».

### Guardado

- `gym-games` guarda el último juego usado y, por cada juego, la partida en curso (cuadrícula/semilla y progreso). Se guarda tras cada jugada.
- Las partidas terminadas no se guardan; la siguiente apertura empieza una nueva.

## Contenido (listas de palabras)

*Decisión de diseño:* las listas las escribe Claude al construir la app, sin copiar listas de terceros (así no hay dudas de licencia). Se revisan a mano las pistas del crucigrama y las respuestas de Palabra oculta. El usuario avisa de lo que vea mal mientras juega y se corrige. Riesgo asumido: la lista de palabras válidas puede rechazar alguna palabra real al principio.

## Lo que queda al constructor

- Tamaño exacto de las listas (orientativo: ~150 palabras de sopa, ~150 pares palabra/pista de crucigrama, ~300 respuestas de 5 letras y ~2.000–3.000 palabras válidas de 5 letras), siempre que el peso añadido al paquete sea razonable (orientativo ≤ 60 KB gzip).
- Algoritmos de generación (colocación en sopa y crucigrama), siempre que no se repita la misma partida seguida.
- Animaciones concretas, dentro de las prácticas de diseño del usuario.
- Estructura de ficheros (orientativo: `gym/games/` con un módulo por juego más las listas de palabras).
