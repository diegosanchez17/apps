# Gimnasio: ejercicios unilaterales

Fecha: 2026-12-16 · App: `gym/`

## Intención

Un ejercicio unilateral se hace con un lado y luego con el otro, así que tiene el doble de series. Hoy salen solo las de un lado. Se quiere que la app sepa cuáles son y saque una casilla para cada pierna o brazo.

## Objetivos

- Que se marquen solos cuando está claro y se puedan corregir a mano.
- Apuntar peso y repeticiones de cada lado.
- Servir tanto alternando lados como haciendo un lado entero, porque el usuario hace las dos cosas.
- Que el descanso salte cuando toca en cada caso.

## No objetivos

- Gráficas o récords separados por lado.
- Más series en un lado que en el otro.
- Cambiar los entrenos ya guardados.

## Enfoques

1. **Selector en la tarjeta** (*elegido por el usuario*): «Alternando | Un lado entero». El descanso siempre acierta; añade un control a la tarjeta.
2. Adivinar el orden por lo que se marca: sin control, pero en la primera serie no puede saberlo.
3. Descanso en cada casilla: lo más simple, pero alternando habría que saltarlo en cada serie.

## Diseño

### Qué es unilateral

- La marca es del ejercicio del catálogo, no de un día: vale en todas las rutinas donde aparezca.
- Sin marca a mano, decide la app:
  - por el nombre: «unilateral», «a una mano», «a una pierna», «un brazo», «búlgara», «pistol»;
  - por la nota de la rutina: «por pierna», «por brazo», «por lado».
- No se marcan solos los dudosos: zancadas, alternos, subidas al cajón, concentrados, elevación lateral en polea, curl bayesian.
- En «Editar ejercicio», bajo las series, interruptor «Unilateral» con el texto «Series por cada lado». Lo que se elija a mano manda siempre sobre la detección.

### Series

- El número de series es por lado: 3 series son 6 casillas.
- La rutina y la tarjeta muestran «3 × 8-10 por lado».
- Los totales (anillo del entreno, series del día y del historial) cuentan las 6.

### En el entreno

- Selector «Alternando | Un lado entero», solo en los unilaterales. Empieza en «Alternando» y recuerda lo último usado en cada ejercicio.
- **Alternando:** filas 1 Izq, 1 Der, 2 Izq, 2 Der… El descanso salta al completar los dos lados de una serie.
- **Un lado entero:** grupo «Izquierda» y grupo «Derecha». El descanso salta con cada serie.
- Cambiar de modo solo reordena las filas: no borra ni mueve lo apuntado. También cambia cuál es la siguiente serie.
- Cada lado sugiere lo que hizo ese mismo lado la última vez. Si el último entreno es antiguo, sin lados, los dos sugieren aquella serie.
- El ejercicio se completa con todas las casillas de los dos lados.

### Entreno a medias

- Si el ejercicio pasa a ser unilateral, lo ya apuntado queda en la izquierda y se añade la derecha.
- Si deja de serlo, se quita la derecha solo si está vacía. Con datos, el cambio se aplica en el próximo entreno.

### Historial y progreso

- Si los dos lados son iguales se muestran una vez: «20 kg · 10/9/8 por lado». Si no, «Izq … · Der …».
- Los récords usan la mejor serie de cualquiera de los dos lados.
- «Sube el peso» solo aparece si los dos lados llegan al máximo de repeticiones.
- El volumen suma los dos lados. Los entrenos antiguos solo guardaron uno, así que **el volumen de esos días dará un salto la primera vez**. No se corrige: sería inventar datos.

### Datos

- `ExerciseDef.unilateral?: boolean` (sin valor: decide la app) y `ExerciseDef.sideOrder?: 'alternate' | 'block'`.
- `SetLog.side?: 'L' | 'R'`. Siempre se guardan por parejas, L y R; el modo solo afecta a cómo se pintan.
- Copias de seguridad y datos antiguos se cargan sin conversión.

### A criterio de quien lo implemente

- Dónde vive la lógica: módulo propio y puro (`gym/sides.ts`), con tests.
- Estilo del selector: reutilizar el de «Resumen | Historial», más compacto.

## Comprobación

- Tests de detección, parejas de series, orden, descanso, valores de la última vez y cambios a medio entreno.
- En la app, tamaño móvil, claro y oscuro: un entreno en cada modo y cambio a mitad.
