# Banco de ejercicios: buscador y «Tus ejercicios» — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rehacer la hoja del banco (`gym/bank-browser.ts`) como portada con buscador, carrusel «Tus ejercicios» y rejilla de grupos; resultados y grupos con foto.

**Architecture:** La lógica pura nueva (vistos hace poco, orden de «Tus ejercicios», equipos de un grupo, silueta por grupo) va en módulos con tests. `bank-browser.ts` pasa de una vista `list` a tres estados (`home`, `group`, `info`) más el texto buscado. Las fotos de las filas se cargan perezosamente con un IntersectionObserver nuevo en `bank-rows.ts`, que deja el mapa muscular si la foto falla. El selector de rutinas no cambia.

**Tech Stack:** TypeScript, Vite, Vitest (entorno `node`, `localStorage` simulado como en `gym/last-character.test.ts`), CSS plano en `gym/gym.css`.

**Spec:** `docs/superpowers/specs/2026-12-19-banco-catalogo-design.md`

## Global Constraints

- No tocar: la ficha (`bank-sheet.ts` → `bankInfoBody`), el selector de ejercicios de rutina ni las clases que comparte (`.bb-thumb`, `.bb-text`, `.ex-option .bb-*`).
- Las fotos se piden con `crossorigin="anonymous"` (si no, la respuesta es opaca y `public/gym/sw.js` no la guarda) y con la URL de `bankImages(e)[0]`.
- Clave de vistos: `apps:u:<usuario>:bank-recent`, con el usuario de `currentStoreUser()`. Sin usuario no se lee ni se escribe.
- Tope de vistos y de «Tus ejercicios»: 12.
- Textos: placeholder de la portada «Buscar entre N ejercicios»; de un grupo «Buscar en <grupo>»; etiqueta «Tus ejercicios» con el nombre de la rutina activa a la derecha; «Por grupo»; «N resultado(s)».
- Buscador sin foco automático al abrir.
- Respetar `prefersReducedMotion()` en toda animación nueva.
- Estilo de código del repo: comentarios en inglés, textos de interfaz en español.

## Review Focus

1. **`bankId` antiguo o alias en la rutina:** un ejercicio enlazado a un id que ahora es alias (`BANK_ALIASES`) debe salir en «Tus ejercicios» con el ejercicio actual (se usa `bankForDef`). Test en Task 1.
2. **Valor guardado corrupto** (no es JSON, no es array, contiene ids que ya no existen): se ignora sin romper. Tests en Task 1.
3. **Ejercicio de la rutina sin equivalente en el banco** (personalizado): se omite sin hueco. Test en Task 1.
4. **Buscar con espacios o solo acentos** (`"  "`, `"PRESS"`): con espacios se ve la portada; con mayúsculas y sin acentos se encuentra igual. Cubierto por `normalizeName`; se comprueba a mano en Task 4.
5. **Foto que falla a mitad de scroll sin conexión:** el hueco pasa al mapa muscular y no vuelve a pedirla. Se comprueba a mano en Task 4 (con la red cortada en el panel).

---

### Task 1: Vistos hace poco y «Tus ejercicios»

**Files:**
- Create: `gym/bank-recent.ts`
- Test: `gym/bank-recent.test.ts`

**Interfaces:**
- Consumes: `currentStoreUser()` de `shared/storage`, `bankForDef`, `BankIndex` y `BankExercise` de `gym/bank`, `activeRoutine` y `GymData` de `gym/data`.
- Produces:
  - `RECENT_MAX = 12`
  - `pushRecent(list: string[], id: string, max = RECENT_MAX): string[]`: pone `id` delante, quita su copia anterior y recorta a `max`.
  - `readRecent(): string[]`: lee `apps:u:<user>:bank-recent`. Devuelve `[]` sin usuario o con un valor inválido, y filtra lo que no sea string.
  - `rememberViewed(id: string): void`: hace `pushRecent` sobre `readRecent()` y lo guarda. Sin usuario no hace nada y traga los errores de almacenamiento.
  - `yourExercises(data: GymData, index: BankIndex, recent: string[], max = RECENT_MAX): BankExercise[]`

