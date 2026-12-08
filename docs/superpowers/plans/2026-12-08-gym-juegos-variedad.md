# Gimnasio: variedad en los juegos Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans (elegido por el usuario: directo + revisión final).

**Goal:** Que las partidas no repitan contenido hasta agotar cada lista, con listas ~3× más grandes y 20 dibujos en Parejas.

**Architecture:** Una función pura `startGame(state, id, rng)` en `state.ts` elige el repertorio no visto, genera la partida y actualiza `state.seen`. Los generadores aceptan el repertorio como parámetro. `screen.ts` la usa en lugar de `newGame`.

**Tech Stack:** TS 5.8, Vitest 5. **Spec:** `docs/superpowers/specs/2026-12-08-gym-juegos-variedad-design.md`

## Global Constraints

- Mínimos para no repetir: sopa 24, crucigrama 80, palabra oculta 1, parejas 8.
- Listas a mano, normalizadas por `normalize`; tests de forma y duplicados existentes siguen valiendo.
- Partidas guardadas anteriores siguen cargando; `seen` corrupto se ignora.

## Review Focus

1. Memoria a punto de agotarse (quedan menos que el mínimo) → vuelta nueva, nunca una partida incompleta. *(Task 1 `starts a new round when the pool runs low`)*
2. `seen` con basura en localStorage → se descarta, el resto del estado se conserva. *(Task 1 `drops a corrupt seen`)*
3. Partida de Parejas guardada antes del cambio (8 iconos viejos) → sigue cargando. *(Task 1 `old pairs still load`)*

### Task 1: Memoria de lo que ya salió

**Files:** Modify `gym/games/{state,wordsearch,crossword,hidden,pairs,screen}.ts`; Test `gym/games/variety.test.ts`

**Interfaces:**
- `generateWordSearch(rng, size = 10, count = 8, pool = SEARCH_WORDS)`; `generateCrossword(rng, target = 7, pool = CROSS_ENTRIES)`; `newHidden(rng, pool = ANSWERS_5)`; `newPairs(rng, pool = PAIR_ICONS)` (8 al azar del repertorio, cada uno 2 veces).
- `GamesState.seen?: Partial<Record<GameId, string[]>>`; `startGame(state: GamesState, id: GameId, rng: Rng): GamesState`.

- [ ] Tests: `never repeats until the list is used up` (bucle de `startGame` sobre la sopa: ninguna palabra repetida hasta que `seen` se vacía); `starts a new round when the pool runs low` (con `seen` = todo menos 10 palabras → la partida tiene 8 palabras y `seen` empieza de cero con ellas); lo mismo para crucigrama (palabras), palabra oculta (respuesta) y parejas (8 iconos distintos); `drops a corrupt seen`; `old pairs still load`.
- [ ] RED → implementar → GREEN; `screen.ts` usa `startGame`.

### Task 2: Listas más grandes

**Files:** Modify `gym/games/words.ts`, `gym/games/common.test.ts`

- [ ] Subir mínimos en tests: sopa ≥ 480, crucigrama ≥ 430, respuestas ≥ 480, válidas ≥ 2.000. RED.
- [ ] Escribir las listas; plurales derivados de una lista de 4 letras terminadas en vocal. GREEN.

### Task 3: Iconos de Parejas

**Files:** Modify `shared/icons.ts`, `gym/games/pairs.ts`

- [ ] Test: `PAIR_ICONS` tiene 20 nombres distintos, todos con `PAIR_NAMES`. RED → añadir 7 iconos nuevos (balón, bici, comba, raqueta, medalla, silbato, guante) + 5 existentes (diana, estrella, montaña, olas, café) → GREEN.
- [ ] Comprobar en el navegador que se reconocen a tamaño de carta, en claro y oscuro.

### Task 4: Comprobación

- [ ] `npx tsc --noEmit -p .`, `npx vitest run` en verde; en el navegador: varias partidas seguidas sin repetir, Parejas con dibujos distintos, partidas antiguas cargan.
- [ ] Revisión final por un revisor independiente; arreglar lo Importante con test RED→GREEN.
