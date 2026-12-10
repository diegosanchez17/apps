# Historial por semanas — diseño (cambio pequeño)

## Por qué
El historial actual es una pila de tarjetas idénticas: solo caben unas 3 sesiones por pantalla, no hay noción de semana y los récords y la duración pasan desapercibidos. Objetivo: ver de un vistazo la constancia y el tiempo entrenado por semana, y abrir el detalle solo cuando haga falta.

## Objetivos / no objetivos
- Sí: agrupar por semana con totales, filas compactas que se abren al tocar, duración y récords visibles, más presencia del color del día.
- No: comparar con la sesión anterior, mostrar monedas o juegos, filtros o búsqueda, cambiar la pestaña «Resumen».
- Anti-objetivo: perder el «deslizar para borrar» o hacer que abrir y cerrar resulte lento o mareante.

## Enfoques considerados
- **A. Semanas + filas compactas desplegables (elegido).** Unas 10 sesiones por pantalla y totales por semana.
- B. Tarjetas actuales mejor jerarquizadas: menos cambio, pero sigue siendo una lista larga.

## Diseño
- **Grupos por semana** de lunes a domingo, igual que la racha de «Resumen», del más reciente al más antiguo. La cabecera lleva:
  - el nombre: «Esta semana», «Semana pasada» o «Semana del 30 nov»;
  - a la derecha, «2 entrenos · 2 h 21 min». El tiempo suma solo las sesiones que tienen duración y desaparece si ninguna la tiene.
- **Fila de sesión:**
  - una franja vertical gruesa del color del día;
  - el nombre del día;
  - la fecha corta («mar 8»);
  - la duración en negrita, si la hay;
  - «🏆 N» si la sesión batió récords;
  - un chevron.

  Es un `<button aria-expanded>` dentro de la tarjeta que se desliza para borrar.
- **Detalle desplegado:** la lista de ejercicios de hoy (nombre y series). Los ejercicios con récord en esa sesión llevan 🏆. El detalle se abre con una transición de altura (`grid-template-rows` de 0fr a 1fr) de unos 240 ms con `--ease-ios`, y la apertura es instantánea si el móvil pide menos movimiento. Se pueden abrir varias filas a la vez; el estado solo vive en memoria.
- **Lo que no cambia:** el estado vacío, el borrado con confirmación y la opción de deshacer.

## Para quien lo construya
- Mis decisiones, que puedes corregir: semana de lunes a domingo, varias filas abiertas a la vez, 🏆 con número, sin monedas.
- La agrupación y los totales van en funciones puras de `progress.ts`, con tests. `weekStart` ya existe allí.
