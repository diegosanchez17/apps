# Gimchop: interfaz nueva (dirección A, «Ordenada»)

Estado: aprobado el 2026-12-24. La dirección se eligió el 2026-12-24 entre tres, sobre una maqueta que se toca.

Dibujos: `assets/2026-12-24-gym-interfaz/`. Si un dibujo y este texto no coinciden, manda el texto.

## Por qué
- La portada enseña cuatro entrenos iguales y no dice cuál toca.
- La Tienda tiene pestaña propia y la plaza está a tres toques.
- La semana y los totales se repiten en Perfil y en Progreso.
- El rojo significa a la vez marca, Glúteo y «Cerrar sesión».
- Hay unos veinte redondeos y más de veinte tamaños de letra distintos.

## Objetivos
- Abrir la app y empezar el entreno que toca con un toque.
- Cada cosa en un solo sitio, a dos toques como mucho desde el menú.
- Una sola familia de formas, letras y colores en toda la app.

## No objetivos
- No cambian los datos guardados, la sincronización, las monedas, los precios, los logros ni las reglas de entrenamiento.
- No se añaden funciones. Todo lo que hoy se puede hacer se sigue pudiendo hacer, salvo lo que dice «Desaparece».
- No se rehace el contenido del editor del Minimi, los juegos, las celebraciones, la ficha de un amigo ni la ficha técnica: solo reciben formas, letras y botones nuevos.
- La pantalla de inicio y la de entrar con contraseña no cambian.

## Lo que sería un fracaso
- Más toques que hoy para apuntar una serie.
- Perder un dato a medio escribir.
- Publicar la app a medio cambiar, con pantallas de dos estilos.
- Comparar o clasificar a los amigos.

## Enfoques
- **A. Ordenada (elegida).** Fondo limpio, un solo bloque de color y cuatro pestañas. Arregla lo que estorba y es la que menos obliga a reaprender.
- B. La casa. De videojuego, con la casa como portada. El gimnasio queda detrás del juego y es la que más trabajo lleva.
- C. Color a tope. El color del día llena la pantalla. No se ven todos los ejercicios a la vez y habría que rehacer los temas de la Tienda.

## Aspecto

**Colores.** Se usan las variables que ya existen, así que los diez temas de la Tienda valen sin tocarlos (`temas.webp`):

| Uso | Variable |
|---|---|
| Fondo | `--bg` |
| Bloques y botones suaves | `--surface` |
| Lo que va encima de un bloque, y la barra | `--surface-2` |
| Texto y texto secundario | `--text`, `--muted` |
| Líneas finas | `--border` |
| Botón principal | fondo `--text`, letra `--bg` |

- El color del día sale solo donde identifica un entreno: el bloque del que toca, sus marcas y su progreso, el botón «Serie hecha», los puntos y círculos de cada día, su pastilla cuando está elegida, la fecha en el Historial y su gráfica de kilos. Su texto encima lo decide `paintFor()`.
- El rojo de marca queda para la placa de nivel y su barra. Lo que borra o cierra sesión usa `--danger`.
- En el tema Pokémon los títulos siguen en amarillo.

**Formas.** 28 px en bloques grandes y hojas; 20 px en tarjetas medianas; 14 a 16 px en botones y miniaturas; redondo del todo en pastillas, pestañas y barra. Lo que va junto comparte un bloque de 20 px (`.blk`, fondo `--surface`) con líneas finas entre sus filas; en los temas oscuros lleva además un borde muy fino, porque su tono casi se confunde con el fondo. Los datos cortos van en etiquetas con fondo.

> Cambio del 2026-12-25, pedido al usarla: antes las listas iban sin cajas y todo parecía pegado. Se eligió «por bloques» frente a una caja por fila, que ocupa más y hace destacar menos la serie que toca. Vale para todas las listas: Entreno, Entrenando, Rutinas y su editor, las tres vistas de Progreso (un bloque por sección y por semana), Logros (uno por grupo de medallas, y la muestra del Minimi) y Ajustes. El nombre del bloque va fuera, a 15 px y en gris; dentro solo en las secciones de Progreso con gráfica o cifras. Amigos y Tienda ya iban en tarjetas.

**Letra.** Archivo ancha para títulos y cifras grandes: 31, 25 y, en cifras, 28. Montserrat para lo demás: 17, 15 y 13 a 14. Nada por debajo de 12.

