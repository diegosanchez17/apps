# Gimnasio: menú «Rutinas» Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Varias rutinas editables desde el móvil (una activa), con catálogo común de ejercicios, sin perder historial.

**Architecture:** Un módulo de datos puro (`gym/data.ts`) con tipos, migración v1→v2 y operaciones inmutables-o-in-place sobre `GymData`, todo testeado con Vitest. `main.ts`/`progress.ts` pasan a leer la rutina activa y el catálogo. Una vista nueva `routines` (lista + editor + hojas inferiores) en `gym/routines.ts`, con el patrón actual de render por strings y delegación de eventos.

**Tech Stack:** TypeScript 5.8, Vite 6, Vitest 5 (entorno node), sortablejs 1.15, `shared/*` (icons, motion, toast, color, html, storage).

**Spec:** `docs/superpowers/specs/2026-12-05-gym-rutinas-design.md`

## Global Constraints

- Sin dependencias nuevas; reordenar con `sortablejs` como en `viajes/views/itinerary.ts`.
- Datos en `createStore<GymData>('gym', …)`; export/import siguen exportando el objeto entero.
- Textos de UI en español. Prácticas de diseño: Emil Kowalski (animaciones cortas, ease-out, `prefersReducedMotion`), Impeccable, Taste.
- Ids existentes de la semilla se conservan (`quads`, `push`, `glutes`, `pull`, `bench`, `hack-squat`, …). Id de la rutina semilla: `rutina-03`, nombre `Rutina 03`.
- Descansos ofrecidos: 60, 90, 120, 150, 180 s; un valor fuera de la lista se muestra como chip extra seleccionado.
- Series: 1–10.
- Nunca se borran entradas del catálogo ni sesiones.

## Review Focus

1. Importar una copia antigua (sin `version`, con `draft` legado y sesiones `demo`) → migra, sin perder sesiones reales. *(Task 1 test `migrates legacy backup with draft and demo sessions`)*
2. Sesión con un ejercicio que ya no está en ningún día ni en la semilla → sigue en historial y récords con nombre provisional. *(Task 1 `unknown exercise ids get provisional catalog entries`; Task 3 `historyItems lists entries not in the day`)*
3. Editar la rutina con un entreno a medias (series 3→4 y 4→2 con filas rellenas) → no se pierde nada apuntado. *(Task 2 `syncDraft pads and trims only empty rows`)*
4. Activar una rutina recién duplicada → «Hoy» sugiere su primer día aunque la anterior tenga sesiones con los mismos ids de día. *(Task 2 `nextDayId ignores sessions from other routines`)*
5. Rutina activa sin días o día sin ejercicios → Entreno muestra un vacío con enlace al editor, no revienta. *(Task 3 step 5, Task 7 check)*

---

### Task 1: Modelo de datos y migración

**Files:**
- Create: `gym/data.ts`, `gym/data.test.ts`
- Modify: `gym/routine.ts` (pasa a semilla)

**Interfaces:**
- Produces (en `gym/data.ts`):
  - tipos `SetLog`, `Session` (+ `routineId: string`, `day?: { name: string; color: string }`), `ExerciseDef { id; name; hidden?: boolean }`, `RoutineExercise { exerciseId; sets; reps; restSeconds; notes? }`, `RoutineDay { id; name; shortName?; focus; color; exercises: RoutineExercise[] }`, `Routine { id; name; createdAt; activatedAt?; archived?; days }`, `GymData { version: 2; sessions; drafts; exercises: Record<string, ExerciseDef>; routines; activeRoutineId }`.
  - `migrate(raw: unknown): GymData`
  - `activeRoutine(data): Routine`, `findRoutine(data, id)`, `findDay(data, routineId, dayId): RoutineDay | undefined`, `exerciseName(data, id): string`, `draftKey(routineId, dayId): string` → `` `${routineId}:${dayId}` ``.
