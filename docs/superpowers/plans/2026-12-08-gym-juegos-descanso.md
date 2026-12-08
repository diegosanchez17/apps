# Gimnasio: juegos para los descansos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Un botón «Jugar» en la barra del descanso que abre cuatro juegos (sopa de letras, mini crucigrama, palabra oculta, parejas) a pantalla completa, con la cuenta atrás visible y partidas que se guardan entre descansos.

**Architecture:** La lógica de cada juego es un módulo puro en `gym/games/` (generar partida, aplicar jugada, ¿terminada?), testeado con Vitest en entorno node. La partida generada y su progreso se guardan enteros en `createStore('gym-games')`. Una capa de pantalla completa (`gym/games/screen.ts`) vive fuera de `#app`, como el menú lateral. Recibe de `main.ts` un reloj del descanso y pinta la cabecera, el selector y la vista del juego activo con el patrón de la app: render por strings y delegación de eventos.

**Tech Stack:** TypeScript 5.8, Vite 6, Vitest 5 (entorno node), `shared/*` (icons, motion, html, storage, color).

**Spec:** `docs/superpowers/specs/2026-12-08-gym-juegos-descanso-design.md`

## Global Constraints

- Sin dependencias nuevas. Sin carga diferida de código (`import()`): todo va en el paquete principal para que funcione offline (`public/gym/sw.js` solo cachea lo ya pedido).
- Estado en `createStore<GamesState>('gym-games', {})`, aparte de `GymData`; no entra en export/import.
- Textos en español. Prácticas de diseño: Emil Kowalski (animaciones cortas, ease-out, respetar `prefersReducedMotion`), Impeccable, Taste. Tema claro y oscuro con los tokens existentes (`--surface`, `--surface-2`, `--day`, `--day-ink`, `--day-soft`, `--day-on`).
- Objetivos táctiles ≥ 44 px salvo las casillas de la sopa de letras (10×10 en 375 px ≈ 32 px; compensado con selección por toque de primera y última letra).
- Comparación de letras sin tildes (á→A, ü→U) pero **Ñ distinta de N**.
- Nombres en UI: «Sopa de letras», «Mini crucigrama», «Palabra oculta», «Parejas». Nada de nombres ni aspecto de juegos comerciales.
- Al acabar el descanso: cabecera «¡A por la serie!» + botón «Volver»; desaparecen «+15 s» y «Saltar»; el juego no se cierra solo.
- El repo no es git: los pasos de «Commit» de la plantilla no aplican.

## Review Focus

1. **El descanso acaba con un juego abierto** → suena/vibra como hoy, cabecera «¡A por la serie!», la partida sigue intacta y abierta. *(Task 7, paso 6)*
2. **Cerrar la app a mitad de partida** (recarga, móvil bloqueado) → al volver a «Jugar» aparece la misma partida con el mismo progreso. *(Task 1, `round-trips a saved game`; Task 7, paso 6)*
3. **Letras repetidas en Palabra oculta** (respuesta `PESAS`, intento `SSSSS`) → solo se marcan tantas S como haya en la respuesta. *(Task 4, `scores repeated letters like the answer has them`)*
4. **Tildes y Ñ** → `músculo` vale como `MUSCULO`; `NIÑOS` ≠ `NINOS`. *(Task 1, `normalize`)*
5. **Estado guardado roto o de otra versión** en `localStorage` → partida nueva, nunca un pantallazo. *(Task 1, `ignores corrupt saved state`)*

---

### Task 1: Base común: normalizar, azar con semilla, listas de palabras y guardado

**Files:**
- Create: `gym/games/words.ts`, `gym/games/random.ts`, `gym/games/state.ts`
- Test: `gym/games/common.test.ts`

