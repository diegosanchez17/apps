# Gimchop: fichas animadas — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que la ficha técnica enseñe un vídeo en bucle de la figura haciendo el ejercicio, con los músculos que trabaja en azul, y grabar los 10 primeros.

**Architecture:** Dos mitades unidas por una carpeta. `scripts/gym-figure/` graba la figura 3D en el PC y deja vídeos por revisar; los aprobados se copian a `gym/moves/`. La app solo mira qué archivos hay ahí: si un ejercicio tiene, la ficha enseña el vídeo; si no, queda como hoy. Una tabla compartida, `gym/figure-muscles.ts`, decide los azules del vídeo y los puntos de la leyenda.

**Tech Stack:** TypeScript, Vite 6, Vitest, three.js 0.188.0 (solo desarrollo), Chrome sin ventana, ffmpeg.

**Spec:** `docs/superpowers/specs/2026-12-22-gym-fichas-animadas-design.md`

## Global Constraints

- Una ficha sin animación da el mismo HTML que hoy. `gym/muscle-map.ts` y `public/gym/sw.js` no cambian.
- Archivos: `gym/moves/<id>.front.mp4` + `<id>.front.webp`, y lo mismo con `.back` si hay vista por detrás. H.264 (`yuv420p`) sin sonido, 720 × 720, 25 fps, una repetición que enlaza sin salto. Máximo 350 KB por vídeo y 30 KB por imagen.
- Azul fuerte `#0a4fb0` (primera línea de «Qué trabaja»), azul claro `#74a6da` (las demás). Un músculo en las dos queda fuerte.
- Ningún vídeo entra en `gym/moves/` sin que el usuario lo apruebe.
- El vídeo hace lo que dicen los pasos de esa ficha en `bank-data.json`. Si se contradicen, mandan los pasos y se avisa al usuario.
- `three` va en `devDependencies`, versión exacta `0.188.0`, instalado con `--ignore-scripts`. No se instala ningún programa. Nada de `scripts/gym-figure/` llega a `dist/`.
- El servidor de grabación solo escucha en `127.0.0.1`.
- Movimiento reducido: `prefersReducedMotion()` de `shared/motion.ts`.
- Textos en español. Código y comentarios en inglés, como el resto.
- Sin commits hasta que el usuario los pida. Hay cambios suyos sin guardar en `gym/`, `package.json` y `biblioteca/`: no revertirlos ni reescribirlos.

## Review Focus

- Cerrar la ficha mientras baja el vídeo: la descarga se cancela, no suena ningún error y no queda memoria ocupada (Task 3).
- Tocar «Detrás» y «Delante» muy rápido con mala red: manda el último toque (Task 3).
- La imagen fija no carga: vuelven las fotos con su mapa, y si tampoco cargan, el aviso de hoy, no una ficha vacía (Task 3).
- Falta un archivo de la pareja (vídeo sin imagen): esa vista no se ofrece y nada se rompe (Task 2).
- Aclaraciones entre paréntesis, como «Dorsal ancho … aislado (sin bíceps)»: no pintan el bíceps (Task 1).

---

### Task 1: Qué músculos pinta cada línea

**Files:** Create `gym/figure-muscles.ts`, `gym/figure-muscles.test.ts`.

**Interfaces — Produces:**
- `type Muscle` — unión de los ids de la tabla de abajo.
- `type Tone = 'main' | 'soft'`
- `figureMuscles(focus: string[]): Map<Muscle, Tone>`
- `focusTones(focus: string[]): (Tone | undefined)[]` — uno por línea: el tono más fuerte de sus músculos en la figura; `undefined` si no pinta ninguno.
- `MUSCLES: readonly Muscle[]`

**Regla:** cada línea se pasa a minúsculas y se le quitan los paréntesis antes de buscar. Una línea puede casar con varias reglas. Si nombra una parte concreta, solo esa; si no, el músculo entero.

