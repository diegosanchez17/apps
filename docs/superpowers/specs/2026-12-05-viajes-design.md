# Mis Viajes — diseño (versión local)

## Intención
App personal en español para registrar países visitados y deseados, organizar viajes por destinos, crear guías de lugares, diseñar itinerarios día a día y conservar los viajes pasados como diario. Pensada primero para móvil, con estética de revista de viajes. Debe ser funcional de verdad (crear, editar, borrar, reordenar, guardado automático), no una maqueta.

## Objetivos / no objetivos / anti-objetivos
- **Objetivos:** todo el alcance funcional del brief (Mi Mundo, Mis Viajes, detalle de viaje, destino con Itinerario/Guía/Mapa, Diario, Wishlist, búsqueda global), datos de ejemplo de Tailandia editables.
- **No objetivos (esta versión):** sincronización entre dispositivos, cuentas de usuario, backend. Se sustituye por exportar/importar un fichero con datos y fotos.
- **Anti-objetivos:** parecer un panel de administración; perder datos en silencio; duplicar datos entre Lugar y Actividad; un modelo atado a Tailandia.

## Restricciones
- Vive en el monorepo `apps/` como `viajes/`, Vite multipágina, TypeScript estricto sin framework, desplegado en GitHub Pages (base relativa) por el workflow existente.
- Reutiliza `shared/` (base.css, iconos, motion, toast, escapeHtml, pwa).
- Sin servicios externos con clave. Mapas con Leaflet + teselas OSM/CARTO (requieren red).
- Sin secretos en el repo (no hay ninguno en esta versión).

## Enfoques considerados
1. **IndexedDB con una tabla por entidad + capa `repo` (elegido).** Admite fotos como Blob y cientos de MB; el modelo es el mismo que tendría Supabase, así que migrar = cambiar el adaptador.
2. localStorage con un JSON único (como el gym): ~5 MB, no admite fotos; descartado.
3. Supabase desde el principio: el usuario prefiere empezar sin base de datos.

## Almacenamiento
- Base IndexedDB `viajes`, un object store por entidad, índices por clave padre. Se pide `navigator.storage.persist()` al arrancar.
- Estado en memoria cargado entero al inicio (volumen personal pequeño); cada mutación pasa por `repo`, actualiza memoria, persiste la fila en IndexedDB y notifica a la vista. Sin botón de guardar. Campos de texto con debounce ~400 ms.
- Fotos: redimensionadas en el cliente a 1600 px lado mayor, WebP (JPEG si no hay soporte), calidad 0.82, guardadas como Blob en el store `photos`; se muestran con `URL.createObjectURL` cacheado.
- Exportar: un fichero `.json` con todas las tablas y fotos en base64. Importar: reemplaza todo tras confirmación.
- Aviso en Ajustes: instalar en pantalla de inicio en iPhone (Safari borra datos web tras 7 días sin uso).

## Modelo de datos
Todas las entidades: `id` (uuid), `createdAt`, `updatedAt` (ISO).
- **Country:** `code` (ISO-2, clave natural), `name`, `flag`, `coverPhotoId?`, `status` (`visited` | `wished` | `none`). Lista de países del mundo incluida en la app (código, nombre en español, bandera); la tabla solo guarda los que el usuario usa.
- **Trip:** `title`, `countryCodes[]`, `startDate?`, `endDate?`, `status` (`done` | `planning` | `pending`), `budget?`, `currency` (por defecto EUR), `memories`, `rating` (0–5), `coverPhotoId?`. Año derivado.
- **Destination:** `tripId`, `countryCode`, `name`, `kind` (`city` | `island` | `region`), `startDate?`, `endDate?`, `position`, `lat?`, `lng?`, `coverPhotoId?`, `status` (`planned` | `visited`). Días = diferencia de fechas + 1 (derivado).
- **Place:** `destinationId`, `name`, `category` (playas, restaurantes, cafeterías, actividades, excursiones, miradores, naturaleza, alojamiento, otros), `description`, `address`, `lat?`, `lng?`, `price`, `mapsUrl`, `webUrl`, `instagramUrl`, `rating` 0–5, `notes`, `favorite` bool, `status` (`pending` | `visited` | `none`), `photoId?`.
- **Day:** `destinationId`, `date?`, `title`, `notes`, `position`.
- **Activity:** `dayId`, `position`, `time?` ("HH:MM"), `placeId?`, y propios `name`, `category` (playa, restaurante, excursión, actividad, transporte, alojamiento, otro), `description`, `location`, `notes`, `price`, `url`, `photoId?`. Si `placeId` existe, nombre, foto, descripción, ubicación, enlace y precio se leen del Lugar (no se copian); la actividad solo guarda hora, notas propias y posición.
- **Expense:** `tripId`, `concept`, `amount`, `category`, `date?`.
- **WishItem:** `kind` (país, ciudad, isla, lugar, experiencia, actividad), `name`, `countryCode?`, `links[]`, `notes`, `photoIds[]`. Un WishItem de tipo país marca ese país como deseado en el mapa.
- **Photo:** `blob`, `width`, `height`, `caption`, `entityType`, `entityId`, `position`. Galerías = fotos de la entidad; portadas = `coverPhotoId`.