- `gym/routine.ts` exporta `SEED_ROUTINE: Routine` y `SEED_EXERCISES: ExerciseDef[]` (mismos datos que hoy; descansos 150 y 75).

- [ ] **Step 1: Tests** en `gym/data.test.ts`:
  - `migrates empty storage to seed`: `migrate({sessions:[],drafts:{}})` → `version 2`, `activeRoutineId 'rutina-03'`, 4 días, `exercises.bench.name === 'Press banca plano con barra'`.
  - `migrates legacy backup with draft and demo sessions`: entrada con `sessions:[{id:'a',dayId:'push',…},{…demo:true}]`, `draft:{dayId:'quads',…}` → 1 sesión con `routineId 'rutina-03'` y `day.name 'Empuje'`; `drafts['rutina-03:quads']` existe.
  - `unknown exercise ids get provisional catalog entries`: sesión con `entries['incline-db-press']` → `exercises['incline-db-press'].name === 'incline-db-press'`.
  - `is idempotent`: `migrate(migrate(x))` deep-equals `migrate(x)`.
  - `accepts v2 data untouched` (incluye otra rutina activa).
- [ ] **Step 2:** `npx vitest run gym/data.test.ts` → FAIL (módulo no existe).
- [ ] **Step 3: Implementar** tipos, semilla y `migrate`. Sesiones `demo` se descartan (como `normalize` hoy).
- [ ] **Step 4:** `npx vitest run gym/data.test.ts` → PASS.
- [ ] **Step 5: Commit** `Gym: routines data model and v2 migration`.

### Task 2: Operaciones sobre rutinas

**Files:** Modify `gym/data.ts`, `gym/data.test.ts`

**Interfaces (Produces, todas mutan `data` in place y devuelven lo creado cuando aplica):**
- `nextDayId(data): string | undefined` — día siguiente al de la última sesión **con `routineId` activo**; si no hay, el primero; `undefined` si la rutina no tiene días.
- `createRoutine(data, name: string): Routine` (un día vacío «Día 1»), `duplicateRoutine(data, id): Routine` (nombre `«<nombre> (copia)»`, nuevos ids de rutina, mismos ids de día y `exerciseId`), `activateRoutine(data, id): void` (fija `activatedAt`, quita `archived`), `removeRoutine(data, id): 'archived' | 'deleted'` (lanza si es la activa).
- `addDay(data, routineId): RoutineDay` (color = primer color de `DAY_COLORS` no usado), `updateDay(data, routineId, dayId, patch)`, `removeDay`, `moveDay(data, routineId, from: number, to: number)`.
- `addExercise(data, routineId, dayId, ex: RoutineExercise)` (lanza si el `exerciseId` ya está en el día), `updateExercise(…, index, patch)`, `removeExercise(…, index): RoutineExercise`, `insertExercise(…, index, ex)` (para deshacer), `moveExercise(…, from, to)`.
- `createExerciseDef(data, name): ExerciseDef` (reutiliza uno existente si el nombre coincide sin mayúsculas/acentos), `renameExercise(data, id, name)`, `setExerciseHidden(data, id, hidden)`, `isExerciseInUse(data, id): boolean` (en algún día de alguna rutina).
- `syncDraft(draft: Session, day: RoutineDay): void` — crea filas para ejercicios nuevos; para cada ejercicio rellena o recorta hasta `sets` quitando solo filas vacías del final.
- `DAY_COLORS: string[]` — `['#10b981','#84cc16','#ef4444','#eab308','#3b82f6','#8b5cf6','#ec4899','#f97316']` (comprobar legibilidad con `paintFor` en Task 5).

