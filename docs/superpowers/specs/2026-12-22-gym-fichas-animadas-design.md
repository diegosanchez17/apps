# Fichas animadas: la figura que hace el ejercicio

Fecha: 2026-12-22 · Estado: aprobado e implementado el 2026-12-22 (10 ejercicios) · Tamaño: proyecto

## Por qué

La ficha técnica enseña hoy dos fotos que se alternan (inicio y final) y, aparte, un mapa plano de músculos. El usuario
quiere una figura musculada, gris y con lo que trabaja en azul, que haga el ejercicio en movimiento. Así se ven a la vez
cómo se hace y qué músculo trabaja.

Ya hay una prueba que funciona, con la sentadilla con barra y el curl con mancuernas (`.superpowers/musculos-3d`, fuera de
git). El usuario ha visto el resultado y ha pedido llevarlo a la app.

## Objetivos

- En la ficha, un vídeo corto en bucle de la figura haciendo el ejercicio, con el músculo principal en azul fuerte y los
  que ayudan en azul claro.
- Verla por delante y por detrás, cuando la postura lo permite.
- Que funcione bien en cualquier móvil y con mala cobertura.
- Poder añadir ejercicios de uno en uno, sin tocar el código de la app.

**Fuera del alcance:** las miniaturas de listas y tarjetas (siguen con foto), el 3D en directo dentro de la app, una figura
femenina, elegir el color y animar los 641 ejercicios en esta entrega.

**Sería un fracaso si:** la figura enseña una técnica incorrecta; abrir una ficha tarda más que ahora; o un ejercicio sin
animación queda peor que hoy.

## Enfoques considerados

- **A. Vídeo ya grabado (elegido).** La figura 3D se graba en el PC y la app solo reproduce el vídeo. En la prueba, 4 segundos
  a 800 × 1000 pesan 348 KB. No depende de la potencia del móvil. A cambio, no se gira libremente, y si cambia el aspecto
  hay que volver a grabar todo.
- **B. 3D en directo.** Se gira con el dedo, pero descarga unos 7,4 MB la primera vez y ya va justo en el PC de la prueba
  (unos 17 ms por imagen).
- **C. Vídeo, y 3D al tocar.** Lo mejor de los dos, pero el doble de piezas que mantener.

El usuario pidió ir con la recomendada: A.

## Diseño

### La ficha

```
┌──────────────────────────────┐
│                              │
│      (figura en bucle,       │   cuadrada, fondo blanco
│       tocar = pausa)         │
│                              │
└──────────────────────────────┘
      [ Delante ]  Detrás

 Cuádriceps   ⌂ Barra
 Qué trabaja
 ● Cuádriceps …        PRINCIPAL    ● azul fuerte
 ● Glúteo mayor                     ● azul claro
 Técnica
 1 …
```

- **Con animación:** la figura sustituye a las dos fotos, a «Inicio / Final» y al mapa muscular. La lista de músculos
  y la técnica se quedan.
- **Leyenda:** cada fila de «Qué trabaja» lleva un punto del azul que tiene en la figura. Sin punto si esa línea no
  enciende ningún músculo. El azul no cambia con el color del día, porque va grabado en el vídeo.
- **Esfuerzo:** el músculo principal se oscurece al hacer fuerza y se aclara al volver, como en la prueba. El punto de la
  leyenda usa el tono oscuro.
- **Sin animación:** la ficha queda exactamente como hoy.
- **Ejercicios propios y aproximados:** no cambia nada. La ficha que ya se elige para ellos trae su animación si la tiene.
- **Delante / Detrás:** mismo estilo que «Inicio / Final». Al cambiar, el vídeo sigue en el mismo punto del movimiento. Se
  abre por el lado donde mejor se ve el músculo principal; eso se decide por ejercicio.
- **Una sola vista:** si la espalda queda tapada (press banca, hip thrust), hay un único ángulo, el que mejor enseña el
  movimiento, y no salen los botones.
- **Pausa:** tocar la figura para o reanuda, como las fotos de ahora.
- **Movimiento reducido:** no arranca sola. Se ve la imagen fija y tocar la reproduce.
- **Si el móvil no deja arrancar el vídeo** (ahorro de batería del iPhone): se queda la imagen fija con un botón de
  reproducir.

### Carga y falta de conexión

- Primero aparece una imagen fija ligera y luego el vídeo, sin saltos: el hueco es cuadrado desde el principio.
- Al abrir la ficha solo se descarga la vista que se ve. La otra, al tocar su botón.
- Lo ya visto funciona sin conexión.
- Si el vídeo no carga, se queda la imagen fija. Si tampoco hay imagen, vuelven las fotos de hoy, con su mapa y su aviso.
- **Atención con el service worker:** Safari pide los vídeos por trozos (`Range`), y `public/gym/sw.js` guarda y devuelve
  respuestas enteras. El vídeo se baja entero con `fetch` y se reproduce desde memoria (`blob:`), liberándolo al cerrar la
  ficha. Así no hay que tocar el service worker.

### Los archivos

- Dos por vista, en `gym/moves/`: `<id del banco>.front.mp4` con su imagen fija `.front.webp`, y lo mismo con `.back` si
  el ejercicio tiene vista por detrás.
- Vídeo H.264 sin sonido, 720 × 720, 25 imágenes por segundo, una repetición que enlaza sin salto. Tope: 350 KB por
  vídeo y 30 KB por imagen.
- La app sabe qué ejercicios tienen animación por los archivos que hay en la carpeta, sin lista aparte. El lado por el que
  se abre va en un archivo pequeño junto a ellos; si falta, por delante.