Borrado en cascada (viaje → destinos → días → actividades; destino → lugares; lugar borrado → sus actividades vinculadas se convierten en independientes copiando los datos en ese momento) siempre con confirmación que indica cuántos elementos se borran.

## Reglas de negocio
- **Generar días:** al fijar/cambiar fechas de un destino, se asegura un Día por fecha del rango (12–15 mayo → 4 días). Días con fecha fuera del rango: si están vacíos se borran; si tienen contenido se pide confirmación (borrar o conservarlos como días sin fecha). Días añadidos manualmente sin fecha se mantienen.
- **Duplicar día:** copia título, notas y actividades (mismos vínculos a lugares) al final.
- **Orden:** `position` numérico; al arrastrar se renumeran solo los hermanos afectados. SortableJS con `group` compartido entre días para mover actividades entre días (táctil incluido, con `delay` en táctil para no interferir con el scroll).
- **Estado de países:** `visited` si tiene algún viaje `done` o se marca manualmente; `wished` si está en la wishlist o marcado.
- **Ubicación:** pegar un enlace de Google Maps (se extraen coordenadas de `@lat,lng` o `q=lat,lng`) o tocar en un mapa selector.

## Pantallas (navegación por hash)
- `#/` **Mi Mundo:** mapa mundial (Leaflet + GeoJSON de países de baja resolución empaquetado) con visitados/deseados en colores distintos; contadores (países visitados, ciudades/islas visitadas, viajes); próximos viajes; últimos destinos; acceso a wishlist.
- `#/viajes` **Mis Viajes:** cuadrícula de tarjetas grandes (portada, bandera+país, año, fechas, nº destinos, estado), filtro por estado y búsqueda; botón crear viaje.
- `#/viaje/:id` **Detalle de viaje:** cabecera con foto, tarjetas de destinos ordenadas (foto, nombre, fechas, días, orden), línea temporal del recorrido, añadir/reordenar destinos, editar viaje. Si el viaje es `done`, sección Diario: galería, gastos vs presupuesto, alojamientos (lugares de categoría alojamiento), recuerdos, valoración.
- `#/pais/:code` **País:** cabecera, viajes y destinos de ese país.
- `#/destino/:id` **Destino:** cabecera + pestañas Itinerario / Guía / Mapa.
  - Itinerario: días desplegables (título, notas, actividades), vista lista y vista cronológica con línea vertical de horas; añadir, editar, mover a otro día, duplicar día, borrar, arrastrar.
  - Guía: chips de categoría y marca, búsqueda, fichas; «Añadir al itinerario» abre selector de día y crea la actividad vinculada.
  - Mapa: marcadores por categoría, tocar → ficha; filtro por día.
- `#/diario` **Diario:** viajes realizados en orden cronológico inverso.
- `#/wishlist` **Wishlist.**
- `#/buscar` **Búsqueda global** de viajes, destinos y lugares.
- `#/ajustes`: exportar, importar, borrar todo, recargar datos de ejemplo.
- Barra inferior: Mundo, Viajes, Diario, Wishlist, Buscar.
- Formularios en hoja inferior (bottom sheet) a pantalla casi completa en móvil.

## Diseño visual
Estética revista: fondo blanco roto/arena (#faf7f2, #f1ebe1, #e6dccb), texto tinta (#2a2722), acento verde salvia (#5f7f6a) y azul suave (#6b8fa8). Títulos en Fraunces (serif variable), texto en Archivo. Fotos grandes con degradado para el texto superpuesto; radio 16–20 px; iconos de trazo de `shared/icons.ts` ampliado. Animaciones suaves (entrada de pantalla con fade+desplazamiento, tarjetas con scale al pulsar, hojas que suben), respetando reduced motion. Solo modo claro.

## Datos de ejemplo
Viaje «Islas de Tailandia» (🇹🇭, planificación) con Bangkok (2 días), Koh Tao (4 días, 12–15 mayo) y Koh Samui (3 días), varias actividades por día, 10–15 lugares en guía con coordenadas reales aproximadas, algunas actividades vinculadas a lugares. Un viaje realizado de ejemplo para el diario (Portugal) y algunos elementos de wishlist. Portadas como degradados generados (sin fotos descargadas). Se cargan solo si la base está vacía la primera vez.

## Lo que queda al constructor
Detalles de layout, microcopy, organización de módulos, estrategia de pruebas (lógica pura con Vitest: fechas/días, orden, parseo de enlaces, cascadas).
