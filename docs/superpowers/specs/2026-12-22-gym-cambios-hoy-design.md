# Cambios solo para hoy — diseño corto

Estado: aprobado y construido el 2026-12-22.

## Por qué
En el gimnasio las cosas no salen siempre como en la rutina: la máquina está ocupada, algo molesta, sobra tiempo. Hoy solo se puede variar el número de series; cambiar un ejercicio con el lápiz cambia la rutina para siempre.

## Objetivos / no objetivos
- Sí: cambiar, saltar y añadir ejercicios en el entreno abierto, sin tocar la rutina.
- No: superseries, tipos de serie, entreno libre sin rutina, pasar los cambios de hoy a la rutina.
- Anti-objetivos: perder series ya hechas; que un cambio de hoy aparezca en la rutina; preguntas a mitad del entreno.

## Enfoques considerados
- **A. En la tarjeta, junto al − / + (elegido).** El lápiz es la rutina; lo de debajo de las series es solo hoy. Dos toques, sin preguntas. La fila lleva dos iconos más.
- B. Preguntar al terminar si se actualiza la rutina (como Hevy): obliga a cambiar lo que hace el lápiz y mete una pregunta al acabar.
- C. Que el lápiz pregunte «¿solo hoy o siempre?»: un paso más en cada cambio. Descartado.

## Diseño

```
Press banca                4 × 8-12
 ✓  80   8
 ○  80   8
[✎…] [⇄] [⤼]     4 series  − +
…
Remo con barra              Hoy no  [Recuperar]
+ Añadir ejercicio, solo hoy
```

**Cambiar (⇄)**
- Abre el selector que ya existe, con los ejercicios de hoy marcados como ya puestos.
- El nuevo ocupa el sitio del otro, con sus repeticiones y descanso, y la etiqueta «Solo hoy».
- Si trabaja los mismos músculos y no tiene historial, usa los pesos del otro como guía (`linkSimilar`, como al cambiarlo en la rutina).
- Con series ya hechas: esas se guardan, el primero queda como terminado y el nuevo recibe las que faltaban.
- Cambiar otra vez, o volver al original, funciona igual.

**Saltar (⤼)**
- Queda en una línea gris, «Hoy no», con «Recuperar». No cuenta en el total de series ni como pendiente.
- Con series ya hechas: se guardan y solo se quitan las que faltaban.
- Un ejercicio añadido hoy se quita del todo si no tiene series hechas.
- No se puede saltar el último ejercicio que queda.

**Añadir**
- Botón al final de la lista. Se pueden elegir varios; entran con 3 × 8-12 y 1:30 de descanso, y las series se ajustan con − / +.

**Común**
- Cambiar y saltar muestran un aviso con «Deshacer», sin confirmación previa.
- Nota, cambiar y saltar son iconos pequeños con caja (`.icon-act`), con su nombre para lectores de pantalla. «Nota» perdió el texto: con él, la fila no cabía en 375 px.
- La tarjeta del entreno ya no lleva lápiz (petición del 2026-12-22): junto a lo de «solo hoy», editar ahí la rutina confundía. La rutina se edita en «Rutinas».
- Los cambios duran hasta guardar ese entreno, aunque pase la medianoche. El siguiente vuelve a la rutina. Si no se llegó a marcar ninguna serie, se olvidan al día siguiente: ese entreno no empezó.
- «¿Qué toca?», la barra de series y «Ejercicio 3 de 5» cuentan los ejercicios de hoy.

**Progreso**
- «Volumen total» de un día pasa a sumar todo lo hecho en cada entreno, no solo los ejercicios que están ahora en la rutina. Sube también en entrenos antiguos con ejercicios que luego se quitaron. Los asistidos siguen fuera.
- Récords, historial y series por músculo ya leen lo guardado: no cambian.
- «Por entreno» sigue mostrando la gráfica solo de los ejercicios de la rutina.

## Para quien lo construya
- `Session` gana un campo opcional `today`, solo en el borrador, con los cambios (sustituidos, saltados, añadidos) y no una copia del día: así, editar la rutina a mitad del entreno sigue funcionando. Al guardar, se quita: basta con `entries`.
- Una función pura da el día de hoy a partir del día de la rutina y el borrador. Las pantallas del entreno y `finishWorkout` usan ese día; el editor de rutinas, el de siempre.
- Si la rutina cambia y ya incluye un ejercicio añadido hoy, sale una sola vez, con sus series. Los cambios sobre ejercicios que ya no existen se ignoran.
- `fixSession` valida `today`; los borradores antiguos siguen igual.
- En unilaterales, un par izquierda/derecha empezado se guarda entero.
- Lógica en funciones puras con tests, incluidos: series hechas antes de cambiar o saltar, cambio encadenado, volver al original, deshacer y guardar a medias.
- Prueba en el navegador con la cuenta `prueba1`, en tamaño móvil, tema claro y oscuro.