**Interfaces:**
- Produces:
  - `normalize(text: string): string` → mayúsculas, sin tildes ni diéresis, conserva `Ñ`, quita lo que no sea letra.
  - `type Rng = () => number` (0 ≤ x < 1); `createRng(seed: number): Rng` (mulberry32); `randomSeed(): number`; `shuffle<T>(rng: Rng, items: readonly T[]): T[]`; `pickN<T>(rng: Rng, items: readonly T[], n: number): T[]`.
  - `SEARCH_WORDS: readonly string[]` (~150, 3–10 letras, gimnasio + generales), `CROSS_ENTRIES: readonly { word: string; clue: string }[]` (~150, 3–8 letras), `ANSWERS_5: readonly string[]` (~300), `VALID_5: ReadonlySet<string>` (~2.000–3.000, incluye todas las `ANSWERS_5`). Todo ya normalizado.
  - `type GameId = 'wordsearch' | 'crossword' | 'hidden' | 'pairs'`
  - `interface GamesState { version: 1; last?: GameId; wordsearch?: WordSearchGame; crossword?: CrosswordGame; hidden?: HiddenGame; pairs?: PairsGame }` (los tipos de partida los define cada tarea siguiente; aquí se importan como tipos).
  - `loadGames(raw: unknown): GamesState`; `gamesStore` (= `createStore<unknown>('gym-games', {})`); `saveGames(state: GamesState): void`.

- [ ] **Step 1: Write the failing tests** en `common.test.ts`:
  - `normalize`: `normalize('músculo') === 'MUSCULO'`, `normalize('Pingüino') === 'PINGUINO'`, `normalize('niños') === 'NIÑOS'`, `normalize('press banca') === 'PRESSBANCA'`.
  - `createRng`: misma semilla → misma secuencia de 5 números; semillas distintas → secuencias distintas.
  - listas: cada `SEARCH_WORDS` cumple `/^[A-ZÑ]{3,10}$/`; cada `CROSS_ENTRIES.word` cumple `/^[A-ZÑ]{3,8}$/` y tiene `clue` no vacía; cada `ANSWERS_5` tiene 5 letras y está en `VALID_5`; sin duplicados en ninguna lista.
  - `ignores corrupt saved state`: `loadGames(null)`, `loadGames('x')`, `loadGames({ version: 99 })`, `loadGames({ version: 1, hidden: { nope: true } })` → devuelven `{ version: 1 }` sin la partida inválida (sin lanzar).
  - `round-trips a saved game`: `loadGames(JSON.parse(JSON.stringify(state)))` devuelve igual un estado válido con una partida de cada tipo (usar los generadores de Tasks 2–5; añadir este test al final de Task 5 si se implementa en orden).
- [ ] **Step 2:** `npx vitest run gym/games` → FAIL (módulos inexistentes).
- [ ] **Step 3: Implement.** Listas escritas a mano en `words.ts` (sin copiar listas de terceros), con pistas cortas y claras. `loadGames` valida la forma mínima de cada partida con un `isXGame(value): value is XGame` exportado por el módulo de cada juego, y descarta lo que no pase.
- [ ] **Step 4:** `npx vitest run gym/games` → PASS; `npx tsc --noEmit -p .` sin errores.

### Task 2: Sopa de letras (lógica)

**Files:**
- Create: `gym/games/wordsearch.ts`
- Test: `gym/games/wordsearch.test.ts`

**Interfaces:**
- Consumes: `Rng`, `pickN`, `SEARCH_WORDS`.
- Produces:
  - `type Cell = [row: number, col: number]`
  - `interface WordSearchGame { size: number; grid: string[]; words: { word: string; cells: Cell[] }[]; found: number[] }` (`grid[r][c]` es una letra).
  - `generateWordSearch(rng: Rng, size = 10, count = 8): WordSearchGame` — direcciones: →, ↓, ↘, ↗ (nunca del revés); relleno con letras aleatorias; reintenta palabras que no caben.
  - `lineBetween(a: Cell, b: Cell): Cell[] | null` — celdas en línea recta (horizontal, vertical o diagonal 45°) de a a b, si no hay línea → `null`.
  - `findWord(game: WordSearchGame, cells: Cell[]): number` — índice de palabra no encontrada cuyas celdas coinciden en ese orden **o al revés**; si no, `-1`.
  - `markFound(game, index): WordSearchGame`; `isWordSearchDone(game): boolean`; `isWordSearchGame(v: unknown): v is WordSearchGame`.

- [ ] **Step 1: Tests:**
  - `places every word in the grid`: con `createRng(1)`, `words.length === 8`, cada palabra se lee en `grid` siguiendo sus `cells`, y `cells` es una línea recta (`lineBetween(first, last)` igual a `cells`).
  - `grid is full`: `size` filas de `size` letras `/^[A-ZÑ]+$/`.
  - `different seeds give different puzzles`: `createRng(1)` y `createRng(2)` → listas de palabras o rejillas distintas.
  - `lineBetween`: `([0,0],[0,3])` → 4 celdas; `([3,3],[0,0])` → `[[3,3],[2,2],[1,1],[0,0]]`; `([0,0],[1,2])` → `null`.
  - `findWord matches tapped backwards`: las `cells` de la palabra 0 invertidas → `0`; tras `markFound(game, 0)` → `-1`.
  - `isWordSearchDone` es `true` solo con las 8 encontradas.
- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** PASS.

### Task 3: Mini crucigrama (lógica)

**Files:**
- Create: `gym/games/crossword.ts`
- Test: `gym/games/crossword.test.ts`

**Interfaces:**
- Consumes: `Rng`, `shuffle`, `CROSS_ENTRIES`.
- Produces:
  - `interface CrossWord { word: string; clue: string; row: number; col: number; dir: 'across' | 'down'; number: number }`
  - `interface CrosswordGame { rows: number; cols: number; words: CrossWord[]; entries: Record<string, string>; revealed: string[] }` — claves `"r,c"`; `entries` es lo que escribió el usuario.
  - `generateCrossword(rng: Rng, target = 7): CrosswordGame` — mínimo 6 palabras; rejilla recortada, como mucho 10×10.
  - `solutionAt(game, row, col): string | undefined`; `wordsAt(game, row, col): CrossWord[]`; `wrongCells(game): string[]` (casillas rellenas incorrectas); `revealLetter(game, row, col): CrosswordGame`; `isCrosswordDone(game): boolean`; `isCrosswordGame(v: unknown): v is CrosswordGame`.

Algoritmo de colocación (el resto lo decide quien implemente):

```
colocar la primera palabra (la más larga de una muestra barajada) horizontal en (0,0)
para cada candidata barajada, hasta llegar a target o agotar:
  para cada letra común con una palabra ya colocada, probar la dirección perpendicular
  válida si: no se sale de 10×10, cada casilla está vacía o tiene la misma letra,
             no toca de lado a otra palabra paralela, y las casillas justo antes y después quedan vacías
  quedarse con la colocación que más cruces haga
si quedan menos de 6 palabras, repetir con el siguiente número del rng
numerar las casillas de inicio en orden de lectura
```

- [ ] **Step 1: Tests** (semillas 1..20 en bucle):
  - `generates a connected crossword`: ≥ 6 palabras; `rows, cols ≤ 10`; todas las palabras se cruzan con al menos otra; ninguna casilla tiene dos letras distintas.
  - `no stray words`: cada secuencia horizontal/vertical de ≥ 2 casillas con letra es una de `words`.
  - `numbers follow reading order`: los números de inicio crecen por fila y luego por columna.
  - `wrongCells`: con `entries` = solución salvo una letra → esa casilla; vacías no cuentan.
  - `revealLetter` pone la letra correcta y la apunta en `revealed`; `isCrosswordDone` solo cuando todo coincide.
- [ ] **Step 2:** FAIL. **Step 3:** implementar. **Step 4:** PASS.

### Task 4: Palabra oculta y Parejas (lógica)

**Files:**
- Create: `gym/games/hidden.ts`, `gym/games/pairs.ts`
- Test: `gym/games/hidden.test.ts`, `gym/games/pairs.test.ts`

**Interfaces:**
- Consumes: `Rng`, `shuffle`, `normalize`, `ANSWERS_5`, `VALID_5`.
- Produces (hidden):
  - `type Mark = 'hit' | 'present' | 'miss'`
  - `interface HiddenGame { answer: string; guesses: string[]; draft: string }`
  - `newHidden(rng: Rng): HiddenGame`; `scoreGuess(answer: string, guess: string): Mark[]`; `submitGuess(game): { game: HiddenGame; error?: 'short' | 'unknown' }`; `typeLetter(game, letter): HiddenGame`; `deleteLetter(game): HiddenGame`; `keyMarks(game): Record<string, Mark>` (la mejor marca por letra: hit > present > miss); `hiddenStatus(game): 'playing' | 'won' | 'lost'` (6 intentos); `isHiddenGame(v): v is HiddenGame`.