- [ ] **Step 1: Tests**: `duplicateRoutine keeps exercise ids`, `removeRoutine archives when sessions exist`, `removeRoutine deletes when unused`, `removeRoutine throws on active`, `nextDayId ignores sessions from other routines`, `nextDayId undefined for empty routine`, `addExercise rejects duplicate in day`, `createExerciseDef reuses 'press banca plano con barra' for 'Press Banca Plano con barra'`, `moveExercise reorders`, `syncDraft pads and trims only empty rows` (`[lleno, vacío, vacío, vacío]` con `sets 2` → `[lleno, vacío]`; `[lleno, lleno, vacío, lleno]` con `sets 2` → sin cambios, 4 filas; 3 filas con `sets 5` → 5; ejercicio nuevo en el día → 3 filas vacías si `sets 3`).
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** implementar.
- [ ] **Step 4:** `npx vitest run gym` → PASS.
- [ ] **Step 5: Commit** `Gym: routine editing operations`.

### Task 3: Entreno, Historial y Estadísticas sobre el nuevo modelo

**Files:** Modify `gym/main.ts`, `gym/progress.ts`; Create `gym/progress.test.ts`

**Interfaces:**
- Consumes: todo lo de Tasks 1-2.
- Produces: `historyItems(data, session): { id: string; name: string; sets: SetLog[] }[]` (en `progress.ts`), `findRecords(data): RecordEvent[]` (ahora recibe `GymData`; `RecordEvent.exercise` pasa a `{ id; name }` y `day` a `{ name; color }`), `renderProgress(data, day: RoutineDay)`, `formatRestLabel(seconds): string` (`150 → '2:30'`, `60 → '1:00'`).

- [ ] **Step 1: Tests** en `gym/progress.test.ts`: `historyItems lists entries not in the day` (orden: los del día en su orden, luego el resto), `historyItems uses snapshot when day removed` (via helper `sessionDay(data, session)`), `findRecords spans routines` (bench 60→62.5 en dos rutinas = 1 récord), `volume is per routine and day`, `formatRestLabel`.
- [ ] **Step 2:** run → FAIL.
- [ ] **Step 3:** Cambiar `progress.ts`: recorrer `session.entries` + catálogo; `WEEKLY_GOAL` → `activeRoutine(data).days.length` (mín. 1); volumen filtrando `(routineId, dayId)`.
- [ ] **Step 4:** Cambiar `main.ts`: `store.load()` → `migrate`; import → `migrate`; `ROUTINE` → `activeRoutine(data).days`; drafts por `draftKey`; `ensureDraft` usa `syncDraft`; `finishWorkout` guarda `routineId` y `day: { name, color }`; «Última»/«Sube el peso» = última sesión con entradas de ese `exerciseId` en cualquier rutina; etiqueta de descanso con `formatRestLabel`; nombres de ejercicio desde el catálogo.
- [ ] **Step 5:** Rutina activa sin días o día sin ejercicios: Entreno muestra `card empty` «Esta rutina aún no tiene ejercicios» con botón `data-action="edit-routine"`; sin pestañas vacías.
- [ ] **Step 6:** `npm test` y `npm run build` → PASS sin errores de tipos.
- [ ] **Step 7: Commit** `Gym: workout, history and stats read routines from data`.

### Task 4: Vista «Rutinas» (lista)

**Files:** Create `gym/routines.ts`; Modify `gym/main.ts` (VIEWS + drawer + render), `gym/gym.css`

**Interfaces:**
- Produces: `renderRoutines(state: RoutinesState, data: GymData): string`, `handleRoutinesClick(target: HTMLElement, ctx: RoutinesContext): boolean`, `type RoutinesState = { screen: 'list' } | { screen: 'edit'; routineId: string; dayId?: string }`, `RoutinesContext { data; state; persist(): void; rerender(animate?: boolean): void; goWorkout(): void }`.
- `VIEWS.routines = { label: 'Rutinas', icon: icon('list') }`. La vista `routines` oculta las pestañas de días del header y el footer.

