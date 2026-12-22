# Gimchop: amistades. Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Solicitudes de amistad entre usuarios de Gimchop y una ficha (Minimi, nombre, nivel, racha, último día) visible solo entre amigos.

**Architecture:** Dos tablas nuevas en Supabase; las amistades solo se tocan con funciones `security definer`. La app calcula su ficha con código puro y la sube después de `gym`. La pantalla «Amigos» cuelga de «Perfil» y guarda su estado en su propio módulo.

**Tech Stack:** TypeScript, Vite, Vitest, supabase-js 2.120.1, Postgres. Nuevo solo para pruebas: `@electric-sql/pglite` (Postgres en memoria), versión exacta.

**Spec:** `docs/superpowers/specs/2026-12-22-gym-amistades-design.md`

## Global Constraints

- Nunca se exponen entrenos, ejercicios, pesos, duraciones, horas ni emails de otra persona.
- Un fallo aquí no puede impedir arrancar ni guardar: toda llamada de red captura sus errores.
- `user_stores` y `supabase/schema.sql` no se tocan. `friends.sql` se puede ejecutar más de una vez.
- Dominio de usuarios: `diegosanchez17.github.io`. Nombre del Minimi: máx. 12. Solicitudes enviadas pendientes: máx. 30.
- Textos en español; comentarios del código en inglés, como el resto.
- Texto ajeno siempre por `escapeHtml`; Minimi por `fixCharacter`; nombre por `fixName`.
- Acciones secundarias con `.icon-act`. Antes de la UI: `emil-design-eng`, `impeccable`, `design-taste-frontend` y `mobile-native`. Respetar `prefers-reduced-motion`.
- Pruebas reales solo con `prueba1` y otra cuenta de prueba, nunca con `diego`. Las contraseñas las escribe el usuario.
- **Git:** `main` tiene cambios del usuario sin commit en `gym/main.ts`, `gym/gym.css` y `gym/profile.test.ts`, entre otros. Se trabaja sobre ellos, en esta carpeta y sin worktree. No se hace commit ni push hasta que el usuario lo pida; cada tarea acaba con las pruebas en verde. Nunca `git add .`: `gym-2026-12-18.json` es una copia de datos personales.

## Review Focus

1. La lista se refresca mientras se escribe un usuario: el texto y el foco se conservan (tarea 5).
2. El último entreno es una fecha sin hora: «Hoy» sigue siendo hoy en cualquier zona horaria (tarea 2).
3. El amigo tiene una ficha rota o de una versión posterior: se dibuja con valores por defecto (tarea 2).
4. Se ha escrito `@Marta ` con arroba, mayúsculas o espacios: encuentra a `marta` (tarea 4).
5. Doble toque en «Enviar» o «Aceptar»: una sola petición (tarea 5).

---

### Task 1: Base de datos y permisos

**Files:** Create `supabase/friends.sql`, `supabase/friends.test.ts`. Modify `package.json`, `package-lock.json`, `supabase/README.md`.

**Produces:**
- Tabla `public.cards(user_id uuid pk default auth.uid(), character jsonb, name text, level int, streak int, last_workout date, updated_at timestamptz)`.
- RPC `send_friend_request(username text) returns text`: `sent | accepted | already | not_found | self | limit | no_username`.
- RPC `answer_friend_request(other uuid, accept boolean) returns void`; `remove_friendship(other uuid) returns void`.
- RPC `list_friends() returns table(user_id uuid, username text, kind text, card jsonb)`; `kind`: `friend | received | sent`; `card` con las claves `character, name, level, streak, last_workout`, o null.

- [ ] **1. Instalar** `npm i -D -E @electric-sql/pglite`.
- [ ] **2. Pruebas que fallan.** El arnés crea en PGlite los roles `anon` y `authenticated`, `auth.users(id, email)` y `auth.uid()` leyendo `request.jwt.claim.sub`; aplica `friends.sql` **dos veces**. Un ayudante `as(user, sql, params)` ejecuta con `set local role authenticated` y ese `sub`. Usuarios: ana, luis, eva y uno con email real. Casos:
  - Enviar da `sent` y repetir da `already`; el otro lo ve como `received` y `card` es null para ambos.
  - Aceptar deja `friend` en ambos lados y entonces cada uno recibe la ficha del otro.
  - Quien la envió llama a `answer_friend_request(…, true)`: sigue pendiente.
  - Una tercera persona no ve ni cambia nada de esa pareja.
  - Solicitud cruzada: `accepted`, con una sola fila.
  - `not_found`, `self`, `no_username`; la número 31 da `limit`.
  - Rechazar, cancelar y eliminar borran la fila; tras eliminar, `list_friends` ya no da la ficha. Responder a una inexistente no falla.
  - Una cuenta con email real no aparece al buscar su email y ninguna salida de `list_friends` contiene `@`.
  - `select`, `insert`, `update` y `delete` directos en `friendships` fallan como `authenticated`; `select` en `cards` da solo la propia y escribir con el `user_id` de otro falla.
  - `anon` no puede ejecutar ninguna función ni leer las tablas.
  - `cards` rechaza `level` 0, `streak` -1, nombre de 13 caracteres y `character` de más de 4000 caracteres.
  - Borrar un usuario de `auth.users` borra su ficha y sus amistades.