**Botones.** El principal mide 56 px de alto y hay uno por pantalla. Editar, duplicar y borrar siguen siendo iconos pequeños en caja, de 44 px. Todo lo que se toca mide al menos 44 px.

**Movimiento.** El que ya tiene la app: hundirse al tocar, entrar y volver entre pantallas, y las hojas. Se añade la pastilla negra del menú, que se desliza a la pestaña nueva en 220 ms. Con «reducir movimiento», solo fundidos.

## Menú
Barra flotante con **Entreno, Progreso, Minimi y Amigos**. La activa lleva una pastilla negra (clara de noche). Siempre visible, también entrenando; solo se aparta con el teclado abierto, como hoy. El icono de Minimi es su cara.

| Pantalla | Hoy | Nueva |
|---|---|---|
| Rutinas, editor de rutina, banco | Pestaña Rutinas | Entreno, botón con el nombre de la rutina |
| Crear rutina automáticamente | Varita sin nombre | «Nueva rutina» (entera) y «Añadir día» (uno) |
| Tienda | Pestaña propia | Minimi |
| Logros, Ajustes | Perfil | Minimi |
| Amigos y plaza | Dentro de Perfil | Pestaña propia |
| Semana en círculos | Perfil y Progreso | Entreno |
| Totales de siempre | Perfil y Progreso | Progreso |

- El aviso de solicitudes de amistad pasa a la pestaña Amigos.
- Tocar la pestaña en la que ya estás vuelve a su primera pantalla.
- Los títulos van a la izquierda y grandes. En las pantallas interiores, flecha de volver, título y a la derecha su acción. La cabecera se queda fija y le sale una línea fina al bajar. En Entreno, la rutina activa va en una pastilla llena, como la pestaña activa, porque lleva a un menú imprescindible (25-12-2026).

## Entreno
Arriba, el título y el botón con el nombre de la rutina activa. Debajo, los siete días de la semana en un bloque: el día entrenado es un círculo del color de su entreno (el último, si hubo dos), hoy lleva un borde y los demás son solo su letra.

**El bloque grande**, según el caso, por este orden:
1. **Sin rutina** (`menu-lados-primera-vez.webp`): «Crea tu primera rutina», con «Que me la haga la app» y «La hago yo», y el banco debajo. Sin semana ni botón de rutina.
2. **Rutina sin ejercicios:** «Esta rutina aún no tiene ejercicios» y «Editar rutina».
3. **A medias** (`a-medias-saltado-logros.webp`): el entreno en curso, «A medias, 6 de 16 series» y «Seguir». Está en curso si su última serie marcada es de hace menos de 12 horas. Si hay varios, el más reciente.
4. **Ya has entrenado hoy** (`amigos-tienda-hecho.webp`): nombre, series, duración, marcas nuevas y monedas del último entreno de hoy. Debajo, «Tus entrenos», una sola lista: la abre el día que tocará mañana, pintado de su color, con «Siguiente», sus ejercicios y su tiempo, sin botón de empezar. Sigue el resto, que termina con el que acabas de hacer: dice «hoy» y se puede repetir.
5. **Lo normal** (`noche.webp`): el día que va detrás del último entrenado (`nextDayId`), con ejercicios, tiempo aproximado, figuras y «Empezar».

Debajo, «O elige otro» con el resto de días y cuándo fue la última vez, o «A medias, 3 de 15 series» si tiene algo marcado, sea de cuando sea. Tocar uno lo abre. Un día sin ejercicios dice «Sin ejercicios todavía». Con un solo día y sin nada más que elegir, no sale la lista.

- El Minimi se sienta en el borde del bloque con la frase de hoy en un bocadillo pegado a él, con el pico hacia su boca, discreto: alargado y con el fondo de los bloques, un punto más claro de noche. Conserva la cara según la semana y reacciona al tocarlo. Deja de cambiar de sitio y de postura.
- Se ven cinco figuras como mucho; si hay más, la quinta dice «+3».
- Reabrir la app con un entreno elegido hoy o en curso entra directo en él. Uno abandonado hace días ya no: espera en la lista, con lo apuntado. La flecha vuelve a la portada.

## Entrenando
De arriba abajo (`menu-lados-primera-vez.webp`, `noche.webp`):

