# Portada con objeto al azar: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que en la portada caiga al azar una pesa rusa, un disco o una mancuerna, sin repetir el de la vez anterior.

**Architecture:** Todo en `gym/index.html`: tres grupos `.weight[data-w]` en el SVG, CSS que muestra el elegido por
`#splash[data-weight]`, y un `<script id="splash-pick">` en línea que lo elige. Lo que vuela aterriza con `--land`.

**Tech Stack:** HTML/SVG/CSS en línea, Vitest (entorno node) con `?raw`.

**Spec:** `docs/superpowers/specs/2026-12-20-gym-portada-objeto-al-azar-design.md`

## Global Constraints

- ids exactos: `kb`, `plate`, `db`. Por defecto en el marcado: `data-weight="kb"`.
- Clave de almacenamiento: `apps:gym-splash-weight`.
- Dibujo vectorial con la paleta de la portada (`#2a2d34`, `#ffd43b`, blanco con opacidad para brillos); disco azul de competición.
- Texto «404 KG» en pesa y disco, «404» en cada cabeza de la mancuerna.
- Tiempos de la historia sin cambios.

## Review Focus

- `localStorage` bloqueado (lanza): debe elegir igualmente entre los tres y no romper la portada.
- Valor guardado desconocido o corrupto (p. ej. `"x"`): se trata como sin historial.
- Movimiento reducido: ningún objeto visible (todos son `.weight`).
- Objetos equipados con `ld-stick` / `ld-*`: deben aterrizar en la altura del objeto elegido (por eso `--land` va también en `sp-fly-stick`).
- Pulgar: sale por la derecha bajo los tres objetos (borde inferior hasta x≈150).

---

### Task 1: Elección al azar (script + tests)

**Files:**
- Modify: `gym/index.html` (nuevo `<script id="splash-pick">` justo después del `</div>` de `#splash`, antes del script de personaje; `data-weight="kb"` en `#splash`)
- Test: `gym/splash-weight.test.ts`

**Interfaces:**
- Produces: atributo `#splash[data-weight]` ∈ {kb, plate, db}; `localStorage['apps:gym-splash-weight']` con el elegido.

- [ ] **Step 1: Tests.** Extraer el código entre `<script id="splash-pick">` y `</script>` de `index.html?raw` y ejecutarlo con `new Function('document', 'localStorage', 'Math', code)` y dobles (un `splash` con `dataset`, un almacén en memoria, `Math.random` fijo).
  - `never repeats the last weight`: con guardado `kb`, para `random` 0, 0.49, 0.99 → resultado ∈ {plate, db}.
  - `uses all three with no history`: random 0 → `kb`, 0.5 → `plate`, 0.99 → `db`; y guarda el elegido.
  - `ignores an unknown saved value`: guardado `x`, random 0 → `kb`.
  - `still picks when storage throws`: `getItem`/`setItem` lanzan → `data-weight` ∈ los tres, sin excepción.
  - `defaults to the kettlebell in the markup`: `html` contiene `id="splash" data-weight="kb"`.
- [ ] **Step 2:** `npx vitest run gym/splash-weight.test.ts` → FAIL (no existe el script).
- [ ] **Step 3:** Escribir el script: lista `['kb','plate','db']`, filtrar el último si es válido, `Math.floor(Math.random() * n)`, asignar `dataset.weight`, guardar; todo el acceso al almacén en `try`.
- [ ] **Step 4:** Mismo comando → PASS.
- [ ] **Step 5:** Commit `feat(gym): pick the splash weight at random`.

### Task 2: Disco y mancuerna, CSS y aterrizaje

**Files:**
- Modify: `gym/index.html` (marcado del SVG junto a la pesa actual; CSS de `#splash`)
- Test: `gym/splash-weight.test.ts`

**Interfaces:**
- Consumes: `#splash[data-weight]` de la Task 1.

