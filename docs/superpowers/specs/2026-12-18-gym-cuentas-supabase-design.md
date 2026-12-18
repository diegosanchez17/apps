# Gimnasio: cuentas con contraseña y datos en Supabase

## Por qué
La app la van a usar amigos de confianza, no solo yo. Cada uno necesita su cuenta (email y contraseña) y que sus datos vivan en una base de datos, no solo en el navegador de su móvil: así no se pierden al cambiar de móvil o si Safari borra los datos.

## Qué
- **Pantalla de entrada** antes de la app: «Entrar» (email + contraseña) y «Crear cuenta». Con el estilo de la app (Minimí, colores, tipografías).
- **Registro abierto, sin correos**: se entra nada más crear la cuenta, sin confirmar el email. Se pasa el enlace solo a gente de confianza. *(Supabase sin servicio de correo propio solo manda correos al equipo del proyecto.)*
- **Contraseña olvidada**: la pantalla de entrada dice «¿Olvidaste la contraseña? Pide que te la cambien»; la cambio yo desde el panel de Supabase. Cambiar la propia contraseña estando dentro, desde Ajustes, sí se puede (no necesita correo).
- Más adelante se puede añadir un servicio de correo (Brevo/Resend) para confirmación y recuperación automática sin rehacer nada.
- **Sesión que se mantiene**: una vez dentro no se vuelve a pedir la contraseña, también sin conexión.
- **Cada persona ve solo sus datos.** No hay nada compartido entre amigos.
- **Funciona sin conexión**: en el gimnasio se apuntan series sin cobertura; se suben al volver la conexión.
- **Mis datos actuales no se pierden**: la primera vez que alguien entra en un móvil con datos de antes del login y su cuenta está vacía en Supabase, se suben.
- **Ajustes**: muestra el email de la cuenta, «Cambiar contraseña», el estado de sincronización («Guardado en la nube» / «Pendiente de subir») y «Cerrar sesión».
- Exportar/importar copia sigue igual.

## Enfoques
1. **Un documento por usuario** (elegido): cada almacén de la app (`GymData`, ajustes, juegos…) se guarda entero como JSON en una fila de Supabase. Las pantallas no cambian; solo la capa de almacenamiento. Pega: si se edita a la vez en dos móviles sin conexión, gana el último que sube.
2. Mixto: cada entreno en su fila y el resto en un documento. Evita que dos móviles se pisen entrenos; el doble de trabajo.
3. Todo en tablas: reescribir la capa de datos entera (~2000 líneas); no compensa ahora.

Se eligió 1 por ser lo más sencillo. Pasar a tablas más adelante (para rankings entre amigos) es posible sin perder datos.

## Cómo
### Supabase
- Proyecto nuevo (plan gratuito). Auth por email y contraseña, «Confirm email» desactivado, contraseña mínima de 8 caracteres. Site URL: `https://diegosanchez17.github.io/apps/gym/` (y `http://localhost:5173/gym/` como redirección permitida), por si se añaden correos más adelante.
- El plan empieza con una lista de pasos a mano en los paneles de Supabase y GitHub (crear proyecto, MFA, ajustes de Auth, variables de Actions), antes de poder probar nada.
- Una tabla:
  ```sql
  create table user_stores (
    user_id    uuid not null references auth.users on delete cascade default auth.uid(),
    namespace  text not null,
    data       jsonb not null,
    updated_at timestamptz not null default now(),
    primary key (user_id, namespace)
  );
  alter table user_stores enable row level security;
  -- select / insert / update / delete solo where user_id = auth.uid()
  ```
  El SQL va al repo (`supabase/schema.sql`) para poder recrearlo.
- **Seguridad**: en la web solo va la clave pública (publishable/anon), protegida por RLS. La clave `service_role` no se usa ni entra nunca en el repo. URL y clave pública por variables de Vite (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`): en local en `.env.local` (ignorado por git), en el despliegue como variables de GitHub Actions. La cuenta del panel de Supabase con MFA activado.

### Qué se sincroniza
| Almacén | Se sube |
|---|---|
| `gym` (GymData) | sí |
| `gym-settings`, `gym-games`, `gym-arcade-best`, `gym-medals-seen` | sí |
| `gym-today` (día elegido hoy en este móvil), clave del splash | no, son de cada móvil |

### Almacenamiento (shared/storage.ts)
- Nuevo `createSyncedStore(namespace, fallback)` con la misma interfaz que `createStore` (load/save síncronos). Mis Viajes sigue con `createStore` tal cual.
- La copia local sigue siendo la fuente inmediata, pero con clave por usuario (`apps:<userId>:<namespace>`), para que dos cuentas en el mismo móvil no se mezclen.
- `save`: escribe en local al momento, marca «pendiente» y sube a Supabase con un retraso corto (~2 s, agrupando cambios). Si no hay conexión, queda pendiente y se sube con el evento `online`, al volver a la app (`visibilitychange`) y al arrancar.
- Al arrancar (con sesión y conexión): se descargan las filas del usuario. Por almacén: si hay cambios locales pendientes, gana lo local y se sube; si no, gana lo de Supabase. Esta regla va en una función pura con tests.
- La app arranca con lo local sin esperar a la red; si la descarga trae datos más nuevos, se vuelve a pintar.

### Datos de antes del login
- Solo una vez por móvil y solo para la primera cuenta que entra en él: si existen las claves antiguas (`apps:gym`, etc.) y la cuenta no tiene filas en Supabase, se copian a la cuenta y se suben. *(Decisión mía: así, si un amigo entra después en ese móvil, no se lleva tus entrenos.)*
- Si la cuenta ya tiene datos en Supabase, ganan esos.
- En ambos casos se marca el móvil como migrado (`apps:migrated`) y las claves antiguas se renombran a `apps:legacy:<namespace>` en vez de borrarse (red de seguridad).

### Restaurar copia
- Importar una copia sustituye los datos **de la cuenta**, también en Supabase. Antes se pide confirmación: «Esto sustituye todos tus datos de la cuenta, también en la nube». *(Decisión mía.)*

### Cerrar sesión
- Si hay cambios pendientes de subir, se avisa antes (con confirmación). Al cerrar, se borra la copia local de ese usuario y se vuelve a la pantalla de entrada.

## No objetivos
- Nada social: ni ver datos de amigos ni rankings.
- Mis Viajes no cambia.
- Ni login con Google/Apple ni enlaces mágicos.
- Correos de confirmación o recuperación (por ahora).
- Borrar cuenta desde la app: por ahora lo hago yo desde el panel de Supabase.
- Edición simultánea en dos móviles: gana el último que sube.

## Anti-objetivos
- Que la app deje de funcionar sin conexión en el gimnasio.
- Perder entrenos al pasar al login.
- Que un usuario pueda leer o tocar los datos de otro.

## A criterio del constructor
- Diseño de la pantalla de entrada dentro del estilo de la app (pautas de Emil Kowalski, Impeccable y Taste).
- Textos de error de Auth en español.
- Versión de `@supabase/supabase-js` y si se carga de forma diferida.
- Retraso exacto de la subida y reintentos.