- Produces (pairs):
  - `interface PairsGame { cards: string[]; matched: number[]; open: number[]; moves: number }` — `cards` son nombres de icono, cada uno 2 veces (16 cartas).
  - `PAIR_ICONS: readonly IconName[]` — 8 nombres de `shared/icons.ts` (ver Task 5).
  - `newPairs(rng: Rng): PairsGame`; `flip(game, index): PairsGame` — si hay 2 abiertas que no casan, primero las cierra y abre la nueva; si casan, pasan a `matched`; ignora cartas ya emparejadas o ya abiertas. `isPairsDone(game)`; `isPairsGame(v)`.

- [ ] **Step 1: Tests (hidden):**
  - `scores repeated letters like the answer has them`: `scoreGuess('PESAS','SSSSS')` → `['miss','miss','hit','miss','hit']`; `scoreGuess('PESAS','SAPOS')` → `['present','present','present','miss','hit']`; `scoreGuess('BARRA','RAROS')` → `['present','hit','hit','miss','miss']`.
  - `submitGuess` con 4 letras → `error: 'short'` y sin cambios; con palabra fuera de `VALID_5` → `error: 'unknown'`; válida → se añade a `guesses` y `draft` vuelve a `''`.
  - `typeLetter` no pasa de 5 letras y no escribe tras acabar la partida; `hiddenStatus` → `'won'` al acertar y `'lost'` tras 6 fallos.
  - `keyMarks`: una letra `hit` en un intento y `present` en otro queda `hit`.
- [ ] **Step 2: Tests (pairs):**
  - `deals 8 pairs`: 16 cartas, cada icono exactamente 2 veces, orden distinto con otra semilla.
  - `flip` de dos iguales → ambas en `matched`, `open` vacío, `moves` 1; dos distintas → quedan en `open` hasta el siguiente `flip`, que las cierra y abre la nueva; `flip` de una ya emparejada no cambia nada.
  - `isPairsDone` al emparejar las 8.
- [ ] **Step 3:** FAIL → implementar → PASS. Añadir aquí el test `round-trips a saved game` de Task 1.

### Task 5: Iconos nuevos y celebración pequeña

**Files:**
- Modify: `shared/icons.ts` (añadir al final de `PATHS`; no tocar los existentes)
- Modify: `gym/celebrate.ts`

**Interfaces:**
- Produces: iconos `kettlebell`, `shoe`, `bottle`, `plate` (cuadrícula 24 px, trazo 2.25 px como los demás). `PAIR_ICONS = ['dumbbell','kettlebell','timer','trophy','shoe','bottle','plate','heart']`. Exportar `type IconName = keyof typeof PATHS` si no existe.
- `celebrate(colors: string[], options?: { bursts?: number }): void` — por defecto el plan actual de 9 explosiones; `bursts: 3` usa las 3 primeras. El fin de entreno (`main.ts`) no cambia.

- [ ] **Step 1:** dibujar los 4 iconos y comprobarlos a 24 px y 48 px en el navegador (temas claro y oscuro): se reconocen y pesan visualmente como `dumbbell`.
- [ ] **Step 2:** `npx tsc --noEmit -p .` y `npx vitest run` → PASS.

### Task 6: Pantalla de juegos y sus cuatro vistas

**Files:**
- Create: `gym/games/screen.ts`, `gym/games/keyboard.ts`, `gym/games/views.ts`, `gym/games/games.css`

**Interfaces:**
- Consumes: todo lo de Tasks 1–5; `animate`, `pop`, `prefersReducedMotion` de `shared/motion`; `celebrate`.
- Produces:
  - `interface RestClock { secondsLeft(): number; totalSeconds(): number; addFifteen(): void; skip(): void }`
  - `openGames(clock: RestClock): void`; `closeGames(): boolean` (true si estaba abierta); `isGamesOpen(): boolean`; `refreshGamesHeader(): void` (main la llama en cada tic, al saltar y al acabar).
  - `renderKeyboard(marks?: Record<string, Mark>): string` — filas `QWERTYUIOP` / `ASDFGHJKLÑ` / `[Enviar] ZXCVBNM [⌫]`, botones con `data-key`; teclas ≥ 44 px de alto.

