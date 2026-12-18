# Gimnasio: cuentas y datos en Supabase — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Que la app de gimnasio pida cuenta (email + contraseña) y guarde todos los datos de cada persona en Supabase, sin dejar de funcionar sin conexión.

**Architecture:** La copia local sigue siendo la fuente inmediata (load/save síncronos), ahora con clave por usuario. Un almacén «sincronizado» marca los cambios pendientes y los sube a una fila JSON por (usuario, almacén) en la tabla `user_stores`. Un nuevo punto de entrada `gym/boot.ts` resuelve la sesión, migra los datos de antes del login, descarga lo de la nube y solo entonces importa `main.ts`, porque los almacenes se crean al cargar los módulos.

**Tech Stack:** TypeScript, Vite, vitest (entorno node), `@supabase/supabase-js` v2 (última estable, versión exacta como el resto de `package.json`).

**Spec:** `docs/superpowers/specs/2026-12-18-gym-cuentas-supabase-design.md`

## Global Constraints
- Solo la clave pública (publishable/anon) en la web; `service_role` nunca se usa ni entra en el repo.
- `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`: en local en `.env.local` (ignorado por git), en el despliegue como *variables* de GitHub Actions.
- Tabla `user_stores (user_id, namespace, data jsonb, updated_at)`, PK `(user_id, namespace)`, RLS `user_id = auth.uid()` en select/insert/update/delete.
- Se sincronizan: `gym`, `gym-settings`, `gym-games`, `gym-arcade-best`, `gym-medals-seen`. No se sincronizan: `gym-today`, `apps:gym-splash`.
- Clave local por usuario: `apps:u:<userId>:<namespace>`. Usuario actual: `apps:current-user`. Pendientes: `apps:u:<userId>:dirty` (lista de namespaces). Migración hecha: `apps:migrated`. Claves antiguas renombradas a `apps:legacy:<namespace>`.
- Regla al arrancar, por almacén: pendiente local → gana lo local y se sube; si no, gana la nube.
- Subida agrupada con retraso de 2000 ms; reintento con `online`, `visibilitychange` (visible) y al arrancar.
- Sin correos: «Confirm email» desactivado; contraseña mínima 8 caracteres.
- Mis Viajes no cambia: `createStore` mantiene su comportamiento.
- Textos en español; pantalla de entrada con el estilo de la app (pautas Emil Kowalski, Impeccable y Taste).

## Review Focus
- Sin conexión al abrir con sesión guardada: la app arranca con lo local y no se queda colgada esperando a Supabase (test en Task 4: descarga con timeout).
- Dos cuentas en el mismo móvil: la segunda no ve ni recibe datos de la primera, ni los antiguos de antes del login (tests en Tasks 1 y 2).
- Cambios hechos sin conexión y cierre de la app antes de subir: siguen pendientes y se suben en el siguiente arranque (test en Task 2).
- Fallo de subida (red cortada a mitad, error 5xx): el almacén sigue pendiente, no se marca como subido (test en Task 2).
- Tema forzado antes del primer pintado con las claves nuevas por usuario: no parpadea (verificación en Task 4).

---

### Task 0: Preparación a mano (la hace el dueño, no el agente)

No es código. El agente la deja escrita en `supabase/README.md` y para hasta que el dueño confirme que está hecha.

- [ ] Crear proyecto en Supabase (plan gratuito). Activar MFA en la cuenta del panel.
- [ ] Authentication → Sign In / Providers → Email: «Confirm email» desactivado, longitud mínima de contraseña 8.
- [ ] Authentication → URL Configuration: Site URL `https://diegosanchez17.github.io/apps/gym/`, redirección permitida `http://localhost:5173/gym/`.
- [ ] SQL Editor: ejecutar `supabase/schema.sql` (Task 1 lo crea).
- [ ] GitHub → Settings → Secrets and variables → Actions → *Variables*: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
- [ ] En local: `.env.local` con las mismas dos variables. No pegarlas en el chat.

### Task 1: Esquema, dependencias y reglas puras de sincronización

**Files:**
- Create: `supabase/schema.sql`, `supabase/README.md` (pasos de Task 0), `shared/sync.ts`, `shared/sync.test.ts`
- Modify: `package.json` (`@supabase/supabase-js`), `.gitignore` (`.env*.local`), `.github/workflows/deploy.yml` (paso `npm run build` con `env: VITE_SUPABASE_URL: ${{ vars.VITE_SUPABASE_URL }}` y `VITE_SUPABASE_ANON_KEY: ${{ vars.VITE_SUPABASE_ANON_KEY }}`)