- **Cabecera:** volver, nombre del día y «Terminar». Este aparece con la primera serie marcada y se rellena con el color del día al completarlo todo. Antes de eso pregunta, como hoy.
- **Tira de ejercicios:** una figura por ejercicio y se toca para ir a él. El abierto lleva borde, el terminado un tic y el saltado va apagado. Con más de cinco, la tira se desliza y enseña siempre el abierto. Acaba en un hueco de borde discontinuo con un «+» para añadir otro, solo hoy (petición del 2026-12-25: es del entreno, no de un ejercicio, y salía en el menú de todos). No va fijo a la derecha, porque taparía figuras.
- **Barra de progreso** de todo el entreno.
- **Ejercicio:** nombre, «?» que abre su ficha técnica y, a la derecha, el objetivo y el descanso en dos etiquetas, una encima de otra y sin iconos. Debajo del nombre, siempre, la nota que tiene en la rutina («Por pierna», «palmas enfrentadas»). Y cuando toca, en etiquetas: «Prueba con 44 kg», «Solo hoy» o de qué ejercicio son los pesos de guía.
- **Series:** una línea por serie, y la que toca en grande con − y + para kilos y repeticiones y el botón «Serie 2 hecha».
- **Al pie del bloque de series:** cuántas son, con − y +. Debajo del bloque, a la izquierda, el menú «···» (nota, cambiar y saltar; los dos últimos, solo hoy); en uno terminado o dejado a medias solo queda la nota, con su botón en vez del menú. La nota de hoy y la última que dejaste salen debajo.

**Apuntar una serie**
- Salen los kilos y repeticiones de la última vez. Si están bien, un toque en «Serie hecha».
- − y + cambian los kilos según el material (2, 2,5 o 5) y las repeticiones de una en una. Manteniendo pulsado, siguen. Nunca marcan la serie.
- Tocar la cifra abre el teclado para escribir cualquier valor, con decimales. Al salir de las repeticiones recién escritas la serie se marca sola y empieza el descanso, como hoy. Escribir solo los kilos no la marca.
- **Sin peso:** la casilla de kilos enseña «–» y la serie vale solo con repeticiones, como hoy. Bajar del primer escalón vuelve a «–», nunca guarda «0». En los ejercicios asistidos el 0 sí vale: es sin ayuda.
- Si faltan las repeticiones, «Serie hecha» lleva a la cifra que falta en vez de marcarla, con las reglas de hoy (`missingField`).
- Tocar otra línea la abre en grande para hacerla o corregirla, aunque no sea su turno. En una ya hecha, el botón dice «Listo» y devuelve a la que toca.
- Tocar el círculo de una línea la marca o la desmarca, como hoy.
- Lo que se cambia se guarda al momento, también sin marcar la serie. Las cifras de la última vez que solo se ven no se guardan hasta marcarla.

**Por lados:** alternando, cada línea dice «Izq» o «Der» y el botón «Derecha hecha». Primero un lado entero y luego el otro: dos grupos con título.

**Al terminar un ejercicio** se pasa solo al siguiente pendiente, como hoy. Si vuelves a uno terminado, sale «Siguiente: Remo en T». Con todo hecho, «Terminar entreno» en grande.

**Ejercicio saltado:** «Hoy no lo haces», «Recuperar» y «Siguiente». Uno dejado a medias enseña sus series hechas y «Recuperar».

**Descanso:** barra oscura encima del menú con el Minimi, el tiempo, «+15 s», «Saltar» y «Jugar». Su fondo se va llenando. No tapa la serie que toca.

**Al terminar el entreno:** la misma celebración y los mismos avisos, y se vuelve a Entreno con el resumen de hoy en vez de al Historial.

## Rutinas
Se abre desde Entreno (`rutina-dia-banco.webp`).

- **Lista:** la activa arriba con sus días y el enfoque de cada uno, y editar y duplicar en iconos. Debajo, «Otras rutinas» con «Activar» y su «···», las archivadas plegadas y el banco. Cada lista acaba con lo que se le añade: «Añadir día» al final de los días y «Nueva rutina» al final de las rutinas, con la misma forma y sin botón grande.
- **Una rutina es un conjunto de días** (cambio del 24-12-2026, pedido al probarla): se crean por separado y ninguna de las dos hojas ofrece la otra.
  - **Nueva rutina:** «La hago yo» o «Que me la haga la app». La app pregunta cuántos días (de 2 a 6), cuánto tiempo y con qué, y propone todos: 2, tren superior e inferior; 3, empuje, tirón y pierna; 4, superior e inferior dos veces; 5, los tres más superior e inferior; 6, los tres dos veces. Sin material no hay ejercicios de tirón, así que va por mitades del cuerpo. Cada día se abre para cambiarlo antes de «Crear rutina». No se activa sola.
  - **Añadir día:** «Lo hago yo» o «Que me lo haga la app», desde la lista o desde el editor. La hoja dice a qué rutina va, y el botón final también.
