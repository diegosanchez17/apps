# Gimnasio: pantalla de Entreno con ejercicio en foco

Fecha: 2026-12-08 · App: `gym/` · Vista `workout` en `gym/main.ts`.

## Intención

Al usuario le cuesta seguir por dónde va durante el entreno y no le convence el estilo de las tarjetas y la cabecera. Hoy todos los ejercicios están abiertos a la vez y hay que bajar mucho para encontrar el que toca.

## Objetivos

- Que se vea de un vistazo qué ejercicio y qué serie tocan.
- Que la pantalla sea más corta: lo hecho y lo pendiente ocupan una línea.
- Un estilo más limpio en la cabecera y en las tarjetas, con números más grandes.

## No objetivos

- Cambiar cómo se guardan las series, el descanso, los juegos o la barra de abajo.
- Reordenar ejercicios desde esta pantalla.

## Anti-objetivos

- Que el ejercicio se pliegue o salte mientras el usuario escribe.
- Perder datos de una serie al plegar su tarjeta.

## Enfoques

1. **Ejercicio en foco** (*elegido por el usuario*): solo está abierto el ejercicio actual. Los hechos y los pendientes son líneas compactas.
2. Lista como ahora, con marcas más claras. Se descartó porque sigue obligando a bajar mucho.

## Diseño

**Qué ejercicio está abierto.** Uno solo a la vez:

- Por defecto, el primero que no está completo.
- Si el usuario toca otro, se abre ese y se pliega el anterior. Esa elección dura mientras el usuario siga en ese día.
- Con todos completos, no hay ninguno abierto.

La regla es una función pura, con tests (*mi decisión*).

**Al marcar la última serie** de un ejercicio:

- Se pliega y se abre el siguiente pendiente.
- La pantalla lo desliza hasta ponerlo a la vista; con movimiento reducido, salta sin animación.
- El descanso empieza igual que ahora.
- Desmarcar una serie de un ejercicio plegado no cambia cuál está abierto.

**Tarjeta abierta:**

- Borde y fondo suave del color del día.
- Número, nombre y objetivo (`4 × 6-8`).
- Una línea con el descanso, «Última: …» y «Sube el peso» cuando toque.
- Las series con campos más grandes.
- La primera serie sin hacer va resaltada: fondo del color del día y check con contorno, para tocarla sin pensar.

**Tarjeta plegada** (es un botón con `aria-expanded`):

- Número, o ✓ si el ejercicio está completo.
- Nombre.
- Series hechas sobre el total (`2/3`).
- Los completos se ven apagados.
- Tocarla la abre.

Plegar no borra nada: las series siguen en el borrador.

**Cabecera del día** (sustituye a la tarjeta grande actual):

- Nombre del día y foco.
- «Ejercicio 3 de 5» y una barra fina con las series hechas.
- Se quitan el anillo y las etiquetas «N ejercicios» y «Toca hoy»; esta última pasa a las pestañas de los días, que ya la marcan con «HOY».

**Estilo.** Menos cajas dentro de cajas: las tarjetas plegadas no llevan sombra y la abierta es la única que destaca. Se mantienen las variables de color del día y del tema, así que la pantalla funciona igual en modo claro, en oscuro y con los temas de la Tienda.

## Queda al constructor

Medidas, curvas de animación (siguiendo Emil Kowalski, Impeccable y Taste) y el detalle de los colores, con contraste AA en claro y en oscuro.
