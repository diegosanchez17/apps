# Supabase (cuentas del Gimnasio)

Pasos a mano, una sola vez. Las claves nunca van al repo ni al chat.

1. Crea un proyecto en [Supabase](https://supabase.com) (plan gratuito). Activa MFA en tu cuenta del panel.
2. **Authentication → Sign In / Providers → Email**: desactiva «Confirm email». Longitud mínima de contraseña: 8.
3. **Authentication → URL Configuration**: Site URL `https://diegosanchez17.github.io/apps/gym/`; en «Redirect URLs» añade `http://localhost:5173/gym/`.
4. **SQL Editor**: pega y ejecuta [`schema.sql`](schema.sql).
5. **Project Settings → API**: copia la *Project URL* y la clave pública (*anon* / *publishable*). La `service_role` no se usa nunca.
6. **GitHub → Settings → Secrets and variables → Actions → Variables**: crea `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY`.
7. En local, crea `.env.local` (git lo ignora) con:
   ```
   VITE_SUPABASE_URL=...
   VITE_SUPABASE_ANON_KEY=...
   ```

## Contraseña olvidada
No hay correos: en **Authentication → Users**, busca a la persona y cámbiale la contraseña.
Cada usuario aparece como `usuario@diegosanchez17.github.io`: la app entra con nombre de usuario y Supabase necesita un email, así que lo inventa (nunca se envía nada ahí; ver `gym/username.ts`).

## Borrar una cuenta
**Authentication → Users → Delete user**. Sus filas de `user_stores` se borran solas.