**Interfaces:**
- Produces:
  - `export const SYNCED = ['gym', 'gym-settings', 'gym-games', 'gym-arcade-best', 'gym-medals-seen'] as const; type SyncedNs = typeof SYNCED[number]`
  - `export function resolveOnStart(dirty: boolean, remote: { data: unknown } | undefined): 'push' | 'take-remote' | 'keep'` — `dirty` → `'push'`; si no, con remoto → `'take-remote'`; sin remoto → `'keep'`.
  - `export function legacyPlan(opts: { migrated: boolean; hasLegacy: boolean; remoteEmpty: boolean }): 'copy-up' | 'archive-only' | 'nothing'` — ya migrado o sin datos antiguos → `'nothing'`; nube vacía → `'copy-up'`; si no → `'archive-only'`.

- [ ] **Step 1: Tests en `shared/sync.test.ts`**
  - `resolveOnStart(true, { data: 1 })` → `'push'`; `resolveOnStart(false, { data: 1 })` → `'take-remote'`; `resolveOnStart(false, undefined)` → `'keep'`.
  - `legacyPlan({ migrated: true, hasLegacy: true, remoteEmpty: true })` → `'nothing'` (segunda cuenta en el mismo móvil).
  - `legacyPlan({ migrated: false, hasLegacy: false, remoteEmpty: true })` → `'nothing'`.
  - `legacyPlan({ migrated: false, hasLegacy: true, remoteEmpty: true })` → `'copy-up'`.
  - `legacyPlan({ migrated: false, hasLegacy: true, remoteEmpty: false })` → `'archive-only'`.
- [ ] **Step 2:** `npx vitest run shared/sync.test.ts` → FAIL (no existe el módulo).
- [ ] **Step 3:** Implementar `shared/sync.ts`. Escribir `schema.sql` (tabla y cuatro políticas RLS del Global Constraints; `updated_at` con trigger `before update` a `now()`). Instalar la dependencia con versión exacta.
- [ ] **Step 4:** `npx vitest run shared/sync.test.ts` → PASS; `npm run build` → sin errores.
- [ ] **Step 5:** Commit `Gimnasio: esquema de Supabase y reglas de sincronización`.

### Task 2: Almacén sincronizado en `shared/storage.ts`

**Files:**
- Modify: `shared/storage.ts`
- Create: `shared/storage.test.ts`

**Interfaces:**
- Consumes: `SyncedNs` de Task 1.
- Produces:
  - `export function setStoreUser(userId: string | null): void` — guarda `apps:current-user`; las claves de `createSyncedStore` pasan a `apps:u:<userId>:<ns>`.
  - `export function currentStoreUser(): string | null`
  - `export function createSyncedStore<T>(namespace: SyncedNs, fallback: T)` — misma forma que `createStore` (`load`, `save`, `exportJson`, `shareJson`, `importJson`). `save` escribe local, añade el ns a `dirty` y llama al subidor.
  - `export type Uploader = (namespace: SyncedNs, data: unknown) => Promise<void>`
  - `export function setUploader(upload: Uploader | null): void`
  - `export function flushPending(): Promise<void>` — sube todos los pendientes ya, uno por ns; quita de `dirty` solo los que suben sin error.
  - `export function pendingNamespaces(): SyncedNs[]`
  - `export function onSyncChange(listener: (pending: number) => void): () => void` — para el estado en Ajustes.
  - Helpers de bajo nivel usados por Task 4: `readLocal(ns): unknown | undefined`, `writeLocal(ns, data, { dirty: boolean }): void`.
- `createStore` no cambia (Mis Viajes, `gym-today`).

- [ ] **Step 1: Tests** (stub de `localStorage` con un `Map` vía `vi.stubGlobal`, `vi.useFakeTimers()`):
  - `save` con usuario `a` escribe `apps:u:a:gym` y no toca `apps:gym`.
  - Con usuario `b`, `load` del mismo ns devuelve el `fallback`, no los datos de `a`.
  - Dos `save` en 2000 ms → el subidor se llama una vez con el último valor.
  - Subidor que rechaza → `pendingNamespaces()` sigue conteniendo `'gym'`.
  - Sin subidor (sin conexión al cerrar): tras `save`, un módulo «recargado» (`vi.resetModules` + reimportar) ve `'gym'` en `pendingNamespaces()`.
  - `flushPending` con éxito → `pendingNamespaces()` vacío y el listener de `onSyncChange` recibe `0`.
