# Gimchop: plaza

Estado: aprobado el 2026-12-22.

## Por qué
Una plaza como la de los Miis de la Wii: tu Minimi y los de tus amigos juntos y vivos, no en una lista. Cuenta de un vistazo cómo va el grupo, y apetece volver para ver quién ha entrenado hoy y quién se ha dormido. Se apoya en las amistades (`2026-12-22-gym-amistades-design.md`).

## Qué
- Una pantalla «Plaza», un parque de calistenia, con tu Minimi y hasta 9 amigos.
- Cada uno se comporta según el día de su último entreno.
- Al tocar a alguien, pone una cara y dice algo. Desde ahí se abre su ficha.
- El cielo cambia con la hora del móvil.

## No objetivos
- Presencia en directo, saludos, despertar a alguien, mensajes, avisos, objetos o decoración comprable. Saludar y despertar serían el siguiente paso, con diseño propio.
- Cambios en Supabase: `list_friends()` ya da todo lo necesario.
- Desplazarse por la plaza, hacer zoom o arrastrar Minimis.

## Anti-objetivos
- Enseñar más de lo que ya enseña «Amigos».
- Que gaste batería sin verse o vaya a tirones en un móvil normal.
- Que un fallo aquí afecte a entrenar o al arranque.

## Enfoques
1. **Plaza viva** (elegida por el usuario): caminan y cambian de sitio con los dibujos actuales. Hay que crear el paso y el escenario, y cuidar el rendimiento.
2. Foto de grupo: Minimis quietos en sus poses. Menos trabajo y caben más, pero pierde la gracia.
3. 3D: descartado, obligaría a redibujar toda la ropa, los peinados y los objetos.

## Decidido por el usuario
- La plaza viva, con el comportamiento según el último entreno.
- El aspecto y la forma de andar de la muestra: `assets/2026-12-22-gym-plaza-muestra.html`. Es desechable: vale como referencia visual, no como código. Se abre con el servidor de desarrollo.

Lo demás son propuestas mías, abiertas a corrección.

## Cómo

### Entrada y navegación
- Vista nueva `plaza`, dentro de la pestaña «Perfil». Se abre desde una tarjeta grande, la primera de «Amigos», encima del formulario. El botón de volver lleva a «Amigos».
- La tarjeta enseña un trozo quieto del parque y «Hoy: 3 de 6» (sin lista cargada, solo el título). Se actualiza sin borrar lo que se esté escribiendo en el formulario.
- La escena ocupa toda la pantalla, sin scroll. La cabecera es transparente, sobre el cielo, como en la muestra. La barra de pestañas sigue visible: el césped continúa por detrás, pero nadie se coloca debajo.
- La escena se ajusta al ancho y al alto, así que barra, banco y Minimis caben siempre. En pantallas anchas o bajas se centra y el cielo y el césped rellenan el resto.
- En la cabecera, «Plaza» y «Hoy: N de M»: quiénes han entrenado hoy, contándote a ti. M cuenta a todos tus amigos, también a los que no salen esta vez. Sin lista cargada, la cabecera enseña solo «Plaza».

### Quién sale
- Tú siempre, con tus datos de este móvil. Los demás, con la ficha de `list_friends()`; solo los de tipo `friend`.
- Con más de 9 amigos: los 6 que entrenaron hace menos y 3 del resto, que van rotando en cada visita. La selección no cambia durante la visita; solo si eliminas a uno entra otro en su lugar.
- Todos salen con las manos vacías, para que se vean bien al andar y celebrar. Se ve su ropa elegida, también la sudadera estampada.
- Un amigo sin ficha sale con el Minimi por defecto y su nombre de usuario, paseando, y dice «Aún no he abierto la versión nueva». No cuenta como dormido.
- El nombre va bajo cada uno, siempre a 12 px o más en pantalla, y se corta con puntos suspensivos si no cabe. El tuyo es «Tú», en el color de la marca.

### Qué hace cada uno

| Último entreno (días de calendario) | Qué hace | Cara | Qué dice |
|---|---|---|---|
| Hoy | Hasta 2 amigos, en la barra; el resto pasea deprisa y celebra | carcajada | «¡Hoy ya está!» |
| 1 o 2 | Pasea despacio, con pausas | sonrisa | «Entrené ayer.» / «Entrené hace 2 días.» |
| 3 o 4 | En el banco, 2 sitios | seria | «Llevo N días de descanso.» |
| 5 o más | Duerme en el césped, hasta 3 tumbados | cansada | «Zzz… N días sin entrenar.» |
| Nunca | Duerme en el césped | cansada | «Mi primer entreno está por llegar.» |

- Si se llenan, el resto se sienta en unos muretes bajos alrededor de la plaza; los que duermen, con los ojos cerrados y sus Zs. Diez dormidos también tienen que caber. Quien descansa nunca pasea por falta de sitio.
- Si alguien entrena mientras miras la plaza, cambia de estado sin que se reinicien los demás.
- Una fecha futura (otra zona horaria) cuenta como hoy.
- «5 semanas seguidas» se añade a la frase con la misma regla que `activityLabel`: desde 2 semanas y solo si la racha sigue viva. Los que duermen no la dicen, aunque siga viva.
- Los que pasean eligen un punto libre, sin pararse encima de otro ni tapar los nombres. Cruzarse al andar sí vale. Los de delante se ven más grandes y tapan a los de detrás.