- [ ] **3. Ejecutar** `npx vitest run supabase`. Esperado: FAIL, falta `friends.sql`.
- [ ] **4. Escribir `friends.sql`.** Decisiones fijadas:
  - `friendships(requester, addressee, status check in ('pending','accepted'), created_at)`, `check (requester <> addressee)`, índice único sobre `(least(requester, addressee), greatest(requester, addressee))`, índice en `addressee`, ambas referencias con `on delete cascade`.
  - RLS activado en las dos tablas. `revoke all` en ambas a `anon, authenticated`; después `grant select, insert, update` en `cards` a `authenticated`, con políticas de fila propia. `friendships` no tiene políticas.
  - Todas las funciones: `security definer set search_path = ''`, nombres con esquema, error si `auth.uid()` es null, `revoke execute … from public, anon` y `grant execute … to authenticated`.
  - `username_of(uuid)` es interna: parte local del email si acaba en el dominio, si no null. Sin permiso de ejecución para nadie de la API.
  - `send_friend_request` normaliza con `lower(trim())`, comprueba en este orden `no_username`, `not_found`, `self`, pareja existente y `limit`. Antes de mirar la pareja toma el bloqueo que evita la carrera de solicitudes cruzadas:
    ```sql
    perform pg_advisory_xact_lock(hashtextextended(least(me, other)::text || greatest(me, other)::text, 0));
    ```
  - `list_friends` solo une `cards` cuando `status = 'accepted'`.
  - `updated_at` con un trigger propio, `touch_card()`, para no depender de `schema.sql`.
- [ ] **5. Ejecutar** `npx vitest run supabase`. Esperado: PASS.
- [ ] **6. README:** paso nuevo, ejecutar `friends.sql` después de `schema.sql`; y cómo pasar una cuenta con email real a `<usuario>@diegosanchez17.github.io`.

### Task 2: Ficha

**Files:** Create `gym/card.ts`, `gym/card.test.ts`. Modify `gym/progress.ts` (`weekStreak`).

**Produces:**
```ts
export interface Card { character: Character | null; name: string | null; level: number; streak: number; last_workout: string | null } // YYYY-MM-DD, local
export function cardFrom(data: GymData, now?: number): Card
export function readCard(raw: unknown): Card | null
export function activityLabel(card: Card, now?: number): string
```
`weekStreak(sessions, now = Date.now())`: los usos actuales no cambian.

- [ ] **1. Pruebas que fallan:**
  - `cardFrom` sin entrenos: `{ character: null, name: null, level: 1, streak: 0, last_workout: null }`.
  - Con 8 sesiones desordenadas: `level` 4 y la fecha local de la más reciente; una a las 23:30 locales conserva su día.
  - `Object.keys(cardFrom(data))` son exactamente las cinco claves.
  - `readCard`: `null` y `'x'` dan null; un rasgo desconocido vuelve al de por defecto; `level: 'a'` da 1; `streak: -3` da 0; `last_workout: 'ayer'` da null.
  - `activityLabel`: «Nivel 8 · 5 semanas · Hoy»; racha 1 da «Nivel 3 · Hace 4 días»; racha 5 con último entreno hace dos semanas naturales da «Nivel 8 · Hace 15 días»; sin entrenos da «Nivel 1 · Aún sin entrenar».
- [ ] **2. Ejecutar** `npx vitest run gym/card.test.ts`. Esperado: FAIL.
- [ ] **3. Implementar** con `levelFor`, `weekStreak`, `weekStart` y `lastTrainedLabel`. La fecha se interpreta como local añadiendo `T00:00:00`; nunca `new Date('YYYY-MM-DD')`, que es UTC.
- [ ] **4. Ejecutar** esa prueba y `gym/progress.test.ts`, también con `TZ=America/Los_Angeles`. Esperado: PASS.

