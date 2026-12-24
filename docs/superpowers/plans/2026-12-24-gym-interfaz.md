# Gimchop: interfaz nueva (dirección A) — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dar a Gimchop el menú de cuatro pestañas, la portada con el entreno que toca y un solo lenguaje visual, sin cambiar datos ni reglas.

**Architecture:** Las decisiones (qué pestaña, qué pantalla es madre de cuál, qué enseña la portada, cuánto suma «+») van en módulos puros con pruebas. `main.ts` solo une y reparte clics. El aspecto nuevo entra por `gym/ui.css`, cargado después de `gym.css`; lo viejo se borra al final.

**Tech Stack:** TypeScript, Vite, Vitest, CSS, sin framework.

**Spec:** `docs/superpowers/specs/2026-12-24-gym-interfaz-design.md`

## Global Constraints

- Rama `interfaz-a`. Commits locales por tarea; sin push ni publicar hasta que la persona lo pida.
- No cambian los datos guardados, la sincronización, las monedas ni las reglas de entrenamiento.
- Colores solo con las variables que existen (`--bg`, `--surface`, `--surface-2`, `--text`, `--muted`, `--border`, `--sand-3`, `--danger`); botón principal: fondo `--text`, letra `--bg`. El texto sobre un color de día lo da `paintFor()`.
- Formas: 28 px bloques y hojas, 20 px tarjetas medianas, 14 a 16 px botones y miniaturas, 99 px pastillas y barra. Botón principal, 56 px; todo lo que se toca, 44 px o más.
- Letra: Archivo ancha (`font-stretch: 125%`, 800) a 31, 25 y 28 px; Montserrat a 17, 15 y 13 a 14 px. Nada por debajo de 12 px.
- Editar, duplicar y borrar: iconos en caja de 44 px, sin texto.
- Contraste 4,5:1 en texto y 3:1 en iconos. Sin desplazamiento lateral desde 320 px. Con «reducir movimiento», solo fundidos.
- Textos en español; código y comentarios en inglés. Nunca se compara a los amigos.

## Review Focus

- Un entreno a medias de hace días no tapa el que toca ni se pierde (Task 2).
- Bajar los kilos hasta nada guarda vacío, no «0», salvo en asistidos (Task 4).
- Corregir los kilos de una serie ya hecha no la desmarca ni reinicia el descanso (Task 5).
- Salir del editor de rutina por la barra, con cambios, sigue preguntando (Task 1).
- Un día con doce ejercicios: la tira enseña siempre el abierto y no ensancha la página (Task 5).

---

## Parte 1. Base y menú

### Task 1: Pestañas, pantallas madre y aspecto base

**Files:** Create `gym/screens.ts`, `gym/screens.test.ts`, `gym/ui.css`. Modify `gym/nav.ts`, `gym/nav.test.ts`, `gym/main.ts`, `gym/profile.ts`, `gym/profile.test.ts`, `gym/routine-leave.test.ts`, `shared/icons.ts`.

**Interfaces — Produces:**
- `type View = 'workout' | 'history' | 'stats' | 'days' | 'routines' | 'shop' | 'profile' | 'settings' | 'medals' | 'friends' | 'plaza'`
- `parentOf(view: View): View | undefined` — `routines`→`workout`; `shop`, `settings`, `medals`→`profile`; `plaza`→`friends`; el resto, `undefined`.
- `titleOf(view: View): string` — Entreno, Progreso, Rutinas, Tienda, Minimi, Ajustes, Logros, Amigos, Plaza Minimi.
- `NavId = 'workout' | 'stats' | 'profile' | 'friends'`; `navFor(view)`; `navHtml(current, avatar)`.
- Acción única `data-action="back"` (a la madre) y `data-action="open" data-view="…"` (a una hija), en vez de `toggleSettings`, `toggleMedals` y `toggleFriends`. La plaza conserva su entrada propia.
- Clases en `ui.css`: `.go` (principal), `.go.is-soft`, `.pill`, `.ic`, `.chips`, `.seg`, `.li`, `.x` (cifra o título ancho), `.block`.

- [ ] Pruebas: pestañas `['Entreno', 'Progreso', 'Minimi', 'Amigos']`; `navFor('routines')` es `workout`, `navFor('shop')` y `navFor('settings')` son `profile`, `navFor('plaza')` es `friends`, `navFor('days')` es `stats`; `parentOf` como arriba; una pestaña con `aria-current`; tres iconos enteros más la cara. Fallan.
- [ ] Implementar `screens.ts` y `nav.ts`. Pasan.
- [ ] Cabecera: `<h1>` a la izquierda (31 px en las cuatro primeras pantallas, 25 px con flecha), acción a la derecha, línea fina solo con la página bajada. Entreno lleva a la derecha el botón con el nombre de la rutina activa (`open`, `routines`); Minimi, monedas (`open`, `shop`) y Ajustes; Amigos, campana y «+».
- [ ] Barra: cuatro columnas, pastilla `--text` que se desliza 220 ms a la activa. El número de solicitudes, en Amigos («Amigos, solicitudes de amistad: 2»). Tocar la pestaña activa vuelve a su primera pantalla.
- [ ] `leaveRoutine()` envuelve la barra, `back` y `open`. Al volver, el foco va a lo que abrió la pantalla.
- [ ] Perfil sin la tarjeta de Amigos. `npx vitest run gym/nav.test.ts gym/screens.test.ts gym/profile.test.ts gym/routine-leave.test.ts` y `npx tsc --noEmit`: en verde.
- [ ] Navegador a 320, 375 y 430 px, claro y oscuro: ir y volver por las once pantallas. Commit.

