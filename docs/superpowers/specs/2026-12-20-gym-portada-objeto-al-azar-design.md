# Portada del gimnasio: un objeto al azar en cada apertura

## Por qué
La portada (`gym/index.html`, `#splash`) cuenta siempre el mismo chiste: cae una pesa rusa de «404 KG» sobre el
personaje. Se ve en cada apertura y cansa. Que cambie lo que cae mantiene el chiste fresco sin rehacerlo.

## Objetivo
Cada apertura cae uno de tres objetos, al azar y sin repetir el de la vez anterior:

| id | Objeto | Dónde aterriza lo que lleva en la mano |
|---|---|---|
| `kb` | Pesa rusa «404 KG» (la actual, sin cambios) | sobre el asa, como ahora |
| `plate` | Disco de 20 kg de canto, azul de competición, «404 KG» en el centro | sobre el canto superior |
| `db` | Mancuerna hexagonal de pie, «404» en cada cabeza | sobre la cabeza de arriba |

## No objetivos
- No cambia la historia ni los tiempos: sorbo, mirar arriba, pánico, golpe, polvo, pulgar.
- No pasa a pixel art: se mantiene el dibujo vectorial actual para que cuadre con el personaje (mi decisión).
- Sin ajuste para elegir objeto.

## Enfoques considerados
1. **Variantes en el mismo SVG + script en línea que elige** (elegido): las tres van en el HTML, el script que ya hay
   tras `#splash` marca `data-weight` y el CSS muestra solo esa. Funciona desde la primera pintura, como la portada actual.
2. Dibujar el objeto desde `boot.ts`: llega tarde (el módulo carga después de la primera pintura) y el objeto podría
   faltar al caer.
3. Una animación distinta por objeto (disco rodando, etc.): más gracioso, pero triplica el trabajo; queda para otra vez.

## Diseño
- Cada objeto es un `<g class="weight" data-w="kb|plate|db">`; reutiliza `sp-drop`, la sombra, el polvo y el temblor.
- CSS: `#splash .weight:not([data-w="…"])` oculto según `#splash[data-weight]`. Por defecto (sin script) `kb`.
- El aterrizaje de lo que vuela usa una variable `--land` (px) en `sp-fly` y `sp-fly-stick`, distinta por objeto,
  para que quede apoyado encima del objeto elegido.
- El script guarda el último en `localStorage` (`apps:gym-splash-weight`) y elige entre los otros dos; si el
  almacenamiento falla, elige entre los tres.
- Movimiento reducido: sigue igual (oculta `.weight`, todos los objetos).
- El pulgar sigue saliendo por la derecha: los tres objetos llegan abajo hasta x≈150.

## Queda al constructor
Formas y colores exactos, siempre en la paleta de la portada actual.

## Ampliación (2026-12-20): una historia por objeto

Aprobado en la conversación. La pesa rusa no cambia.

- **Mancuerna (~5,2 s):** bebe, oye, mira arriba; la mancuerna cae de pie a su izquierda (polvo, temblor). Susto sin
  soltar el batido. Alivio: cara sonriente, el aviso desaparece, otro sorbo. La mancuerna se tambalea y se vuelca a la
  derecha como una ficha de dominó; vuelve el susto un instante y lo aplasta (polvo, temblor). El pulgar asoma en el
  hueco bajo la barra.
- **Disco (~4,8 s):** bebe, oye, mira; el disco entra rodando por la izquierda. Él huye a la derecha a saltitos,
  inclinado, cara de susto, con el batido en la mano. El disco pasa y sale por la derecha. Él se asoma por el borde
  derecho de la pantalla, sonriendo, y saca el pulgar.
- Con mancuerna y disco no se lanza el batido (no hay aterrizaje ni efectos `ld-*`); solo la pesa rusa los tiene.
- El borde de la pantalla se calcula al abrir (variable `--edge` en unidades de la escena) para que el disco entre y
  salga desde fuera y él se asome desde el borde real, también en ordenador.
- El tiempo máximo de seguridad de `boot.ts` pasa de 5,2 s a 6,5 s.
- Movimiento reducido: igual que ahora.
- Corrección (2026-12-20): la mancuerna mide 50 × 100 (dos tercios de su altura), está a un paso a su izquierda y se
  vuelca sobre su propia esquina inferior derecha; al caer lo deja aplastado bajo la barra (no desaparece) y el pulgar
  sale por el extremo izquierdo.
- Retirada (2026-12-20): la mancuerna no convence y se quita. Quedan la pesa rusa y el disco; como nunca se repite
  el de la vez anterior, se turnan. El tiempo máximo de seguridad baja a 5,6 s (el disco dura 4,55 s + 1 s de fundido y margen).