- [ ] **Step 1: Tests que fallan** en `gym/bank-recent.test.ts`. Para el almacenamiento, sigue el patrón de `memoryStorage` y `vi.resetModules` de `last-character.test.ts`.
  - `pushRecent(['a','b','c'], 'b')` → `['b','a','c']`; `pushRecent(['a','b'], 'c', 2)` → `['c','a']`
  - Sin usuario: `rememberViewed('x')` no escribe nada y `readRecent()` devuelve `[]`.
  - Con `setStoreUser('u1')`: tras `rememberViewed('a')` y `rememberViewed('b')`, `readRecent()` devuelve `['b','a']` y la clave es `apps:u:u1:bank-recent`. Con `setStoreUser('u2')`, `readRecent()` devuelve `[]`.
  - `localStorage.setItem('apps:u:u1:bank-recent', 'nope')` → `readRecent()` devuelve `[]`. Con `'[1,"a"]'` devuelve `['a']`.
  - `yourExercises`, con un índice de muestra (como `sample` en `bank.test.ts`) y una `GymData` mínima con rutina activa `[defA(bankId 'Face_Pull'), defB(personalizado, sin equivalente), defC(bankId 'Romanian_Deadlift')]`:
    - con `recent = ['Romanian_Deadlift', 'Gone_Id']` → ids `['Romanian_Deadlift', 'Face_Pull']` (vistos primero, sin duplicar; se omiten el id desconocido y el personalizado)
    - con `max = 1` → `['Romanian_Deadlift']`
    - un def con `bankId` que es clave de `BANK_ALIASES` sale con el ejercicio al que apunta (usa un índice que contenga ese destino)
    - sin vistos y con una rutina activa sin ejercicios → `[]`

- [ ] **Step 2: Comprueba que fallan.** Ejecuta `npx vitest run gym/bank-recent.test.ts`. Esperado: FAIL, el módulo no existe.

- [ ] **Step 3: Implementa `gym/bank-recent.ts`.** Orden de la rutina: los días en orden, y dentro de cada día los ejercicios en orden. Para cada uno, `bankForDef(data.exercises[exerciseId], index)` y se omiten los `undefined`.

- [ ] **Step 4: Comprueba que pasan.** Ejecuta `npx vitest run gym/bank-recent.test.ts`. Esperado: PASS.

- [ ] **Step 5: Commit.** `feat(gym): bank remembers recently viewed exercises and lists yours`

### Task 2: Equipos de un grupo y silueta por grupo

**Files:**
- Modify: `gym/bank.ts` (añadir debajo de `bankInGroup`)
- Modify: `gym/bank-rows.ts`
- Test: `gym/bank.test.ts`, `gym/muscle-map.test.ts`

**Interfaces:**
- Produces:
  - `equipmentInGroup(index: BankIndex, group: string): { equipment: string; count: number }[]` (en `bank.ts`): número de mayor a menor; en empate, alfabético en `es`; `'Otro'` siempre al final.
  - `GROUP_FOCUS: Record<string, string>` y `groupThumbSvg(group: string): string` (en `bank-rows.ts`): `muscleThumbSvg([GROUP_FOCUS[group]])`. Valores:
    Pecho «Pectoral mayor», Espalda «Dorsal ancho», Hombro «Deltoides lateral», Trapecio «Trapecio: superior, medio e inferior», Bíceps «Bíceps», Tríceps «Tríceps», Antebrazo «Flexores de la muñeca», Abdomen «Recto abdominal», Lumbar «Erectores espinales», Cuádriceps «Cuádriceps», Femoral «Isquiotibiales», Glúteo «Glúteo mayor», Aductores y abductores «Aductores», Gemelo «Gemelos».

- [ ] **Step 1: Tests que fallan.**
  - En `bank.test.ts`: con un `sample` ampliado con dos ejercicios de Hombro más (uno `'Mancuernas'` y otro `'Otro'`), `equipmentInGroup(index, 'Hombro')` → `[{equipment:'Mancuernas',count:2},{equipment:'Polea',count:1},{equipment:'Otro',count:1}]`. `equipmentInGroup(index, 'Pecho')` → `[]`.
  - En `muscle-map.test.ts`: para cada `g` de `BANK_GROUPS`, `groupThumbSvg(g)` contiene `'is-main'`.

