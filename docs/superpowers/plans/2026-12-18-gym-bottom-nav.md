# Gimnasio: barra inferior y Perfil — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Sustituir el menú lateral del Gimnasio por una barra inferior de 5 pestañas y una nueva vista Perfil que recoge la tarjeta del Minimi y da acceso a Ajustes.

**Architecture:** La barra vive fuera de `#app` (como hoy el drawer) para que los re-render no corten sus transiciones; `main.ts` solo actualiza su `aria-current` y el avatar. El HTML de la barra y del perfil se genera en funciones puras (`nav.ts`, `profile.ts`) con tests de vitest. Ajustes deja la barra superior y se abre desde Perfil.

**Tech Stack:** TypeScript + Vite, vitest, CSS plano (`gym/gym.css`).

**Spec:** `docs/superpowers/specs/2026-12-18-gym-bottom-nav-design.md`

## Global Constraints
- Orden de pestañas: Entreno · Rutinas · Progreso · Tienda · Perfil (etiquetas exactas).
- La barra está siempre visible salvo con el teclado abierto; respeta `env(safe-area-inset-bottom)`.
- Ajustes se abre desde un botón ⚙ en la cabecera de Perfil; ya no hay engranaje ni ☰ en la barra superior.
- Las hojas inferiores (`.sheet`, z-index 40) y el editor del Minimi siguen tapando la barra.
- Sin commits salvo que el usuario lo pida.

## Review Focus
- Entreno con temporizador de descanso: el pie `.bottom` (fijo, `bottom: 12px`) debe quedar por encima de la barra, no debajo ni solapado. Test: CSS `--nav-h` aplicado; verificación visual en Task 4.
- Escribir peso/reps en Entreno o el nombre de una rutina: la barra se oculta con el foco en un campo de texto y vuelve al salir. Test en Task 2 (`isTypingField`).
- Ir a Progreso desde «Historial» o «Por entreno»: la pestaña activa sigue siendo Progreso. Test en Task 2.
- En Ajustes la pestaña activa es Perfil, y volver atrás regresa a Perfil. Test en Task 2 + verificación en Task 4.
- Tocar la pestaña activa de Rutinas dentro del editor vuelve a la lista (comportamiento que hoy tiene el drawer, incluida la confirmación de `leaveRoutine`). Verificación en Task 4.

---

### Task 1: Vista Perfil (`profile.ts`)

**Files:**
- Create: `gym/profile.ts` (sustituye a `gym/drawer.ts`, que se borra)
- Create: `gym/profile.test.ts` (sustituye a `gym/drawer.test.ts`, que se borra)

**Interfaces:**
- Produces: `profileHead(data: GymData, now?: number): string` — mismo marcado que el actual `drawerHead` (clases `dw-*` se renombran a `pf-*`; `.dw-days` → `.pf-days`).
- Produces: `renderProfile(data: GymData, now?: number): string` — `<section class="profile-card">${profileHead}</section>` seguido de un botón `<button class="pf-settings" data-action="settings">` con `icon('gear')` y texto «Ajustes».
- Produces: `navAvatar(data: GymData): string` — `characterSvg(data.character ?? DEFAULT_CHARACTER, { view: '71 88 58 58', shake: false, print: false, className: 'nav-face' })`.

- [ ] **Step 1:** Mover los dos tests de `drawer.test.ts` a `profile.test.ts` usando `profileHead` (mismas aserciones). Añadir:
  - `renderProfile(migrate({}), now)` contiene `data-action="settings"` y `Ajustes`.
  - `navAvatar(migrate({}))` contiene `nav-face` y `viewBox="71 88 58 58"`.
- [ ] **Step 2:** `npx vitest run gym/profile.test.ts` → FAIL (módulo no existe).
- [ ] **Step 3:** Crear `profile.ts` con las tres funciones; borrar `drawer.ts` y `drawer.test.ts`.
- [ ] **Step 4:** `npx vitest run gym/profile.test.ts` → PASS.

### Task 2: Barra inferior (`nav.ts`)

**Files:**
- Create: `gym/nav.ts`, `gym/nav.test.ts`

**Interfaces:**
- Produces: `type NavId = 'workout' | 'routines' | 'stats' | 'shop' | 'profile'`
- Produces: `NAV_ITEMS: readonly { id: NavId; label: string; icon: IconName | 'avatar' }[]` — `workout` «Entreno» `dumbbell`; `routines` «Rutinas» `list`; `stats` «Progreso» `chart`; `shop` «Tienda» `coin`; `profile` «Perfil» `'avatar'`.
- Produces: `navFor(view: string): NavId` — `history`/`days`/`stats` → `stats`; `settings`/`profile` → `profile`; el resto, igual.
- Produces: `navHtml(current: NavId, avatar: string): string` — `<nav class="tabbar" aria-label="Secciones">` con un `<button class="tab" data-view="<id>">` por item (icono + `<span>` etiqueta), `aria-current="page"` en el actual.
- Produces: `isTypingField(el: { tagName: string; type?: string; isContentEditable?: boolean } | null): boolean` — true para `TEXTAREA`, `isContentEditable` e `INPUT` salvo `checkbox|radio|range|button|submit|color|file`.
- Produces: `watchKeyboard(root: HTMLElement): void` — en `focusin`/`focusout` del documento pone/quita `root.classList` `kb-open` según `isTypingField(document.activeElement)` (en `focusout`, comprobarlo en el siguiente frame).