| Líneas | Músculos |
|---|---|
| pectoral: parte superior / parte inferior / resto | `pec-upper` / `pec-lower` / `pec-upper` `pec-mid` `pec-lower` |
| pectoral: zona media, zona interna | `pec-mid` |
| deltoides anterior / lateral / posterior | `delt-front` / `delt-side` / `delt-rear` |
| tríceps: cabeza larga / lateral / medial / las tres | `tri-long` / `tri-lateral` / `tri-medial` / las tres |
| bíceps (no femoral): corta / larga o pico / resto | `bi-short` / `bi-long` / los dos |
| braquial (palabra suelta, no tras «bíceps») | `brachialis` |
| braquiorradial | `brachioradialis` |
| flexores de la muñeca o de los dedos / extensores de la muñeca | `wrist-flexors` / `wrist-extensors` |
| músculos de la mano | `hand` |
| dorsal ancho / redondo mayor / romboides / manguito rotador | `lats` / `teres-major` / `rhomboids` / `rotator` |
| trapecio superior / medio / inferior / «superior, medio e inferior» | `trap-upper` / `trap-mid` / `trap-lower` / los tres |
| elevador de la escápula / serrato | `levator` / `serratus` |
| erectores, cuadrado lumbar / recto abdominal, transverso, «y abdomen» / core | `lumbar` / `abs` / `abs` `lumbar` |
| oblicuos / flexores de cadera | `obliques` / `hip-flexors` |
| glúteo mayor / glúteo medio / tensor de la fascia | `glute-max` / `glute-med` / `tfl` |
| vasto lateral / vasto medial / vastos lateral, medial… / recto femoral | `vastus-lateral` / `vastus-medial` / los dos / `rectus-femoris` |
| cuádriceps: los cuatro | los tres anteriores |
| aductor(es) / pectíneo y grácil | `adductors` / `pectineus` `gracilis` |
| isquiotibiales, bíceps femoral | `hamstrings` |
| gemelos / sóleo | `gastrocnemius` / `soleus` |

- [ ] **Step 1: Tests**

```ts
it('main first, helpers soft, shared stays main', () => {
  expect([...figureMuscles(['Cuádriceps: los cuatro músculos (vastos y recto femoral)', 'Glúteo mayor'])]).toEqual([
    ['vastus-lateral', 'main'], ['vastus-medial', 'main'], ['rectus-femoris', 'main'], ['glute-max', 'soft']]);
  expect(figureMuscles(['Tríceps: cabeza larga (cara interna)', 'Tríceps: las tres cabezas']).get('tri-long')).toBe('main');
});
it('tells the brachialis from the biceps', () => {
  expect(focusTones(['Bíceps braquial: cabezas larga y corta', 'Braquial (debajo del bíceps; da grosor al brazo)', 'Braquiorradial (parte superior del antebrazo)']))
    .toEqual(['main', 'soft', 'soft']);
});
it('ignores what is in brackets', () => {
  expect([...figureMuscles(['Dorsal ancho (la «V» de la espalda) aislado (sin bíceps)']).keys()]).toEqual(['lats']);
});
it('paints a muscle for every line that lights the map today', () => {
  // bankData; excepted: lines that only match regionsFor through their brackets.
  const lines = [...new Set((bankData as BankExercise[]).flatMap((e) => e.focus))];
  const bare = (l: string) => l.replace(/\([^)]*\)/g, '');
  expect(lines.filter((l) => regionsFor([bare(l)]).size && !figureMuscles([l]).size)).toEqual([]);
});
```

- [ ] **Step 2:** `npx vitest run gym/figure-muscles.test.ts` → falla (no existe el módulo).
- [ ] **Step 3:** Implementar la tabla como lista ordenada de `[RegExp, Muscle[]]`.
- [ ] **Step 4:** El mismo comando → pasa.

### Task 2: Qué ejercicios tienen vídeo

**Files:** Create `gym/moves.ts`, `gym/moves.test.ts`, `gym/moves/start-back.json` (`[]`), `gym/moves/LICENSE.md`.

