# Historial por semanas — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** Mostrar el historial agrupado por semanas con totales, con una fila compacta por sesión que se despliega al tocar.

**Architecture:** La agrupación pura va en `gym/progress.ts`, con tests. La vista va en `renderHistory` de `gym/main.ts`, que usa un botón con `aria-expanded` y un `Set` de ids abiertos en memoria. Los estilos van en `gym/gym.css`, en la sección History.

**Tech Stack:** TypeScript, Vite, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-10-historial-semanas-design.md`

## Global Constraints
- Las semanas van de lunes a domingo (`weekStart`). Etiquetas: «Esta semana», «Semana pasada», «Semana del 30 nov»; si el año no es el actual, «Semana del 30 nov 2025».
- Cabecera de semana: «1 entreno» o «N entrenos». « · 2 h 21 min» solo aparece si alguna sesión tiene duración y suma solo esas.
- Fila: franja del color del día, nombre, fecha corta («jue 10»), duración en negrita si la hay, «🏆 N» si hubo récords y un chevron.
- Despliegue con transición de altura de unos 240 ms y `--ease-ios`; instantáneo con `prefers-reduced-motion`. Varias filas abiertas a la vez.
- Deslizar para borrar, la confirmación y deshacer siguen igual.
- Commits solo si el usuario los pide.

## Review Focus
1. Sesión del domingo a las 23:30 hora local → cuenta en esa semana, no en la siguiente. Test en la Task 1.
2. Semana sin ninguna duración → sin « · tiempo». Test en la Task 1.
3. Tocar una fila con el borrado a la vista → solo se cierra el borrado, sin desplegar. Ya lo hace `swipe.ts` en la fase de captura; se comprueba a mano en la Task 2.
4. Nombres de día largos → la fila no se rompe: se recortan con elipsis. Se comprueba a mano en la Task 2.
5. Borrar la última sesión de una semana → la semana desaparece; se vuelve a pintar. Se comprueba a mano en la Task 2.

---

### Task 1: `historyWeeks` en progress.ts

**Files:** Modify `gym/progress.ts` · Test `gym/progress.test.ts`

**Produces:** `export interface HistoryWeek { start: number; label: string; sessions: Session[]; seconds?: number }` y `export function historyWeeks(sessions: Session[], now: number): HistoryWeek[]`. Las semanas van de la más reciente a la más antigua, y dentro de cada una las sesiones también. `seconds` es la suma de los `durationSeconds` definidos, o `undefined` si no hay ninguno.

- [ ] Tests: agrupación y orden, etiquetas (esta semana, pasada, «Semana del», otro año), domingo noche, suma de segundos y caso sin duraciones.
- [ ] Ejecutar `npx vitest run gym/progress.test.ts` → falla.
- [ ] Implementar.
- [ ] Ejecutar de nuevo → pasa.

### Task 2: Vista y estilos

**Files:** Modify `gym/main.ts` (`renderHistory` y el clic `toggle-session`) · `gym/gym.css` (sección History)

- [ ] `renderHistory`: pinta `historyWeeks(data.sessions, Date.now())`. Cada semana es una `<section class="week">` con su `<h3>` de cabecera. Cada sesión es un `.swipe`, con su `.swipe-card.session` dentro, que lleva un `<button class="session-row" data-action="toggle-session" aria-expanded aria-controls>` y un `.session-body` con la lista de ejercicios. Los récords salen de `findRecords(data)`: un mapa sessionId → ids de ejercicio.
- [ ] Clic: alterna el id en `openSessions: Set<string>` y actualiza `aria-expanded` y la clase sin volver a pintar todo.
- [ ] CSS según el diseño; cumple craft-floor.
- [ ] Ejecutar `npm test` y `npm run build` → en verde.
- [ ] Navegador, con 10 sesiones de ejemplo: mirarlo en claro y en oscuro a 375 px, desplegar, deslizar y borrar, y comprobar la Review Focus 3 a 5.