- [ ] **Step 2:** `npx vitest run shared/storage.test.ts` → FAIL.
- [ ] **Step 3:** Implementar. Temporizador de 2000 ms compartido por todos los ns.
- [ ] **Step 4:** `npx vitest run` → todo PASS (incluidos los tests existentes).
- [ ] **Step 5:** Commit `Almacén sincronizado por usuario con cambios pendientes`.

### Task 3: Cliente de Supabase (`gym/cloud.ts`)

**Files:**
- Create: `gym/cloud.ts`, `gym/cloud.test.ts`

**Interfaces:**
- Consumes: `setUploader`, `flushPending`, `SyncedNs`.
- Produces:
  - `export const supabase` — `createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_ANON_KEY)`; la sesión persiste en localStorage (por defecto de supabase-js).
  - `export async function pullAll(timeoutMs: number): Promise<Map<SyncedNs, unknown> | 'timeout' | 'offline'>` — `select namespace, data` del usuario.
  - `export const upload: Uploader` — `upsert({ namespace, data }, { onConflict: 'user_id,namespace' })`; lanza si hay error.
  - `export function startSync(): void` — `setUploader(upload)`; listeners `online` y `visibilitychange` (visible) → `flushPending()`.
  - `export function authError(message: string): string` — traduce los mensajes de Supabase Auth: credenciales inválidas → «Email o contraseña incorrectos»; usuario ya registrado → «Ya hay una cuenta con ese email»; contraseña débil/corta → «La contraseña necesita al menos 8 caracteres»; red → «Sin conexión. Prueba otra vez»; otro → «No se pudo. Prueba otra vez».
- [ ] **Step 1: Tests** de `authError` (un caso por mensaje, con los textos reales de supabase-js `Invalid login credentials`, `User already registered`, `Password should be at least 8 characters`, `Failed to fetch`) y de `pullAll` con un cliente que nunca responde → `'timeout'` en el tiempo dado (inyectar el cliente con un parámetro opcional o un `setClientForTests`).
- [ ] **Step 2:** FAIL. **Step 3:** Implementar. **Step 4:** PASS.
- [ ] **Step 5:** Commit `Gimnasio: cliente de Supabase y subida de datos`.

### Task 4: Arranque con sesión y pantalla de entrada

**Files:**
- Create: `gym/boot.ts`, `gym/auth-screen.ts`, `gym/auth.css`, `gym/boot.test.ts`
- Modify: `gym/index.html` (script `./main.ts` → `./boot.ts`; el script inline lee el tema de `apps:u:<current-user>:gym-settings` y `apps:u:<current-user>:gym`)

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces:
  - `export async function prepareUser(userId: string, pull: () => ReturnType<typeof pullAll>): Promise<void>` en `boot.ts` (exportada para test): `setStoreUser` → migración (`legacyPlan`) → `pullAll(2500)` → por ns `resolveOnStart` → `writeLocal`/`flushPending`. Con `'timeout'` u `'offline'` sigue con lo local; si la descarga llega tarde se escribe en local y se aplica en el siguiente arranque *(decisión del plan: evita repintar a mitad de un entreno)*.
  - `export function renderAuthScreen(root: HTMLElement, onDone: (userId: string) => void): void` — pestañas «Entrar» / «Crear cuenta», email, contraseña (mostrar/ocultar), botón con estado de carga, error en línea con `authError`, nota «¿Olvidaste la contraseña? Pide que te la cambien».
- Flujo de `boot.ts`: `supabase.auth.getSession()` (funciona sin red) → con sesión: `prepareUser` → `startSync()` → `await import('./main')`. Sin sesión: `renderAuthScreen`, y al entrar lo mismo. El splash sigue su animación encima.
- Migración `'copy-up'`: copiar cada `apps:<ns>` antiguo a `apps:u:<id>:<ns>` como pendiente; `'copy-up'` y `'archive-only'`: renombrar a `apps:legacy:<ns>` y marcar `apps:migrated`.
- [ ] **Step 1: Tests de `prepareUser`** (localStorage stub, `pull` falso):
  - Móvil con `apps:gym` antiguo, nube vacía → `apps:u:a:gym` = antiguo, `'gym'` pendiente, `apps:legacy:gym` existe, `apps:gym` no, `apps:migrated` puesto.
  - Después, usuario `b` en el mismo móvil con nube vacía → `apps:u:b:gym` no existe.
  - Nube con datos y nada pendiente → local = nube.
  - Pendiente local y nube distinta → local se mantiene y se sube.
  - `pull` devuelve `'timeout'` → `prepareUser` termina sin cambiar lo local.
