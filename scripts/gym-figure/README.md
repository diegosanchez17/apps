# Figura animada de las fichas de ejercicio

Dibuja en 3D una figura con los músculos a la vista, la mueve y graba los vídeos que enseña la ficha técnica de Gimchop.
Nada de esta carpeta llega a la aplicación: solo los vídeos aprobados, en `gym/moves/`.

Hace falta Chrome o Edge, y `ffmpeg`.

```sh
node scripts/gym-figure/build.mjs                # una vez: prepara model/figure.*
npm run figure -- --sheet Barbell_Squat          # ocho momentos en una imagen, para ajustar la postura
npm run figure -- Barbell_Squat                  # vídeos e imágenes en out/
```

Para revisarlos, `npm run dev` y abre `/scripts/gym-figure/review.html`. Los aprobados se copian de `out/` a
`gym/moves/`, y la ficha los usa sola. Si un ejercicio se abre mejor por detrás, añade su id a `gym/moves/start-back.json`.

## Añadir un ejercicio

1. Crea `moves/<nombre>.js` con `total` (segundos), `views`, `gear` y `pose(t)`, y añádelo a `moves/index.js` con su id
   del banco. La postura sigue los pasos escritos en su ficha.
   Si cada lado hace una cosa, `arm`, `foot`, `leg` y `girdle` van en pareja `[izquierda, derecha]`, los dos escritos como
   si fueran el izquierdo; con `only: 'left'` solo se colorea ese lado.
   Con `open: true` la mano va abierta, y con `ball: true` el pie gira sobre la punta con los dedos planos.
   Las máquinas están en `machines.js`; el resto del material, en `gear.js`.
2. `npx vitest run scripts/gym-figure`.
3. Ajústalo con `--sheet` y grábalo.

| Archivo | Qué hace |
|---|---|
| `build.mjs`, `lib.mjs`, `hand.mjs`, `head.mjs` | Del modelo original a la figura: manos, cara, pies, volumen y fibras |
| `rig.js` | Esqueleto: de la postura al giro de cada articulación |
| `figure.js`, `gear.js`, `stage.js` | Dibujo: músculos y colores, material, luces y cámara |
| `clash.js` | Mide si una parte del cuerpo atraviesa otra en una postura |
| `pieces.js` | Qué piezas del modelo son cada músculo de la app |
| `record.*` | Grabación con Chrome y ffmpeg |
| `body.*`, `regions.js`, `trace.js` | El cuerpo de los mapas de músculos |
| `page.mjs` | Abre una página en un Chrome oculto y recibe lo que dibuja |

## Cuerpo de los mapas de músculos
`npm run figure:body` deja en `gym/body/` la misma figura de pie, de frente y de espalda: su luz, sin color (`front.webp` y
`back.webp`), y el contorno de cada músculo (`shapes.json`). La app pinta los contornos del color que toque y pone la luz
encima. Qué músculos forman cada zona está en `regions.js`. Con `-- --check` guarda además en `out/` la figura tal como se dibujó.

## Estiramientos
Sus posturas están en `moves/stretches.js` y se graban igual, por su id (`npm run figure -- abrazo`). Tienen una sola vista: se
copia `out/<id>.front.mp4` y `.webp` a `gym/stretches/<id>.mp4` y `.webp`. Los que van por lados se graban estirando el
izquierdo; la app les da la vuelta para el derecho.
Dónde van manos, codos y pies está en `moves/stretch-holds.json`, en cinco momentos de la entrada. `stretches.test.ts` avisa si algo
atraviesa el cuerpo más de 2 cm.

## Calentamiento
En `moves/warmups.js`, igual que los estiramientos pero en movimiento continuo: el vídeo da la vuelta sin parar. Se copian a
`gym/warmups/`, y `warmups.test.ts` comprueba manos, choques y suelo en ocho momentos de la vuelta.