- **Editor:** el nombre se toca para cambiarlo, los días van en pastillas que se ordenan arrastrando y los ejercicios en líneas. Bajo las pastillas, el nombre y el enfoque del día con editar y quitar en iconos; editar abre su hoja de siempre (nombre, nombre corto, enfoque y color). «Listo» guarda, y al salir con cambios pregunta, como hoy.
- **Banco:** sigue siendo una hoja, aunque el dibujo la enseñe como pantalla. Buscador, grupos musculares con figura, «Tu rutina» y «Vistos hace poco», con sus filtros de hoy. Elegir un ejercicio para añadir o cambiar usa las mismas piezas.

## Progreso
Tres partes, como hoy (`progreso.webp`).

- **General:** entrenos, horas y semanas seguidas; si la mejor racha es mayor, se dice debajo. Después, un calendario del mes (25-12-2026) con cada día entrenado del color de su entreno, como la semana de Entreno, flechas para ir hasta el mes del primer entreno y debajo de qué entreno es cada color; la gráfica por semanas con el cambio entre Entrenos y Tiempo, el objetivo, la media y «2 de 4 esta semana, 2 h 13 min»; las series por músculo con todo lo que enseñan hoy (por debajo, dentro y por encima, lo que prevé la rutina y lo que no has entrenado), aunque el dibujo las simplifique, y los récords recientes.
- **Por entreno:** días en pastillas, kilos movidos con su gráfica, duración media y una línea por ejercicio que se despliega con lo mismo que hoy.
- **Historial:** por semanas, con cada entreno desplegable, editar, borrar y «Añadir un entreno pasado».

## Minimi
La casa ocupa toda la pantalla, de lado a lado y hasta detrás de las pestañas, con el Minimi y la mascota en medio (31-12-2026; antes era un recuadro apaisado de 375 × 290 con el nivel debajo). Cada casa tiene su techo y su decoración arriba, y más suelo abajo (`home-tall.ts`); amigos, tienda y editor siguen con el dibujo apaisado. Sobre el techo, en dos filas: las monedas a la izquierda, que llevan a la Tienda, y Ajustes a la derecha; debajo, la tarjeta con el nivel en una placa roja, el nombre con su rango, una barra con lo que falta para el siguiente y el botón de la frase. Sin personaje, «Crea tu Minimi» entre las monedas y Ajustes; sin nombre, «Ponle nombre». Si la pantalla es baja para su ancho, la casa crece menos y enseña más por los lados, para que la tarjeta no tape los logros (`home-zoom.ts`).