- Pasan por Vite, así que llevan un nombre único por versión: al regrabar uno, los móviles cogen el nuevo.
- **Espacio:** la primera entrega ocupará unos 5 MB (estimado). El banco entero rondaría 300 MB (estimado) y git
  guarda también cada versión regrabada. Al llegar a 100 MB se revisa si conviene alojarlos en otro sitio.

### Cómo se graban

- La prueba se ordena y pasa a `scripts/gym-figure/`, dentro del repositorio, para no depender de una carpeta que git ignora.
  La versión `v1` y los GIF no se llevan.
- El modelo original (6 MB) se guarda en el repositorio junto con su licencia. Lo que se genera a partir de él, no.
- `three` entra como dependencia de desarrollo. La app publicada no lo carga.
- Un comando graba los ejercicios que se le digan, con las dos vistas y sus imágenes fijas. Usa el navegador ya
  instalado y `ffmpeg`, que ya está en este PC: **nada que instalar**. No se ejecuta en GitHub.
- **Colores:** salen de las líneas de «Qué trabaja», no se escriben a mano. La primera línea es azul fuerte y las demás,
  azul claro; un músculo que está en las dos queda fuerte. Es el criterio del mapa de hoy, pero con una tabla propia más
  fina (`gym/muscle-map.ts` no cambia): el mapa junta braquial y bíceps en una zona, y la figura los distingue. La
  leyenda usa esa misma tabla. En la sentadilla el glúteo pasa a azul claro; en la prueba iba fuerte.
- **Material:** solo lo que toca el cuerpo o explica el movimiento. En el jalón, la barra, el cable, el asiento y el rodillo
  de las rodillas, sin la torre; en el press banca, el banco sin soportes; en la sentadilla, sin jaula.
- **Ejercicios:** cada uno describe su movimiento, su material y el encuadre. Los parecidos comparten movimiento.
- Al grabar ya no hay límite de móvil: se usa la malla completa, sombras más finas y bordes más suaves. También se
  suavizan los pómulos.

### Revisión de la técnica

Las posturas se ajustan a ojo, así que ningún vídeo entra en la app sin el visto bueno del usuario.

1. Las grabaciones nuevas salen en una carpeta aparte que git ignora.
2. Una página de revisión, solo en desarrollo, las enseña junto a las fotos y los pasos del banco.
3. Las aprobadas se copian a `gym/moves/`. Las demás se corrigen y vuelven a pasar.

### Licencia

- El modelo Écorché es CC BY-SA 4.0 y viene de BodyParts3D (© The Database Center for Life Science, CC BY 4.0) y
  Z-Anatomy (CC BY-SA 4.0).
- Los vídeos y el modelo modificado se publican también con CC BY-SA 4.0. Un archivo de licencia en `gym/moves/` y en
  `scripts/gym-figure/` lo dice, nombra a los autores y explica que se ha modificado.
- El README los menciona. La ficha no lleva crédito, por decisión del usuario (2026-12-22).

## Primera entrega: 10 ejercicios

| Ejercicio | Id del banco | Qué estrena |
|---|---|---|
| Sentadilla con barra | `Barbell_Squat` | Hecha en la prueba |
| Curl con mancuernas | `Dumbbell_Bicep_Curl` | Hecho en la prueba |
| Press banca con barra | `Barbell_Bench_Press_-_Medium_Grip` | Tumbado, banco |
| Peso muerto rumano | `Romanian_Deadlift` | Bisagra de cadera |
| Hip thrust | `Barbell_Hip_Thrust` | Espalda apoyada |
| Press militar | `Standing_Military_Press` | Brazos por encima de la cabeza |
| Elevaciones laterales | `Side_Lateral_Raise` | Brazos abiertos |
| Jalón al pecho agarre abierto | `Wide-Grip_Lat_Pulldown` | Sentado, polea |
| Remo con barra | `Bent_Over_Barbell_Row` | Tirón inclinado |
| Dominadas | `Pullups` | Colgado |

Cinco están en la rutina inicial de la app: press banca, press militar, hip thrust, peso muerto rumano y jalón. El resto
estrena posturas que luego se reutilizan. La rutina actual del usuario está en su cuenta y no se ha mirado: puede cambiar
la lista.

**Orden:** primero las posturas dudosas (press banca y dominadas). Si el hombro o la cadera se deforman mal y no se
arregla, se para y se decide con el usuario antes de seguir.

**Publicación:** la ficha nueva no espera a los 10. En cuanto esté lista puede salir con los vídeos ya aprobados, y los demás
se suman después.

**Después**, en entregas propias: ejercicios a un lado (hoy los dos lados se mueven en espejo) y máquinas, que piden
modelar cada aparato. Unos 21 tipos de movimiento cubren cerca del 70 % del banco, contando por nombre.

## Cómo sabremos que está bien

- El usuario aprueba los 10 vídeos.
- En su móvil, la figura arranca sola, cambia de lado y se pausa; con el modo avión, una ficha ya vista sigue funcionando.
- Pruebas automáticas: cada archivo de `gym/moves/` es de un ejercicio del banco y cada vídeo tiene su imagen; ninguno pasa
  del tope; toda línea de «Qué trabaja» que hoy enciende una zona del mapa pinta algún músculo del modelo; la ficha sin animación da el mismo resultado que hoy; con
  movimiento reducido no arranca.

## Lo que decide quien lo construya

Cómo automatizar el navegador al grabar, la organización interna de `scripts/gym-figure/`, el texto exacto de las
etiquetas para lectores de pantalla y los ajustes de compresión, mientras se respeten los topes.