- [ ] **Step 1:** Tests:
  - `NAV_ITEMS.map(i => i.label)` es `['Entreno','Rutinas','Progreso','Tienda','Perfil']`.
  - `navFor('history')`, `navFor('days')` → `'stats'`; `navFor('settings')` → `'profile'`; `navFor('shop')` → `'shop'`.
  - `navHtml('stats', '<svg/>')`: exactamente un `aria-current="page"`, en el botón `data-view="stats"`; contiene `<svg/>` en el de `profile`.
  - `isTypingField` (los tests corren en entorno `node`, sin DOM; se prueba con objetos planos): true para `{ tagName: 'INPUT', type: 'number' }`, `{ tagName: 'INPUT', type: 'text' }` y `{ tagName: 'TEXTAREA' }`; false para `{ tagName: 'INPUT', type: 'checkbox' }`, `{ tagName: 'BUTTON' }` y `null`.
- [ ] **Step 2:** `npx vitest run gym/nav.test.ts` → FAIL.
- [ ] **Step 3:** Implementar `nav.ts`.
- [ ] **Step 4:** `npx vitest run gym/nav.test.ts` → PASS.

### Task 3: Cableado en `main.ts`

**Files:**
- Modify: `gym/main.ts` (bloque del drawer ~L76-191, Escape ~L198-206, `render` ~L897-933, `toggleSettings` ~L950-960, acciones `menu`/`settings`/`shop-use` ~L1451-1475)
- Modify: `gym/settings.ts:128` (texto «…en el menú» → «…en tu perfil»)

**Interfaces:**
- Consumes: `profileHead`/`renderProfile`/`navAvatar` (Task 1), `NAV_ITEMS`/`navFor`/`navHtml`/`watchKeyboard` (Task 2).

- [ ] **Step 1:** Añadir `'profile'` a `View`; `VIEWS` pasa a etiquetas para el título (`profile: 'Perfil'`); `viewTitle()` usa `navFor`.
- [ ] **Step 2:** Eliminar drawer (elemento, `dragToDismiss`, `openDrawer`/`closeDrawer`/`updateDrawer`, su rama en Escape y la acción `menu`) y el botón ☰ y el ⚙ de la barra superior. En Ajustes, el hueco izquierdo de `.top-row` muestra un botón atrás (`icon('back')`, `data-action="settings"`, aria-label «Volver al perfil»); en el resto de vistas los dos huecos quedan vacíos (la rejilla de 44px se mantiene para centrar el título).
- [ ] **Step 3:** Crear la barra una vez fuera de `#app` (`document.body.appendChild`), con `watchKeyboard(document.documentElement)`. `render()` actualiza `aria-current` y, si cambió el Minimi, el avatar (`navHtml(navFor(view), navAvatar(data))` regenerado solo en el contenido del nav). Su listener de clic hace lo que hacía el del drawer: `leaveRoutine`, cambio de vista, `resetDay()` si es Entreno, `resetRoutines`, `render(true)`, scroll arriba; tocar la pestaña activa no hace nada salvo Rutinas con editor abierto (vuelve a la lista).
- [ ] **Step 4:** `profile: () => renderProfile(data)` en `render`; los clics `[data-character]` dentro de `#app` llaman a `editCharacter(el.dataset.character === 'name')`; `onClose` re-renderiza si `view` es `profile` o `settings`.
- [ ] **Step 5:** `toggleSettings` deja de recordar `beforeSettings`: abrir va de `profile` → `settings` (`push`), volver va a `profile` (`pop`). `shop-use` de un tema sigue llevando a Ajustes (`push`), y desde ahí «volver» lleva a Perfil.
- [ ] **Step 6:** `npm test` → PASS; `npx tsc --noEmit` → sin errores.

### Task 4: Estilos y verificación

**Files:**
- Modify: `gym/gym.css` (borrar reglas `.drawer*`/`.drawer-head`/animaciones `dw-*` del drawer abierto ~L137-210; renombrar `dw-` → `pf-`; añadir barra y perfil)

- [ ] **Step 1:** `:root { --nav-h: 64px }`. `.tabbar`: fija abajo, `z-index: 20` (bajo `.sheet` 40), `padding-bottom: env(safe-area-inset-bottom)`, fondo `var(--bg)` con borde superior sutil, 5 columnas iguales; `.tab` columna icono 24px + etiqueta 11px/600; `[aria-current]` en `var(--brand)`; `:active` `scale(.96)` con `var(--ease-out)` ≤150ms. `.nav-face` 26px circular.
- [ ] **Step 2:** `html.kb-open .tabbar { transform: translateY(100%) }` (transición 200ms `var(--ease-out)`), y `--nav-h: 0px` bajo `html.kb-open`.
- [ ] **Step 3:** `.bottom { bottom: calc(var(--nav-h) + 12px + env(safe-area-inset-bottom)) }`; `.container` y sus variantes `:has(~ .bottom…)` suman `var(--nav-h) + env(safe-area-inset-bottom)` a su `padding-bottom`.
- [ ] **Step 4:** Perfil: `.profile-card` con el estilo del antiguo `.drawer-head` (fondo `--brand`, radio, días abajo); `.pf-settings` como fila de ajustes (`.pref`) a ancho completo. La subida del Minimi (`dw-rise`) y el sorbo se reproducen al entrar en Perfil.
- [ ] **Step 5:** `npm run build` → OK. En el navegador (vista móvil 375×812): recorrer las 5 pestañas; Progreso→Historial mantiene Progreso activa; Perfil→Ajustes→atrás; Entreno con descanso en marcha (pie por encima de la barra); foco en un campo numérico oculta la barra; editor de Minimi y una hoja inferior tapan la barra; Rutinas→editar→tocar Rutinas vuelve a la lista; tema oscuro.