- [ ] **Step 1: Tests.**
  - `draws one weight per id`: `html` tiene exactamente un `class="weight" data-w="kb"`, uno `plate` y uno `db`.
  - `shows only the chosen weight`: el CSS contiene, para cada id, una regla que oculta `.weight` cuyo `data-w` no coincide con `#splash[data-weight="<id>"]`.
  - `lands on each weight`: el CSS define `--land` para `plate` y `db`, y `sp-fly` y `sp-fly-stick` usan `var(--land`.
- [ ] **Step 2:** Ejecutar → FAIL.
- [ ] **Step 3:** Añadir `data-w="kb"` al grupo actual. Dibujar `plate` (círculo r≈58, centro (100,192), cubo central con «404 KG», agujero, brillo) y `db` (dos cabezas hexagonales ~x30–75 y 125–170, y 170–250, barra moleteada y 200–220, «404» en cada cabeza). CSS: ocultar los no elegidos; `--land: 0px` (kb), ≈`34px` (plate, canto superior en y≈134), ≈`98px` (db, barra en y≈200); en los fotogramas 84 %, 92 % y 100 % de `sp-fly` y 84–100 % de `sp-fly-stick`, sumar `var(--land, 0px)` a la Y. Actualizar el comentario de la portada.
- [ ] **Step 4:** `npm test` → todo PASS.
- [ ] **Step 5:** Verificar en el navegador los tres objetos (forzando `data-weight`) y que lo que vuela queda apoyado y el pulgar asoma. Commit `feat(gym): plate and dumbbell can fall on the splash`.

---

## Ampliación: una historia por objeto (spec, sección «Ampliación»)

Tiempos (ms). Mancuerna: cae a la izquierda (desplazada -66) con el golpe en 2563 · alivio 2850 · tambaleo 3250 ·
vuelco 3450 · aplasta 3850 · pulgar 4160 · saludo 4535 · salida 5000. Disco: rueda 1800–3300 (centro en 2550) · huye
2050–2500 · se asoma 3400 · pulgar 3700 · saludo 4075 · salida 4550.

### Task 3: Duración por objeto, borde de pantalla y tiempo máximo
**Files:** `gym/index.html`, `gym/boot.ts`, `gym/splash-weight.test.ts`
- [ ] Tests: `gives each weight its own length` (reglas `#splash[data-weight="db"]:not(.is-skip) { animation-delay: 4650ms; }` y plate 4300ms); `waits long enough before forcing it away` (el `setTimeout` de `boot.ts` ≥ 4650 + 525); `only the kettlebell waits for slow items` (la regla `ld-slow` va con `data-weight="kb"`); `measures the screen edge` (innerWidth 375 → `--edge` ≈ 111px; sin `style` no falla).
- [ ] RED → implementar (el script calcula `--edge = (innerWidth / 2) / (min(innerWidth·0,9, 380) / 200)`) → GREEN.

### Task 4: Historia de la mancuerna
**Files:** `gym/index.html`, `gym/splash-weight.test.ts`
- [ ] Tests: `topples the dumbbell` (`.db-tip` con un fotograma `rotate(90deg)`), `crushes later with the dumbbell` (la persona desaparece a 3840ms y el pulgar sale a 4160ms con `db`), `second dust only for the dumbbell`.
- [ ] RED → envoltorio `translate(-66 0)` + `.db-tip` (pivote en la esquina inferior derecha 144,250) alrededor del `.weight` de la mancuerna; caras y aviso con fotogramas propios; segundo sorbo; segundo polvo y temblor; pulgar en el hueco bajo la barra; sin batido volando → GREEN.

### Task 5: Historia del disco
**Files:** `gym/index.html`, `gym/splash-weight.test.ts`
- [ ] Tests: `rolls the plate across` (`pl-roll` usa `var(--edge`), `runs away and peeks back` (`.hop` con `pl-run` y `pl-peek`, ambos con `var(--edge`).
- [ ] RED → disco rodando de borde a borde; él huye a saltitos inclinado con cara de susto y el batido; se asoma desde el borde sonriendo; pulgar espejado junto a su cuerpo → GREEN.
- [ ] Verificar los tres en el navegador (fotogramas clave congelados) y revisión final.
