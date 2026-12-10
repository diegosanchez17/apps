# Resumen de Progreso — diseño (cambio pequeño, aprobado el 2026-12-10)

## Por qué
Resumen abre con dos números grandes que no dicen cómo va la semana. No usa la duración de las sesiones, y el progreso de cada ejercicio ocupa varias pantallas de tarjetas con gráfica.

## Objetivos / no objetivos
- Sí:
  - un bloque «Esta semana» con los días entrenados, los entrenos frente al objetivo, el tiempo y la media, y la racha;
  - una gráfica semanal con selector Entrenos/Tiempo;
  - la duración media en el progreso de cada día;
  - los ejercicios en filas compactas que se despliegan.
- No: cambiar «Récords recientes», cambiar las pestañas de día, añadir objetivos de tiempo.
- Anti-objetivo: perder información que ya existe (el total de entrenos, inicio/último/récord de cada ejercicio, la gráfica de volumen).

## Enfoques
- **Reestructurar (elegido).** Así se elimina el scroll de tarjetas.
- Mantener la estructura actual y añadir solo el tiempo: el scroll sigue sobrando.

## Diseño
- **«Esta semana»**, una tarjeta:
  - cabecera «Esta semana» y la racha a la derecha («3 semanas seguidas»);
  - 7 círculos de lunes a domingo. Un día entrenado se rellena con el color de su primer entreno; hoy lleva anillo; los días futuros salen tenues;
  - «2 de 4 entrenos», con el objetivo semanal de siempre: un entreno por día de la rutina;
  - «2 h 21 min entrenados · media 1 h 10 min», solo si alguna sesión de la semana tiene duración;
  - el pie, «9 entrenos en total».

  Sustituye a los dos números grandes.
- **Gráfica semanal** con un selector segmentado «Entrenos | Tiempo», recordado mientras la app esté abierta:
  - «Tiempo» dibuja las horas por semana sin línea de objetivo;
  - la nota debajo dice «Media de las 9 semanas anteriores: 2 h 10 min por semana».
- **Récords recientes:** sin cambios.
- **Progreso del día:**
  - el título va acompañado de «media 1 h 02 min» si hay duraciones de ese día;
  - la tarjeta de volumen se queda;
  - los ejercicios forman una lista agrupada (como el historial). Cada fila lleva el nombre, el último peso y el cambio de peso; al tocarla se despliega con Inicio/Último/Récord y la gráfica;
  - la nota «Sin datos todavía» se queda.

## Decisiones mías
- La racha va en texto y no con icono de fuego (la app no tiene uno).
- Varias filas de ejercicio pueden estar abiertas a la vez.
- El selector y las filas abiertas se recuerdan solo en memoria.