### Al tocar
- Quien anda se para. Pone una cara, da un saltito si está de pie y aparece un bocadillo con su nombre, su frase y «Ver ficha», que abre la hoja que ya existe en «Amigos». El tuyo no lleva ese botón.
- El bocadillo se cierra a los 6 segundos, al tocar fuera o al tocar a otro. Si se abrió con el teclado o un lector de pantalla, no se cierra solo. Va justo después de su Minimi en el orden de lectura.
- Siempre cabe en la pantalla: encima si hay sitio y, si no, debajo o al lado. Después, el Minimi sigue con lo suyo.
- «Ver ficha» cierra el bocadillo; al cerrar la hoja, el foco vuelve al Minimi, o a la plaza si ya no está.
- Si se elimina al amigo desde la ficha, desaparece de la plaza.

### Cielo
Día de 7 a 18, tarde de 18 a 21 y noche de 21 a 7, según el reloj del móvil. Es independiente del tema claro u oscuro. La cabecera y los nombres se leen bien en los tres.

### Estados
- **Sin amigos:** sales tú solo, con «Invita a alguien para llenar la plaza» y un botón que lleva a «Amigos».
- **Cargando:** sales tú y los demás van llegando.
- **Sin conexión:** si hay lista cargada, se usa. Si no, sales tú, con un aviso y «Reintentar».
- **La lista cambia con la plaza abierta:** entran o salen solo los que cambian; los demás no se reinician, tampoco si la app redibuja la pantalla por otro motivo.

### Movimiento y rendimiento
- El paso se hace con el dibujo actual partido en tres capas (dos piernas y cuerpo), que se mueven enteras. Las faldas van con el cuerpo, sin partirse. En los que andan solo se animan `transform` y `opacity` de capas enteras; las poses sentada y dormida pueden conservar sus animaciones internas si la medición en el móvil lo permite.
- Todo se detiene al salir, con la app en segundo plano o con una hoja abierta encima.
- Objetivo: 10 Minimis sin tirones en un móvil real. Si no llega, se reduce el máximo, no el dibujo.
- Con «reducir movimiento», nadie anda ni se balancea: cada uno está quieto en su sitio y su pose, y al tocarlo solo cambian la cara y el bocadillo.

### Accesibilidad
- Cada Minimi es un botón con nombre y estado («Marta, entrenó ayer»), en un orden fijo aunque se muevan. El bocadillo se anuncia.
- Zona de toque de al menos 44 px de ancho, sin solaparse en la barra, el banco y los muretes.

## Pruebas
- Automáticas: estado según los días (0, 1, 2, 3, 4, 5, nunca, futuro, sin ficha), frases y racha, selección y rotación con más de 9 amigos, reparto de sitios, contador «Hoy», franjas del cielo y nombres escapados.
- Dibujo: el andante se dibuja con cada prenda de abajo, calzado y complexión sin huecos en la cadera ni faldas partidas.
- Navegador, con `prueba1` y `prueba2` (nunca `diego`) y con listas simuladas de 0, 1, 9 y 20 amigos: entrar, tocar, abrir la ficha, volver, sin conexión, los tres cielos, reducir movimiento móvil estrecho (320 px) y pantalla ancha y baja. También con 10 dormidos.
- En un móvil real: fluidez y toques. La hace el usuario.

## A criterio del constructor
- Detalle visual del parque, tiempos y curvas, dentro de lo que enseña la muestra y con las pautas de Emil Kowalski, Impeccable y Taste.
- Módulos y nombres internos.

## Escenario nuevo (2026-12-22)
El usuario pidió una plaza mucho más vistosa. Cambia el dibujo (`gym/plaza-scene.ts`); los sitios, el comportamiento y los datos siguen igual, y el aspecto de la muestra deja de ser la referencia.
- Parque: ciudad al fondo, árboles, flores, farolas, guirnaldas, fuente con una kettlebell dorada, esterillas y, en el suelo, un corazón con una mancuerna.
- Ambiente: nubes, globo, pájaros y mariposas de día; estrellas, luciérnagas y luces de noche; nieve mientras dure `isChristmas`.
- Rendimiento: el parque es un dibujo quieto; lo que se mueve son capas aparte que solo cambian `transform` u `opacity`. Con «reducir movimiento» queda todo parado, sin nieve ni gotas.

## Rediseño (2026-12-24)
El usuario pidió mejorar el diseño y eligió «mismo parque, rehecho» frente a una playa con gimnasio o una plaza de pueblo. Los estados, las frases y los datos siguen igual.
- **Por qué:** los Minimis andaban por una franja estrecha y se tapaban caras y nombres; el mosaico, los banderines y las flores competían con ellos, y sobraba cielo.
- **Suelo:** un óvalo de losas claras, más ancho que la pantalla, con una flor casi del mismo tono en el centro. La zona de paseo pasa de 84 a 186 unidades de fondo.
- **Fondo:** ciudad en la bruma, arboleda, dos árboles que enmarcan, barras, banco y, al final de un camino, la fuente. Una sola guirnalda de luces; sin banderines.
- **Sitios:** los muretes de atrás quedan por debajo de los nombres del banco y de la barra. Quien pasea se para donde no tape a nadie (`apart`), si hay hueco.
- **Barra:** las manos no se separan nunca de ella. En la dominada sube el cuerpo y los brazos se doblan por el codo (`pullerSvg`) hasta pasar la barbilla; quien solo cuelga se mece por debajo.
- **Cabecera:** se llama «Plaza Minimi» y ya no lleva el contador «Hoy: N de M», ni aquí ni en la tarjeta (lo pidió el usuario).
- **Navidad:** nieva sobre el césped entero, las flores se esconden y las luces son de colores.
