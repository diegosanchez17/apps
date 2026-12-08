# Gimnasio: más variedad en los juegos del descanso

Fecha: 2026-12-08 · App: `gym/games/` · Amplía `2026-12-08-gym-juegos-descanso-design.md`

## Intención

El usuario quiere que **cada día haya palabras y cosas distintas**. Juega 3–4 partidas por entreno (unas 4 de cada juego a la semana). Hoy las listas son cortas y el azar no recuerda lo que ya salió.

## Objetivos

- No repetir palabras, pistas ni dibujos hasta agotar la lista de ese juego; luego, nueva vuelta en otro orden.
- Listas: sopa ~500 palabras, crucigrama ~450 palabra+pista, palabra oculta ~500 respuestas y ~2.500 palabras válidas.
- Parejas: ~20 dibujos; cada partida usa 8 distintos de los últimos.

## No objetivos

- Temas por día, puzzle diario compartido, descargar contenido.

## Enfoques

1. **Memoria + listas más grandes** (*elegido por el usuario*). Lo que más se nota y apenas pesa.
2. Solo listas más grandes: el azar seguiría repitiendo a veces.
3. Tema por día: cansa antes y exige muchas más palabras.

## Diseño

- `GamesState.seen?: Partial<Record<GameId, string[]>>`, en el mismo almacén `gym-games` (por móvil, fuera de la copia).
- Al empezar partida: el contenido no visto es el repertorio; si queda menos del mínimo que el juego necesita (sopa 24, crucigrama 80, palabra oculta 1, parejas 8), se vacía la memoria de ese juego y se usa la lista entera.
- Lo usado (palabras colocadas, respuesta, dibujos) se añade a la memoria.
- Listas escritas a mano, sin listas de terceros. Palabras válidas: lista a mano más plurales derivados de una lista de palabras de 4 letras terminadas en vocal.
- Iconos nuevos en `shared/icons.ts` (añadidos al final), nombres en español para el lector de pantalla.