- Tocar al Minimi abre su editor (cara, pelo, cuerpo y casa), y a la mascota, la acaricia. No hay más botones para editar: los cuatro que hubo (Rasgos, Ropa, Casa y Mascota) abrían el mismo editor (25-12-2026).
- **Juegos de hoy** (26-12-2026): los seis del día, para jugar sin entrenar. Se abren desde la consola de la casa, sin bloque propio en la pantalla. Son los mismos que en el entreno y lo superado en un sitio cuenta en el otro. Completarlos da una moneda en el momento, una vez al día, entrenes o no (antes se cobraba al terminar el entreno). Nivel y racha siguen siendo solo de entrenos.
- **Consola** (26-12-2026): una tele con consola en el suelo de la casa, abajo a la izquierda, abre los juegos de hoy. Encendida mientras quedan juegos y apagada al superar los seis. Donde la ropa cuelga a la izquierda, la pantalla es parte de la derecha de la casa, para no tapar nada: en el Cuarto gamer, la recreativa que ya había; en el Castillo, una tele sentada en el trono con la corona puesta; en el Submarino, el radar, que vuelve a serlo al superar los seis. Solo en la casa propia; el Minimi se para antes de llegar a ella.
- **Ropa** (26-12-2026): cada casa tiene su ropa colgada, dibujada en el fondo con sus colores, sin tapar muebles; en el Vestuario y el Castillo es la que ya había. Tocarla abre ropa, accesorios y conjuntos. En todas se mueve algo de vez en cuando como pista (en el Castillo la armadura mueve la cabeza y en la Nave el traje flota), y el Minimi se para antes de taparla. Quien aún no tiene Minimi ve todas las pestañas juntas.
- **Cartelitos** (26-12-2026; «Logros», 31-12-2026): «Ropa», «Juegos» y «Logros», bocadillos pequeños con el pico hacia lo suyo, con un bote de vez en cuando. Cada uno se va para siempre al abrir lo suyo desde la casa; se guarda con la cuenta (`found`). «Ropa» no sale sin Minimi propio, ni «Juegos» con los seis superados. La frase del Minimi sale a su izquierda, si cabe, cuando la ropa cuelga a la derecha.
- **Conjuntos** (25-12-2026): hasta cuatro, con lo que lleva puesto y en la mano, nunca su cara, pelo ni cuerpo. Desde el 26-12-2026 son una pestaña de la ropa, sin bloque en la pantalla. El hueco discontinuo guarda lo que lleva; un toque se lo pone. La papelera pasa a borrar. Como el resto del editor, todo se deshace y se guarda con «Listo».
- **Logros** (31-12-2026): un objeto pequeño de cada casa, con su copa y sus medallas: vitrina en la Habitación, balda en el Garaje, hornacina en el Patio, encima de las taquillas en el Vestuario, chimenea en la Cabaña, castillo de arena en la Playa, balda de hierro en el Loft, altar en el Dojo, cubo de luz en el Cuarto gamer, cofre en el Castillo y en el Submarino, vitrina baja en el Ático y cápsula en la Nave (`home-medals.ts`). Se va llenando en seis pasos según los conseguidos; sin ninguno, la copa es de piedra. Tocarlo abre todos por grupos. Con alguno nuevo brilla y lleva un punto rojo. No sale en las casas de los amigos.
- **Tienda:** una familia cada vez, con pastillas. Recuerda la última mientras la app está abierta. Lo que no puedes pagar dice cuánto falta. El saldo, arriba, abre «¿Cómo se ganan?». Sin las mascotas de los temas Hello Kitty y Pokémon, quitadas el 31-12-2026.
- **Ajustes:** Tema, Celebración, tu nombre de usuario y si está todo guardado en la nube, cambiar contraseña y cerrar sesión.

## Amigos
La plaza arriba, a lo ancho, con solicitudes y añadir en la esquina; se toca para entrar (`amigos-tienda-hecho.webp`). Debajo, tus amigos con su casa y su Minimi, ordenados como hoy.

- Sin amigos: la plaza contigo dentro, y debajo el texto y el formulario de hoy.
- Sin conexión o cargando: los mensajes y «Reintentar» de hoy, debajo de la plaza.

## Desaparece
- La opción «Marcar el día que toca»: ahora se marca siempre. Si estaba guardada, se ignora.
- «Tu Minimi» en Ajustes, porque tiene pestaña.
- El Minimi que cambia de sitio en la portada.
- La tarjeta de Amigos en Perfil y la tarjeta «Esta semana» de Progreso.
- La varita de la cabecera de Rutinas.

## Accesibilidad
Contraste de 4,5:1 en texto y 3:1 en iconos y gráficas, en claro, oscuro y los diez temas. Todo se usa con teclado y lector de pantalla, con el foco en su sitio al ir y volver. El color nunca es la única señal. Excepción: ordenar días y ejercicios sigue siendo solo arrastrando, como hoy. Desde 320 px de ancho, sin desplazamiento lateral.

## Cómo se construye
En una rama aparte, `interfaz-a`, para poder publicar arreglos de la app actual mientras tanto. Se publica todo junto, cuando la persona lo pida.

1. **Base y menú:** formas, letra, botones, cabecera, las cuatro pestañas y cada pantalla en su sitio nuevo.
2. **Entreno:** portada con sus cinco casos y la pantalla de entrenar.
3. **Rutinas:** lista, nueva rutina, editor y banco.
4. **Progreso:** las tres partes.
5. **Minimi y Amigos:** Minimi, Tienda, Logros, Ajustes, Amigos.
6. **Repaso:** hojas, editor del Minimi, juegos y fichas con las formas nuevas; los doce temas; quitar los estilos que ya no se usan.

Cada fase termina con las pruebas en verde y vista en el navegador en 320, 375 y 430 px, clara y oscura.

## A criterio del constructor
- Cómo repartir `main.ts` (1.886 líneas) y `gym.css` (más de 2.100). Lo razonable es sacar la portada y la pantalla de entrenar a sus propios archivos y dar a cada pantalla su hoja de estilos.
- Los iconos que faltan: Progreso, Amigos, ropa, casa y mascota.
- Los detalles que no cambian lo descrito: tiempos exactos, sombras y márgenes.
