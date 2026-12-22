# Gimchop: cambios solo para hoy — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Cambiar, saltar y añadir ejercicios en el entreno abierto sin tocar la rutina.

**Architecture:** El borrador (`Session`) guarda los cambios en `today`; `gym/today.ts` (puro) saca de la rutina y el borrador la lista de ejercicios de hoy, y la pantalla del entreno trabaja con ella. El selector de `exercise-sheet.ts` se reutiliza sobre una rutina virtual, así que la real no se toca.

**Tech Stack:** TypeScript, Vite, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-22-gym-cambios-hoy-design.md`

## Global Constraints

- La rutina guardada no cambia nunca por una acción de «solo hoy».
- Ninguna serie hecha se pierde al cambiar, saltar, recuperar o deshacer.
- Añadidos: 3 × 8-12, 90 s de descanso. Cambiados: repeticiones y descanso del original, series que faltaban (mínimo 1).
- Iconos con `.icon-act`; textos en español; sin confirmación previa, con «Deshacer».
- Sin commits hasta que se pidan. No tocar `biblioteca/`, `gym/cloud*`, `vite.config.ts`, `tsconfig.json` ni `package*.json` (trabajo de otra sesión).

## Review Focus

- Cambios hechos un día sin llegar a marcar ninguna serie: otro día, la rutina sale limpia (Task 1).
- Volver al ejercicio original cuando los dos tienen series hechas: ninguno se duplica ni pierde series (Task 1).
- Rutina editada a mitad del entreno: el ejercicio cambiado desaparece o el añadido ya está; nada se repite (Task 1).
- Unilateral con un solo lado hecho al saltar: el par se conserva (Task 1).
- Pulsar «Deshacer» con el entreno ya terminado: no hace nada ni crea otro borrador (Task 4).

---

### Task 1: Lógica de los cambios de hoy

**Files:** Create `gym/today.ts`, `gym/today.test.ts`. Modify `gym/data.ts` (`Session.today`, `fixSession`).

**Interfaces — Produces:**
- `interface TodayChanges { at: string; stopped?: string[]; extra?: { exercise: RoutineExercise; after?: string }[] }`
- `fixToday(raw: unknown): TodayChanges | undefined`
- `interface TodayRow { exercise: RoutineExercise; extra: boolean; stopped: boolean; skipped: boolean }`
- `todayRows(day: RoutineDay, draft: Session): TodayRow[]` — `skipped`: parado sin series; el que fue sustituido y no tiene series no sale.
- `todayDay(day: RoutineDay, draft: Session): RoutineDay` — las filas no saltadas.
- `syncToday(draft: Session, day: RoutineDay, catalog: Record<string, ExerciseDef>, now: Date): void` — caduca los cambios de otro día sin series hechas y ajusta filas (sustituye a `syncDraft` en el entreno).
- `skipToday(draft, day, id, now): void`, `resumeToday(draft, id): void`, `swapToday(draft, day, from, to, now): void`, `addToday(draft, day, ids, now): void`, `canSkip(draft, day, id): boolean`

- [x] Tests en `gym/today.test.ts`: sin cambios es la rutina; cambiar sin series ocupa el sitio y hereda reps y descanso; cambiar con 2 de 4 deja 2 y da 2; cadena A→B→C; volver al original; volver con series en ambos; saltar sin y con series; quitar un añadido; recuperar; `canSkip`; par unilateral a medias; añadir varios, repetidos y saltados; caducidad; rutina editada; la rutina no cambia; `fixToday` con datos rotos.
- [x] `npx vitest run gym/today.test.ts` → falla (no existe el módulo).
- [x] Implementar.
- [x] `npx vitest run gym/today.test.ts gym/data.test.ts` → pasa.

### Task 2: Volumen de todo lo hecho

**Files:** Modify `gym/progress.ts` (`sessionVolume(data, session)`), `gym/progress.test.ts`.

- [x] En «is per routine and day», el entreno `d` pasa a valer 4560 (`70 × 8 + 500 × 8`); añadir «leaves assisted exercises out». Falla.
- [x] Sumar sobre `Object.keys(session.entries)`. Pasa.

### Task 3: Selector para hoy

**Files:** Modify `gym/exercise-sheet.ts`.

**Interfaces — Produces:** `openTodayPicker(ctx: RoutinesContext, day: RoutineDay, from: string | undefined, onPick: (ids: string[]) => void): void`

- [x] `openExerciseSheet` acepta un `onPick` opcional: abre en el selector, con cruz en vez de volver, y al elegir guarda el catálogo, cierra y llama a `onPick` sin pasar por los campos. `openTodayPicker` lo llama sobre una rutina virtual con los ejercicios de hoy no parados.
- [x] `npx tsc --noEmit` → limpio.

### Task 4: Controles en el entreno

**Files:** Modify `gym/main.ts`, `gym/gym.css`, `shared/icons.ts` (`swap`, `skip`).

- [x] La pantalla del entreno, el total de series, «¿Qué toca?» y `finishWorkout` usan `todayDay`; al guardar se quita `today`.
- [x] Tarjeta: ⇄ y ⤼ junto a «Nota» (no si está terminada), etiqueta «Solo hoy» sin lápiz en los de hoy, «Recuperar» en los parados, fila «Hoy no», botón «Añadir ejercicio, solo hoy».
- [x] Avisos con «Deshacer»; si el borrador ya no es el mismo, no hace nada.
- [x] Tests y `tsc` limpios.

### Task 5: Comprobación

- [x] Suite completa, `tsc` y compilación.
- [x] Navegador con `prueba1`, 375 px, claro y oscuro: cambiar con y sin series, saltar, recuperar, añadir, deshacer, terminar; la rutina sigue igual.
