# Estiramientos al terminar el entreno: plan

**Diseño:** `docs/superpowers/specs/2026-12-27-gym-estiramientos-design.md` · **Ejecución:** en la misma sesión, sin commits hasta que el usuario los pida.

## Tareas

1. **Lista y regla** — `gym/stretches.ts` (+ test). `STRETCHES: Stretch[]` (`id, name, focus, steps, mistake, perSide, floor`),
   `BY_MUSCLE`, `stretchesFor(day, data, bank): Stretch[]`. Tests: cada músculo del banco tiene uno; las listas de la rutina
   inicial son las del diseño; máximo seis; de pie antes que en el suelo; sin músculos conocidos, lista vacía.
2. **Figuras** — `scripts/gym-figure/moves/stretches.js`; en `rig.js`, tobillo en un punto de la sala (`leg.at`), hacia dónde
   mira la rodilla (`foot.pole`) y cabeza a un lado (`headBend`). Salen a `gym/stretches/<id>.mp4|webp`. Se graba el lado
   izquierdo; la app refleja el vídeo para el derecho.
3. **Cuenta atrás** — `gym/stretch-run.ts` (+ test), sin DOM: `turnsOf(list)`, y un reloj por hora real
   (pausa, saltar, volver, paso automático). Al volver de segundo plano sigue donde toca.
4. **Pantalla** — `gym/stretch-screen.ts` y `stretch.css`: `openStretches({ list, color, onDone })`.
5. **Entradas y marca** — `Session.stretched`, botón en `cheers.ts` y en el resumen de hoy, «Estirado» en el Historial.

## Lo que más puede fallar

- Bloquear el móvil a mitad: al volver no se salta posturas sin avisar.
- Entreno solo con ejercicios propios: no sale el botón.
- Datos guardados o sincronizados por una versión sin la marca.
- Cerrar a medias: no cuenta como estirado y se puede empezar otra vez.
- Sin conexión o vídeo que no carga: la cuenta sigue y se ve la imagen fija.
