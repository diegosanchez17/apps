# Gimnasio: monedas y tienda Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Ganar monedas al terminar entrenos (2 si se terminan los 4 juegos) y gastarlas en una tienda de personalización: paletas, celebraciones, temas y sonidos.

**Architecture:** `gym/shop.ts` es puro: catálogo, saldo, compra y elección efectiva (con vuelta a lo de serie). Las monedas viven en cada `Session` y las compras en `GymData.shop`, así que van en la copia. Las elecciones viven en `GymSettings`, que es del móvil. Los juegos avisan al terminar mediante un callback de `openGames`.

**Tech Stack:** TS 5.8, Vite 6, Vitest 5 (node). Comandos desde `E:\personal\apps`: `npx tsc --noEmit -p .`, `npx vitest run`.

**Spec:** `docs/superpowers/specs/2026-12-08-gym-monedas-tienda-design.md`

## Global Constraints

- 1 moneda por entreno terminado; 2 si `games` del borrador tiene los 4 `GAME_IDS`.
- Una partida terminada cuenta, ganada o perdida.
- Las sesiones anteriores no tienen `coins` y valen 0.
- Precios:
  - Paletas: pastel 10, tierra 10, océano 12, neón 15.
  - Celebraciones: confeti 8, corazones 10, estrellas 12, lluvia dorada 20.
  - Temas: arena 25, bosque 30, medianoche 40.
  - Sonidos: campana 5, silbato 5, gong 5.
- El saldo mostrado nunca baja de 0. Comprar exige saldo ≥ precio.
- Interfaz en español. Contraste AA en claro y oscuro. Respetar el movimiento reducido.

## Review Focus

1. **Borrar un entreno después de gastar sus monedas:** el saldo se muestra como 0 y lo comprado se conserva. *(Task 1 `balance never shows below zero`)*
2. **Restaurar una copia antigua sin una compra que se está usando:** la elección vuelve a lo de serie. *(Task 4 `falls back when not owned`)*
3. **Una copia con `coins`, `games` o `shop` corruptos:** se descartan esos campos y el resto carga. *(Task 1 `migrate drops bad coins and shop`)*
4. **Terminar un juego sin borrador abierto:** no se crea ningún borrador ni se rompe nada. *(Task 2 `recordGame ignores missing draft`)*
5. **Comprar dos veces lo mismo:** la segunda compra no cobra. *(Task 1 `buy is idempotent`)*

---

### Task 1: Monedero y catálogo

**Files:**
- Create: `gym/shop.ts`, `gym/shop.test.ts`
- Modify: `gym/data.ts` (`Session`, `GymData`, `fixSession`, `migrate`)

**Interfaces:**
- Produces, in `data.ts`:
  - `Session.coins?: 1 | 2`
  - `Session.games?: GameId[]`
  - `GymData.shop: { owned: string[] }`
- Produces, in `shop.ts`:
  - `type ShopKind = 'palette' | 'celebration' | 'theme' | 'sound'`
  - `interface ShopItem { id: string; kind: ShopKind; name: string; price: number; colors?: string[] }` (`colors` solo en las paletas, 6 por paleta)
  - `SHOP_ITEMS: readonly ShopItem[]`
  - `earned(data): number`
  - `balance(data): number` (≥ 0)
  - `owns(data, id): boolean`
  - `buy(data, id): boolean` (muta `data.shop.owned`)

- [ ] **Step 1: Tests in `gym/shop.test.ts`**
  - `catalog matches the spec`: 14 artículos que suman 207, ids únicos, precios como en Global Constraints, cada paleta con 6 colores `#rrggbb`.
  - `earned sums session coins`: sesiones con `coins` 1, 2 y sin `coins` → 3.
  - `balance never shows below zero`: earned 3 y owned `['neon']` (15) → 0.
  - `buy` cobra si hay saldo: con 12 monedas, `buy('oceano')` → true y `balance` 0. Sin saldo devuelve false y no cambia nada.
  - `buy is idempotent`: comprar dos veces lo ya comprado → false y el saldo no cambia. Un id desconocido → false.
  - `migrate drops bad coins and shop` (en `data.test.ts`):
    - `coins: 5` o `'x'` se descarta.
    - `games` se filtra a `GAME_IDS` sin repetir.
    - `shop` ausente o malformado → `{ owned: [] }`.
    - `owned` conserva solo ids de `SHOP_ITEMS`.
- [ ] **Step 2:** Run `npx vitest run gym/shop gym/data`. Expected: FAIL (no existe el módulo).
- [ ] **Step 3:** Implementar `shop.ts`, los campos nuevos y la validación en `fixSession`/`migrate`.
- [ ] **Step 4:** Run `npx vitest run`. Expected: todo PASS.

### Task 2: Ganar monedas

**Files:** Modify `gym/shop.ts`, `gym/games/screen.ts`, `gym/main.ts`; Test `gym/shop.test.ts`

**Interfaces:**
- Consumes: `Session.games`, `Session.coins`.
- Produces:
  - `recordGame(draft: Session | undefined, id: GameId): void`, que añade sin repetir y no hace nada si no hay borrador.
  - `coinsFor(draft: Session): 1 | 2`.
  - `openGames(restClock: RestClock, onFinished?: (id: GameId) => void)`: `finished(id)` llama a `onFinished` en todas las partidas terminadas, ganadas o perdidas.