### Task 3: Subida de la ficha

**Files:** Create `gym/card-sync.ts`, `gym/card-sync.test.ts`.

**Consumes:** `cardFrom`, `supabase()`, `onSyncChange`, `pendingNamespaces`, `currentStoreUser`.
**Produces:** `publishCard(data: GymData): Promise<void>` (nunca rechaza) y `startCardSync(getData: () => GymData): void`.

- [ ] **1. Pruebas que fallan**, con cliente falso y `localStorage` simulado como en `cloud.test.ts` y las pruebas de `shared/storage`:
  - Sube con `upsert(card, { onConflict: 'user_id' })` y no repite si la ficha es igual.
  - No sube si `gym` está pendiente; sube al dejar de estarlo.
  - Si falla, no lanza ni guarda la marca; el siguiente intento sube.
  - Dos llamadas a la vez con la misma ficha hacen una sola petición.
- [ ] **2. Ejecutar** `npx vitest run gym/card-sync.test.ts`. Esperado: FAIL.
- [ ] **3. Implementar.** La última ficha subida se guarda en `apps:u:<user>:card`, que `signOut` ya borra por prefijo. `startCardSync` publica al arrancar y con `onSyncChange`, `online` y `visibilitychange` visible.
- [ ] **4. Ejecutar.** Esperado: PASS.

### Task 4: Cliente de amistades

**Files:** Create `gym/friends.ts`, `gym/friends.test.ts`.

**Produces:**
```ts
export type FriendKind = 'friend' | 'received' | 'sent';
export interface Friend { id: string; username: string; kind: FriendKind; card: Card | null }
export type SendResult = 'sent' | 'accepted' | 'already' | 'not_found' | 'self' | 'limit' | 'no_username' | 'invalid' | 'error';
export function cleanUsername(raw: string): string
export function fetchFriends(): Promise<Friend[] | null>            // null: could not load
export function sendRequest(raw: string): Promise<SendResult>
export function answerRequest(id: string, accept: boolean): Promise<boolean>
export function removeFriend(id: string): Promise<boolean>
export function sendMessage(result: SendResult, username: string): { text: string; ok: boolean }
```

- [ ] **1. Pruebas que fallan:** `cleanUsername('  @Marta ')` es `marta`; un usuario no válido da `invalid` sin llamar a la red; un error o una excepción da `null`, `error` o `false`; las filas con `kind` desconocido se descartan; `username` null se muestra como «Usuario»; orden: amigos por último entreno descendente y luego por usuario. Mensajes:

| Resultado | Texto |
|---|---|
| `sent` | Solicitud enviada a marta |
| `accepted` | marta ya te la había enviado: ahora sois amigos |
| `already` | Ya sois amigos o ya se la habías enviado |
| `not_found` | No hay nadie con ese usuario |
| `self` | Ese eres tú |
| `limit` | Tienes demasiadas solicitudes sin responder. Cancela alguna |
| `no_username` | Tu cuenta no tiene nombre de usuario. Pide que te lo pongan |
| `invalid` | Escribe un usuario válido, de 3 a 20 letras o números |
| `error` | No se pudo. Revisa la conexión y prueba otra vez |

- [ ] **2. Ejecutar** `npx vitest run gym/friends.test.ts`. Esperado: FAIL.
- [ ] **3. Implementar** con `supabase().rpc(...)`, `isValidUsername` y `readCard`.
- [ ] **4. Ejecutar.** Esperado: PASS.

### Task 5: Pantalla «Amigos»

**Files:** Create `gym/friends-view.ts`, `gym/friends-view.test.ts`, `gym/friends-screen.ts`, `gym/friends-screen.test.ts`, `gym/friends.css`.

**Produces:**
```ts
// friends-view.ts (pure HTML)
export type FriendsState = { status: 'loading' | 'failed' | 'ready'; friends: Friend[]; busy: ReadonlySet<string> };
export function renderFriends(state: FriendsState): string   // form + <div class="fr-lists">
export function renderFriendLists(state: FriendsState): string
export function friendsCard(state: FriendsState): string      // entry in «Perfil», data-action="friends"
export function friendSheet(friend: Friend): string
// friends-screen.ts (state and actions)
export function friendsState(): FriendsState
export const receivedCount: () => number
export function refreshFriends(): Promise<void>
export function onFriendsChange(listener: () => void): void
export function handleFriendsClick(target: HTMLElement): boolean
export function submitRequest(form: HTMLFormElement): Promise<void>
```