**Interfaces — Produces:**
- `type Side = 'front' | 'back'`
- `interface MoveView { video: string; poster: string }`
- `interface Move { start: Side; views: Partial<Record<Side, MoveView>> }`
- `buildMoves(files: Record<string, string>, startBack: string[]): Map<string, Move>` — claves como `./moves/Pullups.back.mp4`, valores la URL. Una vista sin su pareja no cuenta. Un ejercicio sin vistas no sale. `start` es la vista que exista si la preferida falta.
- `moveFor(bankId: string): Move | undefined` — con `import.meta.glob('./moves/*.{mp4,webp}', { eager: true, query: '?url', import: 'default' })`.

`LICENSE.md` dice: CC BY-SA 4.0 (con enlace); figura derivada de Écorché (github.com/Charleeh/ecorche, CC BY-SA 4.0), hecha con BodyParts3D (© The Database Center for Life Science, CC BY 4.0) y Z-Anatomy (CC BY-SA 4.0); modificada: volumen, manos, cabeza, articulaciones, color y animación.

- [ ] **Step 1: Tests**

```ts
const files = { './moves/A.front.mp4': 'a1', './moves/A.front.webp': 'a2', './moves/A.back.mp4': 'a3', './moves/A.back.webp': 'a4',
  './moves/B.front.mp4': 'b1', './moves/B.front.webp': 'b2', './moves/C.front.mp4': 'c1' };
expect(buildMoves(files, ['A', 'B']).get('A')).toEqual({ start: 'back', views: { front: { video: 'a1', poster: 'a2' }, back: { video: 'a3', poster: 'a4' } } });
expect(buildMoves(files, ['A', 'B']).get('B')).toEqual({ start: 'front', views: { front: { video: 'b1', poster: 'b2' } } });
expect(buildMoves(files, []).has('C')).toBe(false);
```

  Además: un id con puntos o guiones (`Barbell_Bench_Press_-_Medium_Grip`) se lee entero; todo id de `gym/moves/` y de `start-back.json` existe en `bank-data.json`.
- [ ] **Step 2:** `npx vitest run gym/moves.test.ts` → falla. **Step 3:** implementar. **Step 4:** pasa.

### Task 3: La ficha con vídeo

**Files:** Create `gym/move-player.ts`, `gym/move-player.test.ts`, `gym/bank-sheet.test.ts`. Modify `gym/bank-sheet.ts`, `gym/sheet.ts` (`hideSheet`), `gym/gym.css` (junto a `.bank-media`), `shared/icons.ts` (icono `play`).

**Interfaces:**
- Consumes: `moveFor`, `Move`, `Side` (Task 2); `focusTones` (Task 1).
- Produces:
  - `bankInfoBody(exercise, { action?, browse?, move? }): string` — `move` por defecto `moveFor(exercise.id)`; las pruebas pasan uno. Las tres pantallas que la usan no cambian.
  - `moveHtml(exercise: BankExercise, move: Move): string` y `watchMoves(body: HTMLElement): void` en `move-player.ts`. `watchBankPhotos` llama a `watchMoves`.
  - `createLoader(fetcher, urls: { create(blob: Blob): string; revoke(url: string): void }): { load(url: string): Promise<string | undefined>; release(): void }` — baja entero y da una URL `blob:`; dos `load` iguales comparten descarga; un fallo da `undefined`; `release` cancela lo pendiente y libera todo.
  - Evento `sheet:closed` lanzado por `hideSheet` sobre `.sheet-body`.

**Marcado con vídeo:**
- `<figure class="bank-move" data-view="front">` con un botón `data-move-toggle` (imagen fija con `alt="<nombre>: figura haciendo el ejercicio"`, y dentro el `<video muted loop playsinline aria-hidden="true">` cuando esté listo).
- «Delante» / «Detrás» con el estilo `.bank-phase` y `data-move-side`, solo si hay dos vistas.
- Crédito: «Figura: Écorché y otros · CC BY-SA», enlace a `https://creativecommons.org/licenses/by-sa/4.0/` más el enlace a Écorché en el nombre; `target="_blank" rel="noopener"`.
- Puntos `<i class="bank-tone is-main|is-soft" aria-hidden="true">` en las filas de «Qué trabaja».
- Dos `<template data-move-fallback>`: las fotos de hoy en el sitio de la figura y el mapa en el suyo. Dentro de `template` no descargan nada.