- [ ] **Step 1: Tests**
  - `coinsFor`: con 3 juegos → 1; con los 4 → 2.
  - `recordGame` no repite.
  - `recordGame ignores missing draft`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3: Implement**
  - `finished(id)` también se llama al perder en palabra oculta, sin celebrar.
  - `main.ts` pasa un callback que hace `recordGame` sobre el borrador del día en pantalla y luego `persist()`.
  - `finishWorkout` guarda `coins: coinsFor(draft)`.
  - El toast dice «Entreno guardado · +1 moneda» o «+2 monedas».
- [ ] **Step 4:** Run `npx vitest run` → PASS.
- [ ] **Step 5:** En el navegador, terminar los 4 juegos durante un entreno y terminarlo: el toast dice +2.

### Task 3: Vista «Tienda»

**Files:** Create `gym/shop-view.ts`; Modify `gym/main.ts` (`VIEWS`, render, acciones), `gym/gym.css`, `shared/icons.ts` (icono `coin`)

**Interfaces:**
- Consumes: `SHOP_ITEMS`, `balance`, `owns`, `buy`.
- Produces: `renderShop(data: GymData): string`, con las acciones `shop-buy` (`data-id`) y `shop-use` (`data-id`).

- [ ] **Step 1:** `VIEWS.shop = { label: 'Tienda', icon: icon('coin'), … }` en el menú lateral, antes de Ajustes.
- [ ] **Step 2: La vista**
  - Saldo grande arriba.
  - Las cuatro familias, cada una con su vista previa: muestra de colores, mini animación, fondo, o «escuchar» para los sonidos.
  - Botón «Comprar · N»; desactivado con «Te faltan N» si no llega el saldo.
  - «Tuyo» + «Usar» si ya es tuyo.
- [ ] **Step 3:** «Comprar» abre la hoja de confirmación existente (`sheet.ts`) con «¿Comprar Neón por 15?». Al confirmar llama a `buy`, guarda y muestra un toast. «Usar» lleva a Ajustes, o a Rutinas si es una paleta.
- [ ] **Step 4:** Revisar en el navegador a 375×812, en claro y oscuro: saldo 0, compra, «Te faltan», «Tuyo». Run `npx tsc --noEmit -p .`.

### Task 4: Elegir lo comprado

**Files:** Modify `gym/settings.ts`, `gym/index.html`, `gym/routines.ts`, `gym/shop.ts`; Test `gym/shop.test.ts`

**Interfaces:**
- Produces:
  - `Theme = 'system' | 'light' | 'dark' | 'midnight' | 'sand' | 'forest'`
  - `GymSettings.celebration: string` (por defecto `'fireworks'`)
  - `GymSettings.restSound: string` (por defecto `'beep'`)
  - `effective(settings: GymSettings, data: GymData): { theme: Theme; celebration: string; restSound: string }`: lo no comprado vuelve a lo de serie.
  - `dayColors(data): string[]` = `DAY_COLORS` + los colores de las paletas compradas.

- [ ] **Step 1: Tests**
  - `falls back when not owned`: tema `'midnight'` sin comprar → `'system'`; celebración y sonido no comprados → los de serie.
  - `dayColors includes owned palettes`.
- [ ] **Step 2:** Run → FAIL. Implement → PASS.
- [ ] **Step 3:**
  - `applyTheme` usa el tema efectivo.
  - El script de `index.html` acepta los 5 valores forzados.
  - Ajustes:
    - El selector de tema solo ofrece los temas que tienes.
    - Nuevo selector «Celebración».
    - «Sonido del aviso» aparece solo con Sonido encendido.
  - Rutinas usa `dayColors(data)` en el selector de color del día.

### Task 5: Temas, celebraciones y sonidos

**Files:** Modify `gym/gym.css`, `shared/base.css` si hace falta, `gym/celebrate.ts`, `gym/settings.ts`, `gym/main.ts`, `gym/games/screen.ts`

**Interfaces:**
- `celebrate(colors, { bursts?, style? })`, con `style` = `'fireworks' | 'confetti' | 'stars' | 'gold' | 'hearts'`. `main.ts` y `screen.ts` pasan la celebración efectiva.
- `playRestSound(id)` sintetiza `beep | bell | whistle | gong` con el `AudioContext`. `restFinished` y el botón «escuchar» de la tienda la usan.

- [ ] **Step 1: Temas**
  - Variables `html:root[data-theme="midnight|sand|forest"]`.
  - Medianoche es oscuro; Arena y Bosque son claros con fondo teñido.
  - `theme-color` sigue a `--bg`.
- [ ] **Step 2:** Los 4 estilos de celebración y los 3 sonidos nuevos.
- [ ] **Step 3:** Revisar en el navegador a 375×812 cada tema (contraste legible, hoja y barra de descanso), cada celebración y el silencio con movimiento reducido.

### Task 6: Comprobación

- [ ] `npx tsc --noEmit -p .` y `npx vitest run` en verde.
- [ ] Recorrido en el navegador: ganar → comprar → usar → borrar el entreno (saldo 0, lo comprado sigue) → restaurar una copia sin compras (vuelve a lo de serie).
- [ ] Revisión final por un revisor independiente (opus); arreglar lo Importante con test RED→GREEN.
