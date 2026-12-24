# Crear rutinas automáticamente — diseño corto y plan

Estado: aprobado el 2026-12-24. Cambiado ese mismo día a petición de la persona: número de ejercicios a elegir, entrada en la cabecera y menú rehecho.

## Por qué
Montar una rutina a mano pide saber qué ejercicios poner. La persona quiere decir «abdominales» o «bíceps y espalda» y que la app le dé el entreno hecho.

## Objetivos / no objetivos
- Sí: un entreno de un día a partir de músculos, tiempo y material, que se puede retocar y guardar.
- No: planes de semana completa, inteligencia artificial, servidor.
- Anti-objetivos: ejercicios raros o que no se pueden hacer con el material elegido; sustituir la rutina activa sin que la persona lo pida.

## Enfoques considerados
- **A. Reglas sobre una selección del banco (elegido).** Funciona sin conexión, se adapta a tiempo y material, y cada propuesta varía.
- B. Plantillas fijas: más simple, pero siempre lo mismo.
- C. Inteligencia artificial: necesita servidor, cuesta dinero y no funciona sin conexión.

## Diseño
**Entrada:** botón con una varita en la cabecera de Rutinas. Con la app recién estrenada, por su nombre bajo «Crear mi rutina».

**Qué se pregunta (una hoja):**
- Qué entrenas: se tocan los músculos en un cuerpo de frente y de espalda, o una combinación (Abdominales, Bíceps y espalda, Pierna, Pecho y tríceps, Hombro, Cuerpo entero), o se eligen de una lista.
- Cuántos ejercicios: de 1 a 12, con el tiempo aproximado. 20, 40 y 60 min ponen los que caben.
- Material: Gimnasio, Mancuernas (con un banco) o Sin material (como mucho, una silla).
- Lo que no se puede entrenar con ese material sale apagado y se dice. Número (o tiempo) y material se recuerdan en el móvil.

**Qué propone:** los ejercicios con figura, series, repeticiones y descanso, y el tiempo aproximado. Tocar uno abre su técnica; ⟳ lo cambia por otro del mismo músculo; «Otra propuesta» los cambia todos; − y + quitan o añaden uno sin tocar los demás.

**Reglas**
- Selección a mano por músculo, agrupada por movimiento. No se repite movimiento hasta que se acaban los distintos.
- Por tiempo salen 8 como mucho; a mano, 12 o los que dé el material. Los músculos grandes se llevan más; si no caben todos, se dice cuáles faltan.
- Primero los ejercicios grandes, después los de aislamiento y al final el abdomen.
- Los que ya tienen series guardadas salen con más frecuencia. Los ocultos no salen.
- 4 × 6-10 el primero grande (3 series si hay tres ejercicios o menos), 3 × 8-12 los demás grandes, 3 × 10-15 aislamiento, 3 × 12-20 abdomen y peso corporal, 3 × 30-45 s las planchas.

**Dónde se guarda**
- «Crear rutina»: rutina nueva de un día, sin activarla; el aviso ofrece «Activar».
- «Añadir a mi rutina»: un día más de la activa.
- Sin ninguna rutina todavía: solo «Crear rutina», que queda activa.

## Plan
1. `gym/routine-maker.ts` (reglas, sin pantalla) y `gym/routine-pool.ts` (selección). Pruebas: ids y grupos del banco, material, movimientos sin repetir, tiempo, orden, series, cambio de uno, guardado en los tres casos.
2. `gym/routine-maker-sheet.ts` (hoja) y entrada en `gym/routines.ts`, estilos en `gym/gym.css`.
3. Comprobar a tamaño móvil, en claro y en oscuro; todas las pruebas y los tipos.
