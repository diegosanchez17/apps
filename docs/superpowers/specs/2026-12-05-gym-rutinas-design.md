# Gimnasio: menú «Rutinas» para crear y editar rutinas

Fecha: 2026-12-05 · App: `gym/`

## Intención

Hoy la rutina está fija en `gym/routine.ts` (Rutina 03, 4 días) y cambiarla exige tocar código. El usuario cambia de rutina cada ~4 meses, quiere conservar las anteriores y, además, ir retocando la activa desde el móvil.

## Objetivos

- Nueva entrada **Rutinas** en el menú lateral (junto a Entreno, Historial, Estadísticas).
- Varias rutinas guardadas, una **activa**; crear (vacía o duplicando otra), activar, editar y borrar/archivar.
- Editor de rutina: días (añadir, quitar, reordenar, renombrar, enfoque, color) y ejercicios por día (añadir, quitar, reordenar, series, repeticiones, descanso, nota).
- El progreso de un ejercicio (gráficas, récords, «Última», «Sube el peso») continúa entre rutinas.

## No objetivos

- Sincronizar entre dispositivos o con un servidor.
- Plantillas de rutinas predefinidas o importar desde PDF.
- Editar entrenos ya guardados del historial.
- Superseries, tiempos por serie o ejercicios por tiempo.

## Anti-objetivos (fallaría aunque funcione)

- Perder o desligar historial existente al migrar o al editar/borrar.
- Que la pantalla de Entreno se vuelva más lenta o cambie de comportamiento para quien solo entrena.
- Un editor pesado que no se use cómodamente con una mano en el gimnasio.

## Restricciones

- Vanilla TS + Vite, sin framework; mismo patrón que `gym/main.ts` (render por strings, delegación de eventos).
- Datos en `localStorage` vía `shared/storage.ts` (namespace `gym`); export/import ya existente debe incluir rutinas y ejercicios.
- Reutilizar `shared/` (icons, motion, toast, color, html) y `sortablejs` (ya usado en `viajes/`) para reordenar.
- Prácticas de diseño del usuario: Emil Kowalski (animaciones), Impeccable y Taste en toda la UI.
- Textos de la interfaz en español.

## Enfoques considerados

1. **Rutinas en el móvil + catálogo común de ejercicios** — *elegido*. Cada ejercicio existe una vez (id estable) y las rutinas lo referencian. El progreso continúa entre rutinas y renombrar actualiza el historial. Coste: al añadir hay que elegir uno existente o crear uno nuevo.
2. Rutinas independientes con copia de nombres en cada sesión. Más simple, pero el progreso entre rutinas se une por nombre exacto y se rompe con variaciones.
3. Rutina en archivo JSON importable. No permite editar desde el móvil; descartado.

Diseño del editor de un día: el usuario eligió la **opción A — lista + hoja deslizante** (boceto en `.superpowers/brainstorm/…/rutinas-editor.html`).

## Modelo de datos

```ts
interface ExerciseDef { id: string; name: string }                 // catálogo, nunca se borra
interface RoutineExercise { exerciseId: string; sets: number; reps: string; restSeconds: number; notes?: string }
interface RoutineDay { id: string; name: string; shortName?: string; focus: string; color: string; exercises: RoutineExercise[] }
interface Routine { id: string; name: string; createdAt: string; activatedAt?: string; archived?: boolean; days: RoutineDay[] }

interface GymData {
  version: 2;
  sessions: Session[];                 // Session gana routineId
  drafts: Record<string, Session>;     // clave `${routineId}:${dayId}`
  exercises: Record<string, ExerciseDef>;
  routines: Routine[];
  activeRoutineId: string;
}
```

- `Session.routineId` nuevo. Ids de día son únicos **dentro** de una rutina; las búsquedas usan (routineId, dayId).
- `Session.day?: { name: string; color: string }` nuevo: copia del nombre y color del día al guardar el entreno. Si el día sigue existiendo en su rutina, el historial usa el actual; si se quitó, usa esta copia (nunca «Día eliminado» para sesiones nuevas). La migración la rellena desde la semilla.
- `ExerciseDef.hidden?: boolean`: oculto en el buscador (ver hoja del ejercicio); nunca afecta al historial.
- `routine.ts` deja de exportar `ROUTINE` como fuente de verdad; pasa a ser la **semilla** de migración (Rutina 03 con id `rutina-03`, mismos ids de día y de ejercicio).

## Migración (al cargar y al importar una copia)

- Datos sin `version` → crear catálogo desde la semilla, rutina `rutina-03` activa, `routineId = 'rutina-03'` en todas las sesiones, drafts re-claveados. Ids existentes (`bench`, `hack-squat`, …) se conservan, así que todo el historial sigue enlazado.
- Ids de ejercicio en sesiones que no estén en el catálogo (rutinas anteriores ya borradas del código) → entrada de catálogo con el id como nombre provisional, para no perder datos.
- Migración idempotente y cubierta por tests.

