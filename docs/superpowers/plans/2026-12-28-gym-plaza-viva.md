# Plaza con vida propia: plan

**Diseño:** `docs/superpowers/specs/2026-12-28-gym-plaza-viva-design.md` · **Ejecución:** en la misma sesión, sin commits hasta que el usuario los pida.

## Tareas

1. **Quién se junta** — `gym/plaza-meet.ts` (+ test), puro. `pickScene(cast, last, random): Scene | undefined` (`kind: 'five' | 'chat' | 'photo' | 'comfort' | 'dance' | 'squats'`, `ids`),
   `meetingAt(count, gap, from, others, random): Point[] | undefined`, `besideOf(sad, others): Point | undefined`, `routeTo(from, to): Point[]` (al césped se pasa por el hueco entre los muretes).
2. **Muñeco** — `gym/rig.ts`: `poseRig(rig, act)`, sacado de `home-life.ts`, que pasa a usarlo.
3. **Escenas** — `gym/plaza-acts.ts`: `playScene(scene, crew)`; en `plaza-stage.ts`, un director con el reloj de la plaza, `Guy.scene`, `goTo` y `standing` con ánimo. Gestos en `plaza-acts.css`.
4. **Mascotas** — `gym/plaza-pets.ts` (+ test): sitio junto al dueño y paso de cada fotograma.
5. **Navegador** — con listas simuladas de 0, 1, 3 y 9 amigos, todos tristes, tocar en mitad de una escena, salir y volver, reducir movimiento y 320 px.

## Lo que más puede fallar

- Tocar a alguien en mitad de una escena: el otro no se queda con el brazo en alto.
- La lista cambia durante una escena (se elimina a un amigo): la escena acaba y nadie se queda parado.
- Todos tristes, o solo uno sin amigos: no se rompe ni se repite siempre lo mismo.
- La plaza llena: si no hay sitio para juntarse sin tapar a nadie, no se juntan.
- Pausar con una hoja encima: al volver sigue donde estaba, sin saltos.