- [ ] **Step 2:** FAIL. **Step 3:** Implementar `boot.ts`, `auth-screen.ts`, `auth.css`, cambios en `index.html`. **Step 4:** `npx vitest run` → PASS; `npm run build` OK.
- [ ] **Step 5: Verificación en el navegador** (`npm run dev`, `/gym/`): crear cuenta → entra; recargar → no pide contraseña; tema «Oscuro» forzado → sin parpadeo al recargar; DevTools offline + recargar → arranca con datos; contraseña de 6 caracteres → mensaje en español.
- [ ] **Step 6:** Commit `Gimnasio: pantalla de entrada y arranque con cuenta`.

### Task 5: Pasar los almacenes del gimnasio a sincronizados

**Files:**
- Modify: `gym/main.ts:56,63` (`gym`, `gym-medals-seen`), `gym/settings.ts:32`, `gym/games/state.ts:252`, `gym/games/arcade.ts:33`
- `gym-today` (`main.ts:64`) se queda con `createStore`.

- [ ] **Step 1:** Cambiar `createStore` → `createSyncedStore` en esos cinco sitios.
- [ ] **Step 2:** `npx vitest run` y `npm run build` → PASS.
- [ ] **Step 3: Verificación** con dos navegadores (o uno normal y uno privado) con la misma cuenta: marcar una serie en uno → en ~2 s aparece la fila en Supabase (Table Editor) → recargar el otro → la serie está. Comprar en la tienda y cambiar tema → también llega.
- [ ] **Step 4:** Commit `Gimnasio: todos los datos se guardan en la cuenta`.

### Task 6: Cuenta en Ajustes, importar y textos

**Files:**
- Modify: `gym/settings.ts` (sección «Cuenta», texto de copia de seguridad, `storageSize`), `gym/main.ts` (acciones `logout`, `change-password`, confirmación en `import`), `gym/gym.css`

**Interfaces:**
- Consumes: `supabase`, `pendingNamespaces`, `onSyncChange`, `flushPending`, `setStoreUser`, `confirm`/`choose` de `shared/confirm.ts`.
- Sección «Cuenta» al principio de Ajustes: email; estado «Guardado en la nube» (0 pendientes) o «Pendiente de subir» (>0; se actualiza con `onSyncChange`); «Cambiar contraseña» (hoja con contraseña nueva, `supabase.auth.updateUser({ password })`, mínimo 8); «Cerrar sesión».
- Cerrar sesión: si hay pendientes, intentar `flushPending()`; si siguen, confirmar «Hay cambios sin subir. Si cierras sesión se pierden» con acción «Cerrar sesión». Luego `supabase.auth.signOut()`, borrar todas las `apps:u:<id>:*`, `setStoreUser(null)`, `location.reload()`.
- Importar: antes de leer el fichero, confirmar «Esto sustituye todos tus datos de la cuenta, también en la nube» con acción «Importar».
- Copia de seguridad: «Tus datos se guardan en tu cuenta. Una copia extra en Archivos o iCloud Drive nunca sobra.» `storageSize` lee `apps:u:<id>:gym`.
- [ ] **Step 1: Test** en `gym/settings.test.ts` (nuevo si no existe): `renderSettings` con 0 pendientes contiene «Guardado en la nube»; con 2, «Pendiente de subir»; contiene el email pasado.
- [ ] **Step 2:** FAIL. **Step 3:** Implementar (`renderSettings(data, account: { email: string; pending: number })`). **Step 4:** PASS + build.
- [ ] **Step 5: Verificación:** cerrar sesión con cambios pendientes en offline → aviso; cambiar contraseña → entrar con la nueva en otro navegador; importar → aviso y luego datos en la nube.
- [ ] **Step 6:** Commit `Gimnasio: cuenta en Ajustes y copias que sustituyen la nube`.

### Task 7: Documentación y comprobación final

- [ ] Actualizar `README.md`: la app de gimnasio usa cuentas y Supabase (enlace a `supabase/README.md`); Mis Viajes sigue solo en el móvil.
- [ ] `npx vitest run` y `npm run build` → todo PASS.
- [ ] Comprobación RLS: con la sesión de A en la consola del navegador, `supabase.from('user_stores').select()` → solo filas de A; `upsert` con `user_id` de B → error.
- [ ] Commit `Docs: cuentas del gimnasio en Supabase`.