- [ ] **Step 2: Comprueba que fallan.** Ejecuta `npx vitest run gym/bank.test.ts gym/muscle-map.test.ts`. Esperado: FAIL, faltan las funciones.

- [ ] **Step 3: Implementa las dos funciones.** Si algún valor de `GROUP_FOCUS` no enciende una región (falla el test), ajusta el texto a una regla de `RULES` en `muscle-map.ts`. No cambies las reglas.

- [ ] **Step 4: Comprueba que pasan.** Ejecuta `npx vitest run gym/bank.test.ts gym/muscle-map.test.ts`. Esperado: PASS.

- [ ] **Step 5: Commit.** `feat(gym): equipment of a bank group and a silhouette per group`

### Task 3: Fotos perezosas en las filas

**Files:**
- Modify: `gym/bank-rows.ts`

**Interfaces:**
- Consumes: `bankImages` de `gym/bank`, `muscleThumbSvg` de `gym/muscle-map`.
- Produces:
  - `photoSlot(e: BankExercise, className: string): string`: `<span class="${className}" data-bb-photo="${id}" style="${groupStyle(e.group)}"></span>`
  - `watchPhotos(root: HTMLElement, scroller: HTMLElement | null, bank: BankIndex | undefined): IntersectionObserver | undefined`: misma forma que `watchThumbs`, con raíz `scroller` y `rootMargin: '300px 0px'`.

- [ ] **Step 1: Implementa `photoSlot` y `watchPhotos`.** Al entrar en pantalla, inserta `<img src="${bankImages(e)[0]}" alt="" loading="lazy" decoding="async" crossorigin="anonymous">` y deja de observar ese hueco. En el `error` de la imagen, sustitúyela por `muscleThumbSvg(e.focus)` (una sola vez: no se vuelve a pedir). En el `load`, añade la clase `is-loaded` al hueco, que el CSS usa para un fundido.
- [ ] **Step 2: Un solo observador para filas y carrusel.** El observador recorta por los contenedores con scroll intermedios, así que una tarjeta del carrusel fuera del lateral no cuenta como visible. Se carga al deslizar hasta ella (el `rootMargin` no se aplica a ese recorte). Con 12 tarjetas como máximo basta, así que no hay que crear otro observador. Déjalo dicho en un comentario.
- [ ] **Step 3: Comprueba que compila.** Ejecuta `npx tsc --noEmit`. Esperado: sin errores.
- [ ] **Step 4: Commit.** `feat(gym): bank rows can show the exercise photo, lazily, with the muscle map as fallback`

### Task 4: Portada, búsqueda y grupo en `bank-browser.ts`

**Files:**
- Modify: `gym/bank-browser.ts` (reescritura de las vistas de lista)
- Modify: `gym/routines.ts:669`, `gym/main.ts:503` (nuevo parámetro `data`)
- Modify: `gym/gym.css` (estilos nuevos junto a `.bb-*`, hacia la línea 986). Retira las reglas `.bb-top`, `.bb-chips`, `.bb-count`, `.bb-section` y `.bb-row` solo si ya no las usa nadie: compruébalo con grep, porque `.bb-thumb` y `.bb-text` las usa el selector.

**Interfaces:**
- Consumes: Task 1 (`readRecent`, `rememberViewed`, `yourExercises`), Task 2 (`equipmentInGroup`, `groupThumbSvg`), Task 3 (`photoSlot`, `watchPhotos`), `activeRoutine`.
- Produces: `openBankBrowser(data: GymData, start?: { exercise: BankExercise; back: () => void }): void`

Estado: `view: { kind: 'home' } | { kind: 'group'; group: string } | { kind: 'info'; bankId: string; from: 'home' | 'group' }`, `query: string`, `equipment: string | undefined` (solo en un grupo) y el scroll guardado de `home` y de `group` por separado.

