# Estiramientos al terminar el entreno

Fecha: 2026-12-27 · Estado: aprobado el 2026-12-27 · Tamaño: proyecto

## Por qué
El usuario ya estira al acabar, pero hace «de los que se suele acordar». Quiere hacer siempre los mismos, los que tocan
según lo entrenado, y bien hechos.

## Objetivos
- Al terminar, una sesión guiada con los estiramientos de los músculos de ese día.
- El mismo día de la rutina da siempre los mismos, en el mismo orden.
- Que se vea cómo se hace cada uno: figura, dos o tres pasos y el error típico.
- Entre 4 y 6 minutos, sin tener que tocar el móvil.

**Fuera del alcance:** editar la lista, monedas o premios, calentamiento, estirar un día sin entreno, estiramientos en el banco.

**Sería un fracaso si:** hay que estirar para que el entreno se guarde; salen cosas distintas cada vez; o una figura enseña
una mala postura.

## Enfoques considerados
- **A. Sesión guiada después de guardar (elegido).** El entreno nunca depende de estirar.
- B. Último paso del entreno, en la tira de figuras. Se ve más, pero deja el entreno abierto hasta estirar.
- C. Lista sin temporizador. Rápida de hacer, pero hay que contar el tiempo.

## Qué toca en cada caso
Lado = 30 s por lado. Los demás, 30 s en total. Entre posturas, 5 s para colocarse.

| Músculo | Primero | Segundo |
|---|---|---|
| Glúteos | Figura 4 tumbado (lado) | Rodilla al hombro contrario (lado) |
| Cuádriceps | Talón al glúteo, de pie (lado) | Zancada con la rodilla en el suelo (lado) |
| Femorales | Pierna en alto, tumbado (lado) | Sentado, una pierna estirada (lado) |
| Aductores | Mariposa | |
| Abductores | Giro sentado, pierna cruzada (lado) | |
| Gemelos | Gemelo en la pared (lado) | |
| Lumbares | Rodillas al pecho | |
| Dorsales | Postura del niño | Dorsal agarrado a un soporte (lado) |
| Espalda media | Abrazo al frente | |
| Pecho | Brazo en el marco de una puerta (lado) | Manos atrás entrelazadas |
| Hombros | Brazo cruzado por delante (lado) | |
| Tríceps | Codo detrás de la cabeza (lado) | |
| Bíceps | Brazo atrás en la pared (lado) | |
| Antebrazos | Brazo al frente, tirar de los dedos (lado) | |
| Trapecios | Oreja al hombro (lado) | |
| Abdomen | Cobra | |

**Regla:** cuentan los músculos principales de los ejercicios del día en la rutina, ordenados por series. Entra el primero de
cada músculo, hasta seis. Si salen menos de cinco, se completa con el segundo de los más trabajados. No influyen los cambios
de «solo hoy» ni acabar antes. Dentro de la sesión van primero los de pie y luego los del suelo.

Con la rutina inicial (probado con el banco actual):

| Día | Estiramientos | Dura |
|---|---|---|
| Cuádriceps y femoral | Talón al glúteo, zancada, pierna en alto, sentado con una pierna estirada, mariposa | 5:15 |
| Empuje | Brazo en el marco, manos atrás, brazo cruzado, codo detrás de la cabeza | 4:05 |
| Glúteo | Figura 4, rodilla al hombro contrario, pierna en alto, giro sentado, rodillas al pecho | 5:15 |
| Tirón | Abrazo al frente, dorsal en un soporte, brazo cruzado, brazo atrás en la pared, postura del niño | 4:40 |

## Diseño
- **Entrada:** botón «Estirar · 5 min» en la tarjeta de la celebración y, el resto del día, en el resumen de hoy de Entreno.
- **Pantalla:** progreso arriba, figura grande con el músculo en azul, nombre, pasos, error típico, lado y cuenta atrás.
  «Pausa» y «Saltar» abajo. Pasa sola al siguiente lado o postura, con el mismo aviso que el descanso. La pantalla no se apaga.
- **Figuras:** 21 nuevas, con `scripts/gym-figure`: la figura entra en la postura, la mantiene y respira.
- **Al acabar:** el entreno queda como «Estirado» en el Historial. Salir a medias no lo marca. No cambia la duración del entreno.
- **Ejercicios propios que el banco no conoce:** no aportan músculos. Si no hay ninguno conocido, no sale el botón.

## Lo que queda a criterio de quien lo construya
Los textos de cada postura (escritos para la app, sin copiar), el ángulo de cada figura y las animaciones de paso.

## Comprobación
Pruebas de la regla (mismo día, misma lista; topes; orden), de la cuenta atrás y de la marca en el Historial. Las 21 figuras
revisadas una a una. Pantalla vista a 320, 375 y 430 px, clara y oscura.
