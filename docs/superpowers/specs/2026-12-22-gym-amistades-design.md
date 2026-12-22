# Gimchop: amistades

Estado: aprobado el 2026-12-22.

## Por qué
Queremos una plaza como la de los Miis de la Wii, donde los Minimis de tus amigos estén juntos. Antes hace falta saber quién es amigo de quién y qué puede ver cada uno. Este diseño cubre solo las amistades; la plaza tendrá el suyo.

## Qué
- Enviar una solicitud escribiendo el **nombre de usuario exacto** de la otra persona.
- Aceptar o rechazar las recibidas, cancelar las enviadas y eliminar amigos.
- Ver de cada amigo: **Minimi, nombre, nivel, racha de semanas y día del último entreno**.
- Un punto en la pestaña «Perfil» y en la entrada «Amigos» mientras haya solicitudes recibidas.

## No objetivos
- La plaza, mensajes, reacciones, rankings, notificaciones push, bloqueo de usuarios, sugerencias o lista de usuarios.
- Actualización en tiempo real y ver la lista de amigos sin conexión.

## Anti-objetivos
- Que alguien pueda leer entrenos, ejercicios, pesos, duraciones u horas de otra persona.
- Que un fallo o una falta de conexión en esta parte afecte a guardar entrenos o a arrancar la app.

## Enfoques
1. **La app rellena la ficha** (elegido por el usuario): reutiliza `levelFor` y `weekStreak`. Pega: alguien con conocimientos técnicos puede falsear su propia ficha; se acepta porque es entre amigos y no hay nada en juego.
2. Supabase calcula la ficha con un trigger sobre `user_stores`: más difícil de falsear y con ficha desde el primer día, pero duplica reglas en SQL y un fallo podría impedir guardar.
3. Que los amigos lean `user_stores`: descartado, expone todos los entrenos.

## Decidido por el usuario
- Primero las amistades y después la plaza.
- Los amigos ven también la actividad.
- La ficha la rellena la app.

Lo demás son propuestas mías, abiertas a corrección.

## Cómo

### Base de datos (`supabase/friends.sql`)
Archivo aparte de `schema.sql`, que se puede ejecutar más de una vez. Lo ejecuta el usuario en el SQL Editor antes de las pruebas con dos cuentas y, por tanto, **antes** de publicar la versión nueva. Solo hay un proyecto de Supabase, el real: el archivo solo añade cosas y no toca `user_stores`.

**`cards`**, una por persona: `user_id` (clave, borrado en cascada con la cuenta), `character` jsonb o null, `name` (máx. 12) o null, `level` (≥ 1), `streak` (≥ 0), `last_workout` (date o null), `updated_at`. Con límite de tamaño en `character`.
- RLS: cada persona lee y escribe solo la suya. Los amigos la reciben a través de `list_friends()`.

**`friendships`**, una fila por pareja: `requester`, `addressee`, `status` (`pending` | `accepted`), `created_at`. Índice único sobre la pareja sin importar el orden; prohibido con uno mismo; borrado en cascada.
- RLS activado y sin permisos directos: solo se toca mediante las funciones.

**Funciones** (`security definer`, `search_path` vacío, ejecución revocada a `public` y `anon` y concedida a `authenticated`; siempre actúan como `auth.uid()`):

| Función | Qué hace |
|---|---|
| `send_friend_request(username)` | Devuelve `sent`, `accepted`, `already`, `not_found`, `self`, `limit` o `no_username`. Si la otra persona ya te había enviado una, quedáis como amigos. Máximo 30 enviadas pendientes. |
| `answer_friend_request(other, accept)` | Solo la persona que la recibió. Aceptar cambia el estado; rechazar borra la fila. |
| `cancel_friend_request(other)` | Cancela una enviada que siga pendiente. Si la acaban de aceptar, la amistad se mantiene. |
| `remove_friendship(other)` | Elimina una amistad, desde cualquiera de los dos lados. |
| `list_friends()` | Tus relaciones: id, nombre de usuario, tipo (`friend`, `received`, `sent`) y la ficha **solo si es `friend`**. |

Dos solicitudes cruzadas a la vez no pueden dar error ni duplicar la fila. Responder a una solicitud que ya no existe no es un error: se refresca la lista.