- [ ] **Step 1: Cambia la firma y los dos sitios que la llaman.** En `routines.ts`, `openBankBrowser(data)`. En `main.ts`, `openBankBrowser(data, { exercise, back })`.
- [ ] **Step 2: Portada** (`home`, sin texto):
  - Cabecera «Banco de ejercicios» + «Listo».
  - Buscador con placeholder `Buscar entre ${bank.list.length} ejercicios`.
  - Si `yourExercises(...)` no está vacío, la sección «Tus ejercicios» con el nombre de la rutina activa y un `<ul>` horizontal de tarjetas `.bb-tile`. Cada tarjeta es un botón `data-bb-open` con `photoSlot(e,'bb-tile-photo')`, un punto del color del grupo y el nombre (máximo 2 líneas).
  - «Por grupo»: rejilla `.bb-groups` de botones `data-bb-group="<g>"` con `groupStyle(g)`, el nombre, el número y `groupThumbSvg(g)`.
- [ ] **Step 3: Resultados** (hay texto; en portada o en grupo):
  - Sustituyen al contenido bajo el buscador: «N resultados» + filas.
  - Cada fila `.bb-row` lleva `photoSlot(e,'bb-photo')` de 56 px, el nombre con la coincidencia en `<mark>` y «Equipo · Grupo» (en un grupo, «Equipo · músculo principal», como ahora). Escapa el HTML antes de insertar el `<mark>`.
  - Mismo orden de `matches()` que hoy. Un clic en la ✕ nativa (`search` vacío) vuelve a la portada o al grupo; ya lo hace el `input` existente.
- [ ] **Step 4: Grupo:**
  - Cabecera con `data-bb-back` y el nombre del grupo; pinta la hoja con `paintBank(body, groupColor(g))`.
  - Buscador «Buscar en <grupo>».
  - Chips `data-bb-equipment`: «Todos» + `equipmentInGroup`, con el número.
  - Filas con foto, filtradas por equipo y por texto.
  - Atrás vuelve a la portada (con su scroll guardado) y limpia el texto y el equipo. Si se abrió con `start`, la vista inicial es el grupo del ejercicio y, en la primera pantalla, atrás llama a `start.back()`, como hoy `view.kind === 'list'`.
- [ ] **Step 5: Ficha:**
  - Al abrir un ejercicio (desde una tarjeta o una fila), llama a `rememberViewed(id)` antes de pintar.
  - Atrás vuelve a `from` con su scroll y su texto.
  - El carrusel se recalcula al volver a la portada, así que el recién visto pasa a ir delante.
- [ ] **Step 6: Movimiento.**
  - Portada → grupo y grupo → ficha: la animación `forward`/`back` actual.
  - Escribir: sin animación.
  - Fotos: fundido de opacidad de 200 ms con `EASE_IOS` al tener `is-loaded`, desactivado con `prefers-reduced-motion`.
  - Pulsar tarjetas: `:active { transform: scale(.97) }`, como `.bb-row:active`.
- [ ] **Step 7: CSS.**
  - Carrusel: `overflow-x: auto`, `scroll-snap-type: x proximity`, tarjetas de 104 px con foto 4:3, sin barra visible y con el mismo `mask-image` de bordes que tenía `.bb-chips`.
  - Rejilla: `grid-template-columns: 1fr 1fr; gap: 8px`, fondo `color-mix(in srgb, var(--g) 16%, var(--surface))`.
  - Huecos de foto: fondo `var(--surface)` y `object-fit: cover`.
  - Usa las variables del tema (`--surface`, `--muted`, `--border` y `--radius`), sin colores fijos, para que funcione con todos los temas de `gym.css`.
- [ ] **Step 8: Comprueba los tipos y los tests.** Ejecuta `npm run build && npm test`. Esperado: compila y todos los tests pasan.
- [ ] **Step 9: Comprueba en el navegador** (servidor `apps`, cuenta `prueba1`, en tamaño móvil):
  - la portada muestra el carrusel con fotos y la rejilla de 14 grupos
  - escribir «remo» da 42 resultados con foto y la coincidencia resaltada
  - con «  » se ve la portada
  - Espalda → chips de equipo; Polea filtra
  - abrir un ejercicio y volver: aparece el primero del carrusel
  - desde la ficha de un ejercicio en el entreno, «Ver en el banco» entra en su grupo, en su fila, y atrás vuelve a la ficha
  - con la red cortada (sin caché), las fotos nuevas pasan al mapa muscular
  - en tema claro y oscuro, captura de pantalla de cada vista
- [ ] **Step 10: Commit.** `feat(gym): exercise bank opens on search, your exercises and muscle groups`