**Comportamiento:**
- La clase es `.bank-move`, no `.bank-media`: el temporizador y el aviso de error de las fotos no deben tocarla.
- El cuerpo se redibuja con `innerHTML`: un `MutationObserver` sobre `body` arranca la figura nueva y libera la que se va.
- Un `IntersectionObserver` para el vídeo cuando no se ve y lo sigue al volver, salvo si lo pausó la persona.
- Cambiar de lado: segundo `<video>` encima, puesto en el `currentTime` del primero, que aparece al estar listo. Si entretanto se toca el otro botón, se descarta.
- Movimiento reducido, o `play()` rechazado: imagen fija con el icono `play` encima; tocar reproduce.
- Falla el vídeo: queda la imagen fija sin icono. Falla la imagen: se quita la figura con su crédito y los puntos, y cada `template` se cambia por su contenido.
- `sheet:closed`: `release()`.

- [ ] **Step 1: Tests**
  - `bank-sheet.test.ts`: guardar **antes de tocar nada** el HTML actual de `Barbell_Squat` y `Pullups` con `toMatchSnapshot()`; con `move: undefined` debe seguir igual. Con un `move` de dos vistas: contiene `data-move-side="back"`, dos `data-move-fallback`, `is-main` en la primera fila y `is-soft` en la segunda, y fuera de los `template` no hay `raw.githubusercontent.com` ni `muscle-map`. Con una vista: no contiene `data-move-side`. Con `start: 'back'`: `data-view="back"`.
  - `move-player.test.ts` (`createLoader` con `fetch` falso): dos `load` iguales, una descarga; respuesta 404 → `undefined`; `release` durante la descarga → `undefined`, `signal.aborted` y ninguna URL sin liberar; `release` después → `revoke` de cada URL.
- [ ] **Step 2:** `npx vitest run gym/bank-sheet.test.ts gym/move-player.test.ts` → falla lo nuevo, pasa la instantánea.
- [ ] **Step 3:** Implementar. Hueco cuadrado (`aspect-ratio: 1`), radio 16 px, fondo `#fff`, como `.bank-photos`; aparición del vídeo con `opacity 200ms var(--ease-out)`, sin transición con movimiento reducido.
- [ ] **Step 4:** El mismo comando → pasa. `npx tsc --noEmit` → sin errores nuevos.
- [ ] **Step 5: En el navegador** (375 × 812, cuenta `prueba1`), con `sentadilla-v2.mp4` recortado a 720 × 720 como vídeo provisional de `Barbell_Squat` en `gym/moves/`: arranca, pausa, cambia de lado en el mismo punto, para al cerrar; abrir y cerrar 10 veces no deja descargas; con la imagen bloqueada vuelven fotos y mapa; con movimiento reducido no arranca; otra ficha sin vídeo está igual que antes. **Borrar el vídeo provisional al terminar.**

### Task 4: Grabar la figura con un comando

**Files:** Create `scripts/gym-figure/`: `build.mjs`, `lib.mjs`, `hand.mjs`, `head.mjs`, `figure.js` (de `.superpowers/musculos-3d/`), `gear.js` (barra y mancuernas, sacadas de `figure.js`), `stage.js` (escena, luces y cámara, sacadas de `main.js`), `moves/squat.js`, `moves/curl.js`, `moves/index.js`, `pieces.js`, `record.html`, `record.js`, `record.mjs`, `review.html`, `review.js`, `model/ecorche.meshopt.glb`, `LICENSE.md`, `README.md`, `figure.test.ts`. Modify `package.json` (`three`, y `"figure": "node scripts/gym-figure/record.mjs"`), `.gitignore` (`scripts/gym-figure/model/figure.*`, `scripts/gym-figure/out/`), `README.md` (créditos).

**Interfaces:**
- Consumes: `figureMuscles`, `MUSCLES`, `Muscle` (Task 1).
- Produces:
  - `PIECES: Record<Muscle, RegExp>` en `pieces.js`, sobre los nombres anatómicos de `figure.json`.
  - `MOVES: Record<string, MoveDef>` en `moves/index.js`, por id del banco. `MoveDef = { total: number; views: { front: Shot; back?: Shot }; gear: (fig) => { show(on), pose?(t) }; pose(t: number): Pose }`, `Shot = { yaw: number; y: number; d: number }`. `Pose` es el objeto de `fig.pose`, igual que en la prueba.
  - `createStage(canvas, size: number): Promise<{ fig, show(id: string, view: Side), draw(t: number) }>`.
  - `npm run figure -- <id> [<id>…]` → `scripts/gym-figure/out/<id>.<vista>.{mp4,webp}`.