El nombre de usuario se obtiene en el servidor a partir de `auth.users.email` con el dominio de `gym/username.ts`; el cliente nunca lo declara. Una cuenta creada a mano con un email real no se puede buscar ni enviar solicitudes, y su email no se muestra nunca (`send_friend_request` devuelve `no_username`). Si alguien tiene una así, se le cambia el email en el panel de Supabase a `<usuario>@diegosanchez17.github.io`: conserva sus datos y pasa a entrar con ese usuario. El usuario lo comprueba antes de publicar.

### Ficha
- Una función pura convierte `GymData` en ficha: Minimi, nombre, `levelFor(sessions.length).level`, `weekStreak(sessions)` y la fecha local del último entreno guardado.
- Se intenta subir al arrancar y cuando cambian los datos, **después** de que `gym` se haya subido. Solo si difiere de la última subida, que se recuerda en este móvil por usuario.
- Si falla, se reintenta en las mismas ocasiones que el resto (`online`, volver a la app, arrancar). No cuenta como «Pendiente de subir».
- Al leer la ficha de un amigo, el Minimi pasa por `fixCharacter`, el nombre por `fixName` y todo texto por `escapeHtml`.
- La racha caduca al mostrarla: se enseña solo si el último entreno fue esta semana o la pasada, igual que en `weekStreak`, y a partir de 2 semanas.
- Un amigo sin ficha todavía aparece con su nombre de usuario y el Minimi por defecto.

### Pantalla «Amigos»
Se abre desde una tarjeta de «Perfil», bajo las estadísticas, y tiene botón de volver, como «Logros».

```
‹  Amigos
[ Nombre de usuario          ] [Enviar]
Tus amigos ven tu Minimi, nivel, racha y qué día entrenaste.

Solicitudes
  marta_92                  [Aceptar] [x]

Tus amigos · 2
  (Minimi)  Dieguix   @diego
            Nivel 8 · 5 semanas · Hoy
  (Minimi)  Luisfer   @luis
            Nivel 3 · Hace 4 días

Enviadas
  pablo                      Pendiente [x]
```

- Las secciones vacías no se muestran. Sin amigos ni solicitudes, un texto invita a añadir al primero.
- Tocar a un amigo abre una hoja con su Minimi en grande y «Eliminar amigo», con confirmación. La otra persona no recibe aviso.
- Rechazar no avisa, aunque la solicitud desaparece de las enviadas de la otra persona, que puede volver a enviarla.
- De una solicitud pendiente se ve solo el nombre de usuario, en ambos sentidos.
- Cada resultado tiene su mensaje en español. Los botones se desactivan mientras se envía.
- La lista se pide al arrancar (para el punto), al abrir «Perfil» o «Amigos», al volver a la app y tras cada acción. No bloquea el arranque.
- Sin conexión: mensaje y «Reintentar» si no hay lista cargada; si la hay, se mantiene y las acciones avisan del fallo.

## Pruebas
- Automáticas: ficha a partir de los datos, caducidad de la racha, textos de actividad, lectura de datos malformados y mensajes de cada resultado.
- Permisos, con dos cuentas de prueba (`prueba1` y otra que crea el usuario; nunca `diego`): no se puede leer una ficha ajena sin amistad, aceptar la propia solicitud ni escribir en `friendships` directamente. Al eliminar la amistad se deja de ver la ficha.
- En el navegador, el flujo completo entre las dos cuentas. Las contraseñas las escribe el usuario.

## A criterio del constructor
- Detalle visual y animaciones, dentro del estilo de la app y con las pautas de Emil Kowalski, Impeccable y Taste. Las acciones secundarias usan `.icon-act`.
- Reparto en módulos, nombres internos y tamaño máximo de `character`.

## Sugerencias al escribir (2026-12-22)
El usuario pidió que salgan usuarios que coincidan mientras se escribe. Sustituye al no objetivo «sugerencias» y a la búsqueda solo por nombre exacto.
- `search_users(term)`: desde 2 letras, 5 resultados como máximo, primero los que empiezan por lo escrito. Devuelve solo el nombre de usuario; nunca el id, la ficha ni un email real. No salen uno mismo, los amigos ni quien ya tiene una solicitud.
- Coste aceptado: cualquiera con cuenta puede descubrir nombres de usuario. Se avisa bajo el campo.
- Hay que volver a ejecutar `supabase/friends.sql` antes de publicar. Sin ello, el campo sigue sirviendo con el nombre completo.
