# Duración de cada sesión — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Guardar cuánto dura cada entreno (del primer ✓ al último ✓) y enseñarlo en el toast de «Entreno guardado» y en el historial.

**Architecture:** La lógica es pura y va en `gym/data.ts`: sellar la hora, calcular la duración con su tope y darle formato. `gym/main.ts` sella la hora en `toggleSet`, calcula al terminar y pinta el resultado. No hay reloj visible durante el entreno.

**Tech Stack:** TypeScript, Vite, Vitest (`npm test`), `npm run build` (tsc + vite).

**Spec:** `docs/superpowers/specs/2026-12-10-duracion-sesion-design.md`

## Global Constraints

- Sin reloj ni cuenta durante el entreno: la duración solo aparece al terminar y en el historial.
- Inicio = primer ✓ de la sesión; fin = último ✓. Desmarcar no cambia ninguna de las dos horas.
- Si la duración pasa de 4 h (14 400 s), falta algún dato o sale negativa, no se guarda `durationSeconds`.
- Formatos: menos de 60 s → «<1 min»; menos de 1 h → «52 min» (minutos truncados); desde 1 h → «1 h 05 min».
- Historial: «mié 10 dic · 52 min». Toast: «Empuje · 18 series · 52 min · +1 moneda». Sin duración, ambos se quedan como hoy.
- Commits solo si el usuario los pide (norma del entorno).

## Review Focus

1. Un borrador con ✓ de ayer que se termina hoy → sin duración, no «26 h». Lo cubre el test del tope en la Task 1.
2. 59 min 59 s → «59 min», nunca «60 min». Test de `formatDuration` en la Task 1.
3. Hora del móvil cambiada a mitad de entreno (`lastSetAt` anterior a `startedAt`) → sin duración. Test en la Task 1.
4. Copia de seguridad con campos corruptos (`durationSeconds: "52"`, fecha inválida) → se descartan al migrar. Test en la Task 1.
5. El auto-✓ al rellenar reps sella la hora igual que el botón, porque los dos pasan por `toggleSet`. Comprobación manual en la Task 2.

---

### Task 1: Lógica de duración en `data.ts`

**Files:**
- Modify: `gym/data.ts`: `Session` (l. 14-28), `fixSession` (l. 106-120), funciones nuevas al final
- Test: `gym/data.test.ts`

**Interfaces:**
- Produces:
  - `Session.startedAt?: string`, `Session.lastSetAt?: string` (ISO), `Session.durationSeconds?: number`
  - `export const MAX_DURATION_SECONDS = 14_400`
  - `export function markSetDone(session: Session, now: Date): void`: `startedAt ??= now.toISOString()` y `lastSetAt = now.toISOString()`
  - `export function sessionDuration(session: Pick<Session, 'startedAt' | 'lastSetAt'>): number | undefined`: segundos enteros (`Math.round`), o `undefined` si falta una hora, no se puede leer, sale negativa o pasa de `MAX_DURATION_SECONDS`
  - `export function formatDuration(seconds: number): string`

- [ ] **Step 1: Write the failing tests** (`describe('session duration')`)