**Decisiones:**
- `record.mjs`: levanta Vite por código en `127.0.0.1` con puerto libre, abre Chrome (si no está, Edge) con `--headless=new` y un `--user-data-dir` temporal que borra al acabar, y recibe los fotogramas en PNG por HTTP en el mismo servidor. La página avisa al terminar o al fallar. 120 s sin fotogramas → error y sale con código 1. Solo acepta ids que estén en `MOVES`, y solo escribe en `out/`.
- Cada fotograma se dibuja a 1440 y se reduce a 720. Fotogramas = `round(total × 25)`; el último enlaza con el primero porque el tiempo da la vuelta en `total`.
- ffmpeg: `libx264 -preset slow -pix_fmt yuv420p -movflags +faststart -an`, CRF 23; si pasa de 350 KB, repite subiendo de 2 en 2 hasta 31; si aún pasa, falla diciéndolo. La imagen fija es el momento de más esfuerzo, en WebP y con el mismo método hasta 30 KB.
- Malla completa (sin `merge`), sombras de 4096. Pómulos más suaves en `head.mjs`.
- Músculos tapados: `UNDER` en `build.mjs` gana romboides bajo el trapecio y cuadrado lumbar con los erectores. `fig.paint` pasa a recibir `Map<Muscle, Tone>`.
- `review.html`: por cada id de `out/`, sus vídeos junto a las dos fotos, «Qué trabaja» y los pasos del banco. Se abre con el servidor de desarrollo.
- `figure.json` se genera: la prueba que lo usa se salta si no existe y dice qué comando lo crea.

- [ ] **Step 1: Tests** en `figure.test.ts`: cada `Muscle` tiene `PIECES` y casa con alguna pieza a los dos lados; `brachialis` no casa con `Long head of left biceps brachii` y `glute-med` no casa con `gluteus maximus`; cada clave de `MOVES` está en el banco; `pose(0)` y `pose(total)` coinciden (±1e-6) en todos los movimientos; cada archivo de `gym/moves/` cumple los topes de tamaño y cada vídeo tiene su imagen.
- [ ] **Step 2:** `npx vitest run scripts/gym-figure` → falla.
- [ ] **Step 3:** `npm install -D -E three@0.188.0 --ignore-scripts`. Copiar, repartir y adaptar los archivos. `node scripts/gym-figure/build.mjs`.
- [ ] **Step 4:** `npx vitest run scripts/gym-figure` → pasa.
- [ ] **Step 5:** `npm run figure -- Barbell_Squat Dumbbell_Bicep_Curl` → ocho archivos en `out/`. `ffprobe`: 720 × 720, 25 fps, sin sonido. Mirar una hoja de contactos de cada vista: sin músculos cruzados, pies fijos, glúteo en azul claro en la sentadilla.
- [ ] **Step 6:** `npm run build` → en `dist/` no hay `three` ni nada de `gym-figure`.

### Task 5: Las dos posturas dudosas — press banca y dominadas

**Files:** Create `scripts/gym-figure/moves/bench-press.js`, `moves/pull-up.js`. Modify `figure.js` (tumbar y colgar el cuerpo, manos en puntos del mundo), `gear.js` (`bench(fig)`, `pullUpBar(fig)`), `moves/index.js`.

**Interfaces — Produces:** `Pose` gana `body?: { at: [number, number, number]; pitch: number }` (grados; −90 es boca arriba) y `arm.world?: { at: [number, number, number]; width: number; tip: number; pole: [number, number, number] }` para manos fijas en el mundo. Sin ellos, todo queda como en la Task 4.

