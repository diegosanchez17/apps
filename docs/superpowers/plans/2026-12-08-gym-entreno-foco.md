# Entreno con ejercicio en foco: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** La vista Entreno muestra abierto un solo ejercicio (el que toca) y los demás plegados, con una cabecera compacta y un estilo más limpio.

**Architecture:**
- La regla de qué ejercicio está abierto y qué serie toca vive en un módulo puro (`gym/focus.ts`) con tests.
- `gym/main.ts` la usa al pintar y al marcar series.
- Los estilos van en `gym/gym.css`.

**Tech Stack:** TypeScript 5.8 sin framework, Vite 6, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-08-gym-entreno-foco-design.md`

## Global Constraints

- Solo un ejercicio abierto a la vez.
- Por defecto se abre el primero incompleto; una elección manual dura mientras se siga en ese día.
- Al completar el abierto, se abre el siguiente pendiente y se desplaza a la vista. Con movimiento reducido no hay animación.
- Plegar nunca borra datos.
- Una tarjeta plegada es un `<button>` con `aria-expanded`.
- Contraste AA en claro, en oscuro y en los temas.

## Review Focus

- Marcar la última serie mientras el foco está en un campo de otro ejercicio no debe robar el foco.
- Desmarcar una serie de un ejercicio plegado y completo: ese ejercicio no se abre solo.
- Cambiar de día borra la elección manual.
- Un día sin ejercicios sigue mostrando el estado vacío.
- Al volver a abrir la app con el borrador a medias, se abre el primer ejercicio incompleto.

---

### Task 1: Regla de foco

**Files:**
- Create: `gym/focus.ts`
- Test: `gym/focus.test.ts`

**Interfaces:**
- Produces:
  - `openExercise(order: string[], entries: Record<string, { done: boolean }[]>, chosen?: string): string | undefined`
  - `nextSet(sets: { done: boolean }[]): number`. Devuelve -1 si no hay serie pendiente.

- [ ] **Step 1: Escribir los tests.**
  - `openExercise` devuelve el primero incompleto.
  - Si hay `chosen` y está en `order`, devuelve `chosen`, aunque esté completo.
  - Un `chosen` que no existe se ignora.
  - Con todos completos y sin `chosen`, devuelve `undefined`.
  - `nextSet` devuelve el índice de la primera serie sin hacer.
- [ ] **Step 2:** `npx vitest run gym/focus.test.ts` → FAIL (el módulo aún no existe).
- [ ] **Step 3:** Implementar las dos funciones.
- [ ] **Step 4:** Volver a ejecutar → PASS.

### Task 2: Pintado y comportamiento en `main.ts`

**Files:** Modify: `gym/main.ts` (`renderHero`, `renderExercise`, `renderWorkout`, `toggleSet`, manejador de clics, cambio de día).

- [ ] **Estado del foco:** `let chosenExerciseId: string | undefined`. Se vacía al cambiar de día (`data-day`) y al terminar el entreno.
- [ ] **`renderHero`:**
  - Nombre del día y foco.
  - «Ejercicio N de M», donde N es la posición del abierto. Con todos hechos, «Todo hecho».
  - Barra fina con `--pct` igual a las series hechas entre el total.
  - Se mantiene `updateRing` adaptado para que actualice la barra y el texto.
- [ ] **`renderExercise(…, open: boolean)`:**
  - Abierto: la tarjeta actual con la clase `is-open`. La serie de `nextSet` lleva la clase `next`.
  - Plegado: `<button class="card exercise is-folded" data-open="${id}" aria-expanded="false">`, con el número o el ✓, el nombre y `hechas/total`.
- [ ] **Clic en `data-open`:** guarda `chosenExerciseId`, vuelve a pintar y desplaza la tarjeta a la vista.
- [ ] **`toggleSet`:**
  - Tras marcar, mueve la clase `next` dentro de la tarjeta.
  - Si el ejercicio acaba de completarse y era el abierto: vacía `chosenExerciseId`, vuelve a pintar la lista y desplaza el nuevo abierto con `scrollIntoView({ block: 'start', behavior })`, donde `behavior` es `auto` con movimiento reducido.
  - Desmarcar en uno plegado no cambia el abierto (no puede pasar: las series plegadas no se ven).
- [ ] `npx tsc --noEmit -p .` → sin errores.

### Task 3: Estilos

**Files:** Modify: `gym/gym.css`.

- [ ] **Cabecera:** compacta, con el título en `--display` y la barra de progreso del color del día.
- [ ] **Tarjetas:**
  - `.exercise.is-open`: borde de 1,5 px con `--day` y fondo `--day-softer`.
  - `.exercise.is-folded`: una fila, sin sombra. Con `.complete`, apagada (texto `--muted`).
- [ ] **Series:** campos de 48 px de alto con números de 18 px. La fila `.set.next` lleva fondo `--day-soft` y el check con contorno `--day-ink`.
- [ ] **Entrada:** la tarjeta abierta aparece con una animación corta de opacidad y altura, solo si no hay movimiento reducido.

### Task 4: Comprobar

- [ ] `npx vitest run` → todo en verde.
- [ ] **Navegador a 375×812, en claro y en oscuro.** Comprobar con datos de prueba en el día, sin tocar datos reales:
  - Marcar las series de un ejercicio: el siguiente se abre y sube a la vista.
  - Tocar un ejercicio plegado lo abre.
  - Cambiar de día vuelve al primer ejercicio incompleto.