Comportamiento:
- Capa `div.games` con `role="dialog"`, `aria-modal="true"`, fuera de `#app` (como `.drawer`); al abrir, `#app.inert = true`; al cerrar se restaura y el foco vuelve a «Jugar» o al cuerpo. Entra deslizando desde abajo (≈ 400 ms, `--ease-ios`); sin animación con movimiento reducido.
- Cabecera fija: ✕ · «Descanso 1:42» · barra fina de progreso · «+15 s» · «Saltar». Con `secondsLeft() === 0`: fondo `--day`, texto `--day-on`, «¡A por la serie!» y botón «Volver» (cierra); sin «+15 s» ni «Saltar».
- Debajo: título del juego + «Cambiar juego». Sin `state.last`, o tras «Cambiar juego», rejilla 2×2 de tarjetas con icono, nombre y «Seguir» si hay partida guardada.
- Cada jugada: actualizar estado → `saveGames` → repintar solo la vista del juego (no la cabecera). Partida terminada: `celebrate(colors, { bursts: 3 })`, mensaje («¡Todas encontradas!», «¡Resuelto!», «¡Era PESAS!» / «Era PESAS», «¡8 parejas en 14 jugadas!») y botón «Otra», que crea una partida nueva con `randomSeed()`; la terminada se borra del estado.
- Sopa: tocar una letra la marca como inicio; tocar otra en línea cierra la selección (`lineBetween` + `findWord`); arrastrar con pointer events hace lo mismo; si falla, la selección tiembla y se limpia. Encontradas: celdas resaltadas con `--day-soft` y palabra tachada en la lista.
- Crucigrama: tocar casilla la selecciona; tocar la misma cambia horizontal/vertical; la pista de la palabra activa encima del teclado; escribir avanza en la palabra; ⌫ borra y retrocede. Botones «Comprobar» (resalta `wrongCells` 1,5 s) y «Pista» (`revealLetter` en la casilla activa).
- Palabra oculta: 6×5 casillas; al enviar, voltea las letras una a una (≈ 80 ms de desfase); errores con toast corto en la propia pantalla: «Faltan letras» / «No está en la lista».
- Parejas: 4×4; voltear con `rotateY` (≈ 300 ms); dos distintas se quedan visibles 700 ms y se cierran solas (además del cierre en el siguiente toque que hace `flip`).
- Escape y el gesto/botón atrás cierran la capa: al abrir, `history.pushState({ games: true }, '')`; `popstate` cierra; cerrar con ✕/«Volver» hace `history.back()` si el estado es el nuestro. Escape se registra en el `keydown` de `main.ts`, antes del menú y la hoja.

- [ ] **Step 1:** implementar `keyboard.ts` y `views.ts` (una función `renderX(game)` y un manejador `handleX(event, game) → game | undefined` por juego).
- [ ] **Step 2:** implementar `screen.ts` y `games.css` (importado desde `screen.ts`).
- [ ] **Step 3:** `npx tsc --noEmit -p .` → sin errores.

### Task 7: Conectar con el descanso y comprobar en el navegador

**Files:**
- Modify: `gym/main.ts` (`bottomState` modo `rest`, `startRest`, `stopRest`, listener de clics, `keydown`)

**Interfaces:**
- Consumes: `openGames`, `closeGames`, `isGamesOpen`, `refreshGamesHeader`, `RestClock`.

- [ ] **Step 1:** en la barra de descanso, `[Jugar]` delante de «+15 s» y «Saltar» (`data-action="games"`).
- [ ] **Step 2:** `RestClock` sobre `restEndsAt` / `restTotal`: `addFifteen` y `skip` reutilizan la lógica de los botones actuales (extraerla a funciones para no duplicarla).
- [ ] **Step 3:** llamar a `refreshGamesHeader()` en cada tic del intervalo, al terminar (junto a `restFinished()`) y en `stopRest()`.
- [ ] **Step 4:** `keydown` Escape: primero `closeGames()`, luego lo actual.
- [ ] **Step 5:** `npx tsc --noEmit -p .` y `npx vitest run` → PASS.
- [ ] **Step 6: Comprobación en el navegador** (`preview_start` «apps», móvil 375×812, temas claro y oscuro):
  - Marcar una serie → la barra muestra «Jugar» → se abre la capa con la cuenta atrás corriendo.
  - Jugar una jugada en cada juego; recargar la página; marcar otra serie y abrir «Jugar» → el mismo juego y progreso.
  - «+15 s» suma; «Saltar» deja la cabecera en «¡A por la serie!» sin cerrar.
  - Dejar acabar un descanso corto con la capa abierta → «¡A por la serie!», «Volver» cierra y el entreno conserva el scroll.
  - Terminar una partida de Parejas → mini celebración y «Otra».
  - Captura de cada juego en claro y oscuro para el usuario.