## Parte 2. Entreno

### Task 2: Qué enseña la portada

**Files:** Create `gym/today-home.ts`, `gym/today-home.test.ts`.

**Interfaces — Produces:**
- `type HomeState = { kind: 'blank' } | { kind: 'empty' } | { kind: 'going' | 'next'; day: RoutineDay } | { kind: 'done'; session: Session }`
- `homeState(data: GymData, now: Date): HomeState`
- `otherDays(data: GymData, state: HomeState, now: Date): RoutineDay[]`
- `goingDay(data: GymData, now: Date): RoutineDay | undefined` — `lastSetAt` de hace menos de 12 h y alguna serie marcada; si hay varios, el último.

- [ ] Pruebas: sin rutina, `blank`; rutina sin ejercicios, `empty`; marcada hace 11 h 59 min, `going`, y hace 12 h, `next`; borrador con kilos escritos y nada marcado, `next`; a medias y otro terminado hoy, `going`; terminado hoy, `done` con la última sesión; tras hacer el día 2 de 4, `otherDays` da 3, 4, 1, 2; con un solo día hecho, ese mismo; en `next`, los demás en el orden de la rutina. Fallan.
- [ ] Implementar. Pasan. Commit.

### Task 3: Portada

**Files:** Create `gym/today-home-view.ts`, `gym/today-home-view.test.ts`. Modify `gym/main.ts`, `gym/buddy.ts`, `gym/buddy.test.ts`, `gym/settings.ts`, `gym/settings.test.ts`, `gym/progress.ts`, `gym/ui.css`.

**Interfaces — Consumes:** Task 2. **Produces:** `renderHome(data: GymData, bank: BankIndex | undefined, now: Date): string`; `perchHtml(data, now)` sentado siempre, con su frase; `weekStrip(data, now): string`.

- [ ] Pruebas: `going` dice «A medias, 6 de 16 series» y «Seguir»; `next`, «Empezar»; `done`, «Lo siguiente» y el día de hoy al final con «hoy»; con ocho ejercicios salen cinco figuras y la quinta dice «+3»; el nombre del día va escapado; un borrador viejo sale en la lista con «A medias, 3 de 15 series». Fallan.
- [ ] Implementar y quitar `renderChooser`, `SPOTS` y las posturas que ya no se usan. `pickedToday()` entra directo con el día elegido hoy o `goingDay()`.
- [ ] Quitar `markToday` de Ajustes y de `GymSettings`; un valor guardado se ignora (prueba).
- [ ] `finishWorkout()` vuelve a `workout` en vez de a `history`; los avisos dicen «míralo en Minimi». Pasan. Commit.

### Task 4: Cuentas de − y +

**Files:** Create `gym/set-steps.ts`, `gym/set-steps.test.ts`.

**Interfaces — Produces:**
- `stepWeight(text: string, by: 1 | -1, step: number, assisted: boolean): string`
- `stepReps(text: string, by: 1 | -1): string`
- `shownSet(set: SetLog, previous: SetLog | undefined): { weight: string; reps: string }`

- [ ] Pruebas: `stepWeight('42', 1, 2, false)` es `'44'`; `('42,5', 1, 2.5, false)` es `'45'`; `('2', -1, 2, false)` es `''`; `('', 1, 2.5, false)` es `'2.5'`; `('', -1, 5, false)` es `''`; asistido `('5', -1, 5, true)` es `'0'` y `('0', -1, 5, true)` es `'0'`; `stepReps('1', -1)` es `''` y `stepReps('', 1)` es `'1'`; `shownSet` usa lo de la última vez solo en lo que está vacío. Fallan.
- [ ] Implementar con `parseNumber`. Pasan. Commit.

### Task 5: Pantalla de entrenar

**Files:** Create `gym/workout-view.ts`, `gym/workout-view.test.ts`. Modify `gym/main.ts`, `gym/ui.css`.

**Interfaces — Consumes:** Task 4. **Produces:** `stripHtml(rows, entries, open, names, picture): string`; `exerciseHtml(view: ExerciseView): string`, con `ExerciseView` = fila, series, anteriores, serie abierta, nota de la rutina, avisos y menú.

