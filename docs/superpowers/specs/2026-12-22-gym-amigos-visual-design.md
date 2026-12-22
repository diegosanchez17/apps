# Gimchop: «Amigos» con más vida

Estado: dirección elegida por el usuario el 2026-12-22 («Que luzca más»). Los detalles son propuestas abiertas a corrección.

## Por qué
La pantalla era un formulario y listas grises. Los Minimis, lo más divertido de la app, salían en 48 px.

## Objetivos
- Los amigos, de cuerpo entero y con el gesto de su actividad, son lo principal.
- Quien ha entrenado hoy sale arriba y destacado.
- El formulario deja de ocupar el mejor sitio.

## No objetivos
Cambios en Supabase, reacciones, mensajes ni clasificaciones. Tampoco comparaciones entre usuarios (pedido por el usuario el 2026-12-22).

## Enfoques
1. **Solo visual, con los datos que ya hay** (elegido).
2. Añadir interacción (chocar los cinco, picar): necesita base de datos; posible segundo paso.

## Cómo
- **Tarjetas** (`renderFriendLists`): dos columnas; si son impares, la primera ocupa las dos. Hoy: rojo y brazos arriba. 5 días o más, o sin estrenar: tumbado y durmiendo. Estado y gesto salen de `plaza.ts` (`personOf`, `moodOf`, `FACE`), para que coincidan con la Plaza.
- **Solicitudes**: una silueta, porque el servidor no envía el Minimi hasta aceptar. «Aceptar» grande y rechazar en `.icon-act`.
- **Añadir**: «+» en la cabecera, que abre un panel. Sin nadie en la lista, el formulario está en la propia pantalla, fuera de `.fr-lists` para no perder lo escrito al refrescar.
- **Ficha** (`friendSheet(friend)`): su Minimi, nivel, racha y último entreno; nunca al lado de los tuyos.
- **Entrada en «Perfil»**: Minimis asomando y cuántos amigos han entrenado hoy.

## Plan
1. `plaza.ts`: `personOf(friend): Person`, usada también por `peopleOf`.
2. `friends-view.ts` y `friends.css`: tarjetas, solicitudes, formulario, ficha y entrada, con sus tests.
3. `friends-screen.ts`: acción `add`; `main.ts` pone el «+».
4. Tests, `tsc` y revisión en el navegador con datos inventados: claro y oscuro, 320 y 390 px, nombres largos, 0, 1 y varios amigos.
