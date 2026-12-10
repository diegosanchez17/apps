# Duración de cada sesión — diseño (cambio pequeño)

## Por qué
Saber cuánto dura cada entreno. Sin reloj visible mientras se entrena, para no agobiar.

## Objetivos / no objetivos
- Sí: guardar la duración de cada sesión y enseñarla al terminar y en el historial.
- No: reloj corriendo durante el entreno, tiempos por serie o por descanso, gráficas de duración.
- Anti-objetivo: cifras absurdas por un entreno que se quedó abierto de un día para otro.

## Enfoques considerados
- **A. Del primer ✓ al último ✓ (elegido).** Automático, sin fricción. Los olvidos al pulsar «Terminar» no inflan el tiempo. No recoge el calentamiento previo a la primera serie.
- B. Botones «Empezar»/«Terminar»: un toque más, y si se olvida, el dato sale falso.
- C. Solo el tiempo con la app abierta: descontaría los descansos con el móvil bloqueado.

## Diseño
- `Session` gana `startedAt?: string` y `lastSetAt?: string` (ISO) en el borrador, y `durationSeconds?: number` en la sesión guardada.
- `toggleSet` (también cubre el auto-✓ al rellenar reps): al marcar una serie como hecha, fija `startedAt` si no existe y actualiza `lastSetAt`. Desmarcar no cambia nada.
- `finishWorkout`: `durationSeconds = lastSetAt − startedAt`. Si pasa de 4 h o falta algún dato, no se guarda la duración.
- `migrate`/`fixSession` conserva los tres campos solo si son válidos. Las sesiones antiguas quedan sin duración y se ven igual que hoy.
- Se ve en:
  - la cabecera de cada sesión del historial, junto a la fecha («mié 10 dic · 52 min»);
  - el toast de «Entreno guardado» («Empuje · 18 series · 52 min · +1 moneda»).
- Formato: «52 min»; desde 1 h, «1 h 05 min»; menos de 1 min, «<1 min».

## Para quien lo construya
La lógica (cálculo, tope de 4 h, formato) va en funciones puras de `data.ts`, con tests en `data.test.ts`.
