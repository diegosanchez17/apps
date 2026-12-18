# Gimnasio: barra de navegación inferior y sección Perfil

## Por qué
Cambiar de sección obliga a abrir el menú lateral (dos toques). Una barra inferior lo deja en un toque, al alcance del pulgar, como en la mayoría de apps.

## Qué
- El menú lateral (drawer) desaparece, junto con el botón ☰ de la barra superior y su manejo en «atrás».
- Barra inferior fija con 5 pestañas, en este orden: Entreno · Rutinas · Progreso · Tienda · Perfil. Icono + etiqueta; la activa en el color del tema.
- Icono de Perfil: la cara del Minimi del usuario en miniatura (o el muñeco por defecto).
- Nueva vista **Perfil**: lo que había en la cabecera del menú (Minimi, nombre, nivel y rango, barra y «N entrenos para el X», puntos de la semana, «Ponle nombre» / «Crea tu Minimi»).
- Ajustes sale de la barra superior y se abre desde un botón ⚙ en la cabecera de Perfil.
- La barra está siempre visible; solo se oculta con el teclado abierto. Respeta la zona segura inferior del iPhone; el contenido y las hojas inferiores dejan sitio para ella.

## Enfoques
1. **Siempre visible, oculta con teclado** (elegido): simple y predecible.
2. Oculta además durante descanso / ejercicio abierto: más espacio al entrenar, pero esconde la navegación por sorpresa. Descartado.

## No objetivos
- No se cambia el contenido de Entreno, Rutinas, Progreso ni Tienda.
- No se añade información nueva al perfil más allá de la que ya tenía el menú (se puede ampliar después).

## A criterio del constructor
- Iconos de las otras cuatro pestañas (de `shared/icons.ts`).
- Animación de cambio de pestaña, corta y sobria.
- Detección del teclado (visualViewport / focus en campos).
