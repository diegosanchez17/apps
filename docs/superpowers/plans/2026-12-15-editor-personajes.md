# Editor de personajes — plan

**Objetivo:** que cada persona cree su personaje y lo vea en el menú lateral y en la intro.
**Diseño:** `docs/superpowers/specs/2026-12-15-editor-personajes-design.md`
**Ejecución:** en la misma sesión, sin commits hasta que se pidan. TypeScript, SVG y CSS, sin dependencias nuevas.

## Restricciones
- Solo se guardan identificadores de opciones; el dibujo sale siempre de identificadores validados.
- Con los valores por defecto, el dibujo es idéntico al actual.
- Zonas de toque de 44 px, teclado y movimiento reducido.

## A vigilar (cada punto con su test)
- Copia con un personaje roto o con valores desconocidos: se corrige opción por opción, sin HTML ajeno.
- Importar una copia antigua sin personaje: se conserva el actual.
- Piezas de la intro dañadas, de otra versión o incompletas: sale el chico original.
- Cualquier peinado con cualquier accesorio: dibujo sin `undefined` ni `NaN`.
- Los huecos de `index.html` y las piezas que genera el código coinciden.

## Tareas
- [x] **1. Modelo** — `gym/character.ts` y su test. `Character` (una clave por opción), `OPTIONS`, `DEFAULT_CHARACTER`, `fixCharacter(raw): Character | undefined`, `randomCharacter(current, random)`. `GymData.character?` pasa por `migrate()`.
- [x] **2. Dibujo** — `gym/character-art.ts`, `gym/character-print.ts` y su test. `pieces(c): Pieces` (una cadena por capa), `characterSvg(c, options)`.
- [x] **3. Lámina** — página temporal fuera del repositorio final con todas las combinaciones delicadas; se revisa a ojo y se borra.
- [x] **4. Editor** — `gym/character-editor.ts` y `gym/character.css`. `openCharacterEditor({ character, onChange })`, `closeCharacterEditor()`, `isCharacterEditorOpen()`. Entradas en `drawer.ts` y `settings.ts`; `--brand` pasa a ser global.
- [x] **5. Intro** — huecos `data-cp` en `index.html`, script que los rellena antes de pintar y `gym/character-splash.ts` con `syncSplash(character | undefined)`.
- [x] **6. Comprobación** — tests, tipos, compilación y repaso en el navegador.