- [ ] **1. Cargar los skills de diseño** de Global Constraints y mirar «Logros» y la hoja de medallas en `gym.css`.
- [ ] **2. Pruebas que fallan:**
  - Vista: las secciones vacías no salen; sin nadie sale «Aún no tienes amigos aquí. Pídeles su usuario y envíales una solicitud.»; una solicitud no dibuja Minimi; un amigo sin ficha sale con el Minimi por defecto y su usuario; `<i>` en nombre y usuario sale escapado; con `busy`, sus botones están `disabled`; `failed` sin amigos muestra «Reintentar»; `friendsCard` lleva `md-new` y un texto para lectores de pantalla solo con solicitudes recibidas.
  - Estado: un refresco fallido conserva la lista; dos `refreshFriends` a la vez hacen una petición; aceptar dos veces seguidas llama una vez; tras cada acción se refresca.
- [ ] **3. Ejecutar** `npx vitest run gym/friends-view.test.ts gym/friends-screen.test.ts`. Esperado: FAIL.
- [ ] **4. Implementar.** Un cambio de estado reemplaza solo `.fr-lists`, nunca el formulario. El campo lleva `autocapitalize="off" autocorrect="off" spellcheck="false" autocomplete="off" enterkeyhint="send"`, fuente de 16px como mínimo y el resultado en un `role="status"`. Se vacía solo si salió bien. Texto fijo: «Tus amigos ven tu Minimi, nivel, racha y qué día entrenaste.» Eliminar pide `askConfirm({ title: '¿Eliminar a marta?', detail: 'Dejaréis de veros. No recibirá ningún aviso.', action: 'Eliminar' })`. Un fallo al aceptar, rechazar, cancelar o eliminar muestra el texto de `error` en un toast.
- [ ] **5. Ejecutar.** Esperado: PASS.

### Task 6: Integración

**Files:** Modify `gym/main.ts`, `gym/nav.ts`, `gym/profile.ts`, `gym/gym.css`. Test `gym/nav.test.ts`, `gym/profile.test.ts`.

**Consumes:** todo lo anterior. **Produces:** `navFor('friends') === 'profile'`; `renderProfile(data, seen, friendsCardHtml = '')`, con la tarjeta entre `.pf-stats` y `.trophies-card`.

- [ ] **1. Pruebas que fallan** para esos dos puntos. Ejecutar `npx vitest run gym/nav.test.ts gym/profile.test.ts`. Esperado: FAIL.
- [ ] **2. Implementar en `main.ts`:** vista `friends` con título «Amigos», botón de volver y `toggleFriends()` igual que `toggleMedals()`; volver a tocar «Perfil» regresa al perfil. `handleFriendsClick` antes del resto de acciones y un `submit` delegado para el formulario. La pestaña «Perfil» recibe la clase `has-dot` y «, solicitudes de amistad» en un `.sr-only`; `updateTabbar` los conserva al cambiar la cara.
- [ ] **3. Arranque**, después del primer `render()` y sin `await`: `startCardSync(() => data)` y `refreshFriends()`. También se refresca al abrir «Perfil» o «Amigos» y con `visibilitychange` visible. `onFriendsChange` actualiza el punto, `.fr-lists` o la tarjeta de «Perfil», sin un `render()` completo.
- [ ] **4. Ejecutar** `npm test` y `npm run build`. Esperado: PASS y sin errores de tipos.

### Task 7: Prueba real

- [ ] **1. El usuario** ejecuta `supabase/friends.sql` en el SQL Editor, comprueba que las cuentas acaban en el dominio y crea la segunda cuenta de prueba.
- [ ] **2. Navegador, móvil 375×812,** en `localhost:5173/gym/`; el usuario entra con `prueba1` y luego con la otra. Enviar, ver el punto, aceptar, ver la ficha, eliminar, rechazar, cancelar y cruzadas. Un entreno nuevo de `prueba1` cambia su «Hoy».
- [ ] **3. Permisos contra el proyecto real,** desde la sesión de una cuenta de prueba: `from('friendships').select()` da error y `from('cards').select()` devuelve solo la propia.
- [ ] **4. Sin conexión:** la app arranca, guarda un entreno y «Amigos» muestra «Reintentar». Tema claro, oscuro y movimiento reducido. Consola sin errores.
- [ ] **5. Revisión final** del cambio completo por un agente nuevo, con atención a `friends.sql`. Entregar capturas y preguntar por el commit. El SQL debe estar aplicado antes de publicar.