- [ ] **Step 1:** Lista según boceto: activa arriba con borde del color de su primer día, «N días · desde <mes año>», puntos de color, botones Editar / Duplicar; resto (no archivadas) con Editar / Activar / ⋯ (Duplicar, Borrar); sección «Archivadas» plegada si hay; «+ Nueva rutina».
- [ ] **Step 2:** Acciones: Duplicar → abre editor de la copia; Activar → toast «Rutina activada» y vuelve a Entreno en su primer día; Borrar → `confirm` y toast «Rutina archivada»/«Rutina borrada».
- [ ] **Step 3:** `npm run build` → PASS; comprobar en navegador (Task 7 lo repasa).
- [ ] **Step 4: Commit** `Gym: routines list in side menu`.

### Task 5: Editor de rutina (días y lista de ejercicios)

**Files:** Modify `gym/routines.ts`, `gym/gym.css`

- [ ] **Step 1:** Cabecera `‹ <nombre>` (vuelve a lista) con nombre editable (`input` con `data-field="routine-name"`, guarda en `change`) y estado «Guardado».
- [ ] **Step 2:** Pestañas de días (mismo estilo `.day-tab`) + pestaña «+» (`addDay`). Tocar la activa abre la hoja del día: nombre, nombre corto, enfoque, color (chips de `DAY_COLORS`), «Quitar día» con `confirm`. Pestañas reordenables con Sortable (`delay: 150` en táctil para no romper el scroll horizontal).
- [ ] **Step 3:** Filas de ejercicio (`grip`, nombre del catálogo, `«{sets} × {reps} · {formatRestLabel}»`, `chevron`), Sortable con `handle: '.grip'`; «+ Añadir ejercicio».
- [ ] **Step 4:** Hoja inferior genérica en `routines.ts`: `openSheet(html)`, `closeSheet()`; fuera de `#app` como el drawer, `inert`, foco al abrir, Escape y fondo cierran, animación con `transform` (entra 300 ms, sale 200 ms, ease-out; sin animación con `prefersReducedMotion`).
- [ ] **Step 5:** `npm run build` → PASS. **Commit** `Gym: routine editor with days and exercise list`.

### Task 6: Hoja del ejercicio

**Files:** Modify `gym/routines.ts`, `gym/gym.css`

- [ ] **Step 1:** Campo «Ejercicio» con buscador sobre catálogo no oculto (filtra sin acentos/mayúsculas; los ya presentes en el día salen deshabilitados) y «Crear "<texto>"». Elegir otro sustituye el `exerciseId` de esa fila.
- [ ] **Step 2:** Lápiz junto al nombre → renombrar con aviso «Se cambia en todas las rutinas y en el historial». En el buscador, los ejercicios con `!isExerciseInUse` muestran acciones Renombrar / Ocultar.
- [ ] **Step 3:** Series (stepper 1–10), Repeticiones (texto, `inputmode="text"`), Descanso (chips 60/90/120/150/180 + extra si aplica), Nota. Cada cambio llama a `updateExercise` + `persist` y refresca la fila.
- [ ] **Step 4:** «Quitar del día» → `removeExercise` + toast con «Deshacer» (`insertExercise`). Si `showToast` no admite acción, añadir parámetro opcional `action?: { label: string; onClick(): void }` en `shared/toast.ts` sin romper `viajes`.
- [ ] **Step 5:** `npm test`, `npm run build` → PASS. **Commit** `Gym: exercise sheet with catalog picker`.

### Task 7: Verificación en navegador

- [ ] **Step 1:** `preview_start` del dev server (`.claude/launch.json` → `npm run dev`), abrir `/gym/` en viewport móvil.
- [ ] **Step 2:** Con datos existentes: Entreno igual que antes (4 días, mismos ejercicios, historial intacto).
- [ ] **Step 3:** Recorrido: Duplicar Rutina 03 → cambiar un ejercicio, añadir uno nuevo, reordenar, cambiar series → Activar → Entreno refleja cambios y «Última» sigue para el press banca → terminar entreno → Historial y Estadísticas correctos → volver a activar Rutina 03.
- [ ] **Step 4:** Exportar e importar copia; consola sin errores; modo oscuro y claro.
- [ ] **Step 5:** Captura del editor y la lista como prueba.