Postura, según los pasos del banco:
- **Press banca** (una vista, desde un lado y algo arriba): pies en el suelo, espalda en el banco, agarre algo más ancho que los hombros. La barra baja a la mitad del pecho, con el brazo a 45-75° del tronco, y sube hasta estirar el codo sobre el hombro. Bajar dura el doble que subir.
- **Dominadas** (dos vistas, se abre por detrás; añadir a `start-back.json` al aprobarla): manos fijas en la barra, agarre prono más ancho que los hombros. Tronco fijo unos 30° atrás. De brazos estirados a la barra en la parte alta del pecho, bajando antes las escápulas.

- [ ] **Step 1: Tests** en `figure.test.ts`: en 20 momentos del ciclo, la muñeca queda a menos de 5 mm de su punto en la barra (dominadas: ese punto no se mueve; press: la barra sigue horizontal) y ningún codo pasa de 150° de flexión.
- [ ] **Step 2:** falla. **Step 3:** implementar. **Step 4:** pasa.
- [ ] **Step 5:** `npm run figure -- Barbell_Bench_Press_-_Medium_Grip Pullups` y hoja de contactos: axila, hombro y cadera sin pliegues rotos; la espalda no atraviesa el banco.
- [ ] **Step 6: Parada obligatoria.** Enseñar los cuatro ejercicios al usuario en `review.html`. Si el hombro o la cadera se deforman y no se arregla, decidir con él antes de seguir. Copiar a `gym/moves/` solo los que apruebe.

### Task 6: Los otros seis

**Files:** Create `scripts/gym-figure/moves/`: `hinge.js`, `hip-thrust.js`, `overhead-press.js`, `lateral-raise.js`, `pulldown.js`, `row.js`. Modify `gear.js` (`pulldown(fig)`: barra, cable, asiento y rodillo, sin torre), `moves/index.js`, `gym/moves/start-back.json`.

**Interfaces — Consumes:** `Pose.body`, `Pose.arm.world` (Task 5), `bench(fig)`.

| Id | Vistas | Se abre por | Puntos de técnica que debe cumplir |
|---|---|---|---|
| `Romanian_Deadlift` | 2 | detrás | Rodillas casi fijas (15-25°), espinillas verticales, espalda recta, barra pegada a la pierna hasta media espinilla |
| `Barbell_Hip_Thrust` | 1 | — | Escápulas en el banco; arriba, tronco y muslo en línea y rodilla a 90° |
| `Standing_Military_Press` | 2 | delante | De las clavículas a brazos bloqueados, algo por delante de la cabeza; pies a la anchura de los hombros |
| `Side_Lateral_Raise` | 2 | delante | Codo a 10-20°, sube hasta que el brazo queda paralelo al suelo, manos algo inclinadas hacia delante, pausa arriba |
| `Wide-Grip_Lat_Pulldown` | 2 | detrás | Sentado, tronco fijo unos 30° atrás, barra a la parte alta del pecho |
| `Bent_Over_Barbell_Row` | 2 | detrás | Tronco fijo, casi paralelo al suelo (15-25° sobre la horizontal); brazos en vertical abajo, codos pegados arriba |

- [ ] **Step 1:** Añadir cada fila a los tests de la Task 5 (muñeca en la barra, bucle cerrado) y sus ángulos de la tabla. Falla.
- [ ] **Step 2:** Implementar los seis. Pasa.
- [ ] **Step 3:** Grabarlos y mirar cada hoja de contactos junto a las fotos del banco.
- [ ] **Step 4: Parada.** El usuario los revisa en `review.html`. Los aprobados van a `gym/moves/`; el resto se corrige y vuelve.

### Task 7: Comprobación final

- [ ] `npx vitest run` y `npm run build` → todo pasa.
- [ ] En el navegador, con lo aprobado: abrir las fichas desde el banco, el selector de rutina y el entreno; con la ficha ya vista y la red cortada, el vídeo sigue funcionando; `dist/` crece solo lo que ocupan los vídeos.
- [ ] Decir al usuario qué debe mirar en su móvil: que arranque solo, cambie de lado, se pause y funcione en modo avión. Es la única comprobación que no se puede hacer desde aquí.
- [ ] Actualizar el estado del diseño. Preguntar por el commit.
