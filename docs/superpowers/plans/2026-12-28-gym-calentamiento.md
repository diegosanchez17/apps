# Calentamiento: plan

**Diseño:** `docs/superpowers/specs/2026-12-28-gym-calentamiento-design.md`. Se hace en esta sesión; sin commit hasta que se vea.

1. **Lista y regla** · `gym/warmups.ts` (`WARMUPS`, `BY_MUSCLE`, `warmupFor(day, data, bank)`), con `musclesOf` sacado de
   `stretches.ts`. Prueba: la tabla del diseño, músculos del banco cubiertos, orden, tope de cinco, vacío sin músculos.
2. **Reloj** · `Stretch.moving`; `holdOf(stretch)` en `stretch-run.ts`: 30 s, o 20 s por lado si `moving`. Prueba: 3:25, 2:55, 3:10, 3:10
   y los estiramientos como estaban.
3. **Figuras** · `scripts/gym-figure/moves/warmups.js` (`WARMUP_MOVES`), grabadas y revisadas una a una. Pruebas: cierran el ciclo,
   manos y pies llegan, nada atraviesa el cuerpo, archivos ligeros.
4. **Pantalla** · `openStretches({ title, end })`: con `end`, al acabar se queda en «Listo» con su botón.
5. **Entrada** · botón en `today-home-view.ts`, acción `warm` en `main.ts`.

**A mirar:** cerrar a medias, cerrar en «Listo», «atrás» de Android, saltarlos todos, empezar sin calentar, el día siguiente con el
borrador de ayer, 320 px, oscuro y «reducir movimiento».