- [ ] Pruebas: una sola serie en grande, la primera sin hacer; por lados alternos dice «Izq»/«Der» y «Derecha hecha», y en bloque hay dos títulos; la nota de la rutina sale siempre; saltado enseña «Hoy no lo haces», «Recuperar» y «Siguiente»; terminado enseña «Siguiente: …» o «Terminar entreno»; los kilos vacíos enseñan «–»; la tira marca el abierto con `aria-current`. Fallan.
- [ ] Implementar. `selectedSet` guarda la serie abierta a mano; se olvida al marcarla, al pulsar «Listo» o al cambiar de ejercicio.
- [ ] − y + guardan en el borrador sin marcar; manteniendo pulsado repiten tras 400 ms cada 90 ms. El `change` de repeticiones marca como hoy; en una serie ya hecha solo guarda.
- [ ] Conservar `toggleSet`, descanso, avance solo tras 450 ms, «Deshacer», notas y foco. El descanso no tapa la serie abierta.
- [ ] Navegador con datos de ejemplo: entreno entero, por lados, sin peso, asistido, saltar, cambiar, añadir, doce ejercicios, teclado abierto, 320 px. Commit.

## Parte 3. Rutinas

### Task 6: Lista, nueva rutina, editor y banco

**Files:** Create `gym/new-routine-sheet.ts`. Modify `gym/routines.ts`, `gym/bank-browser.ts`, `gym/bank-views.ts`, `gym/ui.css`, sus pruebas.

- [ ] Pruebas: la lista enseña el enfoque de cada día; «Nueva rutina» abre la hoja con «La hago yo» y «Que me la haga la app»; ya no hay `makerButton`; el editor conserva `rt-day-edit` y `rt-day-remove`; el banco conserva «Tu rutina» y «Vistos hace poco». Fallan.
- [ ] Implementar. Arrastrar días y ejercicios, archivadas, duplicar y preguntar al salir siguen igual. Pasan.
- [ ] Navegador: crear de las dos formas, editar, ordenar, salir con cambios. Commit.

## Parte 4. Progreso

### Task 7: General, Por entreno e Historial

**Files:** Modify `gym/progress.ts`, `gym/progress.test.ts`, `gym/muscles.ts`, `gym/main.ts`, `gym/ui.css`.

**Interfaces — Produces:** `renderTotals(data: GymData, now: number): string`.

- [ ] Pruebas: entrenos, horas y semanas seguidas; «mejor racha: 14» solo si supera la actual; la gráfica dice «2 de 4 esta semana, 2 h 13 min» y conserva media, objetivo y el cambio a Tiempo; las series por músculo conservan sus grupos y lo no entrenado; ya no sale «Esta semana» como tarjeta. Fallan.
- [ ] Implementar y dar forma nueva a las tres partes, con la fecha del Historial en el color del día. Pasan.
- [ ] Navegador: con datos y sin ninguno. Commit.

## Parte 5. Minimi y Amigos

### Task 8: Minimi, Logros y Ajustes

**Files:** Modify `gym/profile.ts`, `gym/character-editor.ts`, `gym/settings.ts`, sus pruebas, `gym/home.css`, `gym/ui.css`.

**Interfaces — Produces:** `CharacterEditorOptions.tab?: 'ropa' | 'casa'` y `focusPets?: boolean`.

- [ ] Pruebas: accesos Ropa, Casa, Mascota y Tienda; sin totales ni semana; Ajustes sin «Tu Minimi» y con el nombre de usuario. Fallan.
- [ ] Implementar. Tocar al Minimi, la mascota y la frase siguen igual. Pasan. Navegador. Commit.

### Task 9: Tienda y Amigos

**Files:** Modify `gym/shop-view.ts`, `gym/friends-view.ts`, sus pruebas, `gym/friends.css`, `gym/plaza.css`, `gym/ui.css`.

**Interfaces — Produces:** `renderShop(data: GymData, family: ShopKind): string`.

- [ ] Pruebas: una familia cada vez y seis pastillas; lo que no alcanza dice «te faltan 5»; Amigos empieza por la plaza y conserva vacío, cargando y «Reintentar». Fallan.
- [ ] Implementar. La entrada a la plaza sigue creciendo desde su tarjeta. Pasan. Navegador. Commit.

## Parte 6. Repaso

### Task 10: Lo demás y limpieza

**Files:** Modify `gym/gym.css`, `gym/character.css`, `gym/cheers.css`, `gym/ui.css`, hojas de los juegos.

- [ ] Formas nuevas en hojas, avisos, preguntas, editor del Minimi, juegos y fichas.
- [ ] Contraste medido en claro, oscuro y los diez temas con un guion que recorre las pantallas; arreglar lo que no llegue.
- [ ] Borrar de `gym.css` las reglas que no usa ningún archivo de `gym/`.
- [ ] `npm run build` y todas las pruebas en verde. Revisión de la rama entera por alguien que no la ha escrito. Commit.
