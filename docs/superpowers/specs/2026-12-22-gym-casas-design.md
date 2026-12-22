# Gimchop: casas para los Minimis

Estado: aprobado el 2026-12-22.

## Por qué
El perfil y las fichas de los amigos tienen un fondo rojo liso que queda soso. Con una casa detrás, cada Minimi tiene su sitio y su personalidad, y hay otro motivo para entrenar y ganar monedas.

## Objetivos
- Una casa ilustrada detrás del Minimi en el perfil y en la ficha de amigo.
- Cada persona elige la suya, y sus amigos la ven.
- Dos gratis; las demás, con monedas en la Tienda.

## No objetivos
- Muebles sueltos, decorar o visitar casas.
- Cambios en la Plaza, en las tarjetas de la lista de «Amigos» o en Supabase.

## Anti-objetivos
- Que cueste leer el nombre, el nivel o los días de la semana.
- Que se comparen las casas o las monedas de los usuarios.

## Enfoques
1. **Habitación completa** (elegida por el usuario): cada casa es una escena cerrada. Luce más y deja libre la zona del texto; dos amigos con la misma la ven igual.
2. Pared, suelo y muebles por separado: más personal, pero mucho más trabajo y con combinaciones que quedan mal.
3. Imágenes: descartado, desentonan con los Minimis, pesan más y se adaptan peor a los dos tamaños.

## Decidido por el usuario
- Gratis y con monedas; habitación completa.
- El aspecto de `assets/2026-12-22-gym-casas-muestra.html`. Es desechable: vale como referencia visual.

Lo demás son propuestas mías.

## Cómo

### Catálogo

| id | Casa | Precio |
|---|---|---|
| `habitacion` | Habitación | gratis, la de por defecto |
| `garaje` | Garaje | gratis |
| `cabana` | Cabaña | 20 |
| `loft` | Loft | 30 |
| `gamer` | Cuarto gamer | 40 |
| `atico` | Ático de noche | 50 |

### Dibujo
- Módulo propio (`home-art.ts`) con las seis escenas en SVG, mismo tamaño y mismo punto donde se coloca el Minimi: centrado en la ficha y a la derecha en el perfil.
- En el perfil, un velo del color de la casa oscurece la izquierda, y los muebles que estorban al texto no salen. El aro del nivel pasa a ser claro.
- En la ficha, el Minimi crece un poco. Si duerme, duerme en su casa.
- Las casas son iguales con cualquier tema de la app.
- Solo se mueven detalles (fuego, nieve, luces), con `transform` y `opacity`. Quietos con «reducir movimiento», del móvil o de la app.
- A 320 px, los nombres cortos dejan de partirse en dos líneas.

### Elegir
- Editor del Minimi, pestaña nueva «Casa»: miniaturas de las que tienes y un aviso de que hay más en la Tienda. La elegida se ve detrás del Minimi y se guarda con «Listo»; deshacer y salir sin guardar funcionan igual que con la ropa.
- Tienda, sección nueva «Casas»: las cuatro de pago, con vista previa. Tras comprar, «Usar» la pone sin pasar por el editor.
- Elegir casa sin haber creado un Minimi no cuenta como crearlo: sigue saliendo «Crea tu Minimi» y no da ese logro.

### Datos
- `data.home`, aparte del Minimi, con la copia de seguridad de siempre. Un valor desconocido, o una casa que no se tiene, se ve como «Habitación».
- Los amigos la reciben dentro del `character` de la ficha que ya se sube (`cards.character` es jsonb). Las versiones antiguas la ignoran. Con la casa por defecto, la ficha no cambia.
- Un amigo sin casa elegida, o con una versión antigua, sale en «Habitación».

## Pruebas
- Automáticas: catálogo y precios, compra, casa no comprada o desconocida, ida y vuelta de la copia y de la ficha, «Crea tu Minimi» y logro intactos, y las seis escenas dibujadas.
- Navegador: perfil, ficha, editor y Tienda a 320, 390 y 520 px, en claro y oscuro, con nombres largos, con un amigo dormido y con «reducir movimiento». Con datos inventados o con `prueba1`, nunca con `diego`.
- Móvil real: la hace el usuario.

## A criterio del constructor
Detalle de Garaje, Loft y Cuarto gamer dentro del estilo de la muestra, y nombres internos.