## Comportamiento

**Lista de rutinas.** Activa arriba y destacada (nombre, nº de días, «desde <mes>», puntos de color de los días), con *Editar* y *Duplicar*. Resto debajo, más recientes primero, con *Editar*, *Activar* y menú ⋯ (Duplicar, Borrar). «+ Nueva rutina» crea una vacía con un día. Duplicar copia días y ejercicios (mismos `exerciseId`) con nombre «<nombre> (copia)» y abre el editor.

**Activar.** Cambia `activeRoutineId`, fija `activatedAt` y la app sugiere el primer día. Los drafts de otras rutinas se conservan pero no se muestran.

**Borrar.** No se puede borrar la activa. Si la rutina tiene sesiones → se **archiva** (sale en la lista bajo «Archivadas», puede reactivarse). Sin sesiones → se borra tras confirmar.

**Editor (opción A).** Cabecera «‹ <nombre rutina>» (vuelve a la lista) y estado «Guardado». Pestañas de días como en Entreno + pestaña «+». Tocar la pestaña ya activa abre la hoja del día: nombre, nombre corto (opcional, para la pestaña), enfoque, color (paleta fija de ~8 colores probada con `shared/color.ts`), quitar día. Días reordenables arrastrando las pestañas. Nombre de la rutina editable en la cabecera.

Lista de ejercicios del día: filas compactas (asa ⋮⋮, nombre, «4 × 6-8 · 2:30», ›), reordenables con Sortable. Tocar abre la **hoja inferior**:
- Ejercicio: selector con búsqueda en el catálogo + «Crear "<texto>"». Elegir otro **sustituye** el ejercicio (historias separadas). **Renombrar** es una acción aparte (lápiz junto al nombre) que cambia el nombre en el catálogo, con aviso «se cambia en todas las rutinas e historial». En el buscador, cada ejercicio que no esté en ninguna rutina puede renombrarse u **ocultarse** (así se arreglan los nombres provisionales de la migración y las erratas). No se permite el mismo ejercicio dos veces en un día.
- Series: stepper 1–10. Repeticiones: texto libre (`6-8`, `12`). Descanso: chips 1:00, 1:30, 2:00, 2:30, 3:00; si el valor actual no está (p. ej. 75 s migrados) se muestra como chip extra seleccionado. Nota: texto.
- «Quitar del día» (con deshacer por toast) y «Listo».
«+ Añadir ejercicio» abre la misma hoja vacía.

Guardado automático en cada cambio. Quitar días/ejercicios pide confirmación o permite deshacer; nunca borra del catálogo ni sesiones.

**Entreno, Historial y Estadísticas.**
- Entreno y pestañas usan la rutina activa. `nextDayId` = día siguiente al de la última sesión **de la rutina activa**; si no hay, el primero.
- Draft en curso al editar: ejercicios nuevos añaden filas; si cambian las series se rellenan/recortan filas vacías sin perder las ya apuntadas; los quitados se ignoran al terminar (ya se filtra).
- Etiqueta de descanso: tiempo real formateado (`2:30`) en vez de los dos tramos fijos.
- Historial: nombre y color del día de la rutina de la sesión (o la copia guardada en la sesión si el día ya no existe). Los ejercicios salen de `session.entries` (no de los ejercicios actuales del día), con nombre del catálogo, ordenados por el día actual cuando sigan en él y el resto al final. Quitar un ejercicio o un día nunca lo hace desaparecer de entrenos pasados.
- Estadísticas: objetivo semanal = nº de días de la rutina activa. Récords y gráficas por `exerciseId` sobre todas las sesiones, sean de la rutina que sean, también recorriendo `session.entries`. El «Volumen total» de un día se calcula por (routineId, dayId): una rutina duplicada empieza su volumen de cero, aunque sus ejercicios mantienen su progreso.
- Importar copia sigue **reemplazando** todo, como hoy (la copia exportada ya incluye rutinas y catálogo); una copia antigua sin `version` se migra. «Última» y «Sube el peso» en Entreno buscan la última sesión con ese ejercicio, en cualquier rutina.

## Organización del código (propuesta)

- `gym/data.ts` — tipos, carga/migración, operaciones puras (duplicar, activar, archivar, mover, ajustar drafts). Con tests en `gym/data.test.ts` (Vitest).
- `gym/routines.ts` — vistas de lista, editor y hojas.
- `gym/routine.ts` — solo la semilla.
- `gym/main.ts` y `gym/progress.ts` — leen de la rutina activa / catálogo en lugar de `ROUTINE`.
- Estilos nuevos en `gym/gym.css`.

## Lo que queda al implementador

- Detalle visual y animaciones de la hoja inferior y de los reordenamientos (siguiendo las prácticas de diseño).
- Accesibilidad de la hoja (foco, Escape, `inert` como el drawer).
- Textos de confirmación y vacíos.