```ts
const s = (startedAt?: string, lastSetAt?: string) => ({ startedAt, lastSetAt });
it('measures first to last ticked set', () => {
  expect(sessionDuration(s('2026-12-10T10:00:00.000Z', '2026-12-10T10:52:30.000Z'))).toBe(3150);
});
it('drops missing, negative and over-4h durations', () => {
  expect(sessionDuration(s(undefined, '2026-12-10T10:00:00.000Z'))).toBeUndefined();
  expect(sessionDuration(s('2026-12-10T10:00:00.000Z', '2026-12-10T09:59:00.000Z'))).toBeUndefined();
  expect(sessionDuration(s('2026-12-09T19:00:00.000Z', '2026-12-10T10:00:00.000Z'))).toBeUndefined();
  expect(sessionDuration(s('2026-12-10T10:00:00.000Z', '2026-12-10T14:00:00.000Z'))).toBe(14_400);
});
it('markSetDone keeps the first start and moves the end', () => {
  const draft = { id: 'd', date: '', routineId: 'r', dayId: 'd', entries: {} } as Session;
  markSetDone(draft, new Date('2026-12-10T10:00:00.000Z'));
  markSetDone(draft, new Date('2026-12-10T10:40:00.000Z'));
  expect(draft.startedAt).toBe('2026-12-10T10:00:00.000Z');
  expect(draft.lastSetAt).toBe('2026-12-10T10:40:00.000Z');
});
it('formats durations', () => {
  expect(formatDuration(59)).toBe('<1 min');
  expect(formatDuration(3150)).toBe('52 min');
  expect(formatDuration(3599)).toBe('59 min');
  expect(formatDuration(3600)).toBe('1 h 00 min');
  expect(formatDuration(3900)).toBe('1 h 05 min');
});
it('migration keeps valid timing fields and drops corrupt ones', () => {
  const base = { id: 'a', date: '2026-12-10T11:00:00.000Z', routineId: 'rutina-03', dayId: 'push', entries: {} };
  const data = migrate({ version: 2, routines: [], drafts: {}, exercises: {}, activeRoutineId: 'rutina-03', sessions: [
    { ...base, startedAt: '2026-12-10T10:00:00.000Z', lastSetAt: '2026-12-10T10:52:00.000Z', durationSeconds: 3120 },
    { ...base, id: 'b', startedAt: 'nope', durationSeconds: '52' },
  ] });
  expect(data.sessions[0].durationSeconds).toBe(3120);
  expect(data.sessions[0].startedAt).toBe('2026-12-10T10:00:00.000Z');
  expect(data.sessions[1]).not.toHaveProperty('startedAt');
  expect(data.sessions[1]).not.toHaveProperty('durationSeconds');
});
```

- [ ] **Step 2: Run `npx vitest run gym/data.test.ts`.** Expected: FAIL (funciones no exportadas).
- [ ] **Step 3: Implement** los campos, las tres funciones y la constante. En `fixSession`, saca `startedAt`, `lastSetAt` y `durationSeconds` de `rest`. Las fechas se conservan solo si `Number.isFinite(Date.parse(x))`; `durationSeconds`, solo si es un entero entre 0 y `MAX_DURATION_SECONDS`. Mismo patrón `...(cond && { campo })` que `coins`.
- [ ] **Step 4: Run `npx vitest run gym/data.test.ts`.** Expected: PASS.

### Task 2: Conectarlo en `main.ts`

**Files:**
- Modify: `gym/main.ts`: `toggleSet` (l. ~628), `finishWorkout` (l. 694-727), `renderHistory` (l. 418)

**Interfaces:**
- Consumes: `markSetDone`, `sessionDuration`, `formatDuration` de la Task 1.

- [ ] **Step 1: `toggleSet`.** Justo después de `log.done = !log.done`, si `log.done`, llama a `markSetDone(ensureDraft(day), new Date())` antes de `persist()`.
- [ ] **Step 2: `finishWorkout`.** Calcula `const durationSeconds = sessionDuration(draft)` y añádela a la sesión guardada con `...(durationSeconds !== undefined && { durationSeconds })`. En el detalle del toast, mete `· ${formatDuration(durationSeconds)}` entre las series y las monedas, solo si hay duración. `startedAt`/`lastSetAt` se quedan en la sesión guardada; viajan con el spread y no molestan.
- [ ] **Step 3: `renderHistory`.** `session-date` pasa a mostrar `${formatDate(session.date)}${session.durationSeconds !== undefined ? ` · ${formatDuration(session.durationSeconds)}` : ''}`. Sin CSS nuevo: `.session-date` ya tiene `nowrap`.
- [ ] **Step 4: Run `npm test` y `npm run build`.** Expected: todo en verde y sin errores de tipos.
- [ ] **Step 5: Comprobación manual** con `npm run dev`, en el navegador integrado:
  - marca la primera serie con ✓ y otra rellenando las reps (auto-✓); en `localStorage`, el borrador tiene `startedAt` y `lastSetAt`;
  - durante el entreno no hay reloj;
  - completa el día y «Terminar»: el toast y el historial enseñan «<1 min»;
  - una sesión antigua sigue sin « · ».
