# Gimnasio: vitrina de logros — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use `- [ ]`.

**Goal:** Rediseñar «Perfil» con cifras de por vida y una vitrina de 26 medallas dibujadas en SVG.

**Architecture:** Cálculo puro en `gym/achievements.ts` (testeado), arte puro en `gym/medal-art.ts` (testeado por estructura), vista en `gym/profile.ts`; `main.ts` solo engancha la hoja de detalle, el «visto» y el aviso al guardar.

**Tech Stack:** TypeScript, vitest (entorno node), CSS en `gym/gym.css`.

**Spec:** `docs/superpowers/specs/2026-12-18-gym-profile-trophies-design.md`

## Global Constraints
- 26 medallas exactamente, en los 6 grupos y umbrales del spec.
- Solo se persiste el «visto» (`createStore('gym-medals-seen')`), nunca el estado de las medallas.
- Sesiones `demo` no cuentan (ya las quita `migrate`).

## Review Focus
- Sin entrenos: todo bloqueado, cifras a 0, sin errores (test en Task 1).
- Series sin peso o con coma decimal («62,5»): toneladas correctas e ignoran las vacías (test en Task 1).
- Racha: semanas seguidas en cualquier momento del historial, no solo la actual (test en Task 1).
- Ids de degradados SVG únicos por medalla: dos medallas en pantalla no se pisan (test en Task 2).
- Aviso solo para las medallas que desbloquea *ese* entreno (verificación Task 3).

---

### Task 1: `achievements.ts`
**Produces:**
- `type MedalGroup = 'entrenos' | 'constancia' | 'fuerza' | 'tiempo' | 'curiosas' | 'minimi'`
- `interface Medal { id: string; group: MedalGroup; tier: 1 | 2 | 3; glyph: IconName; title: string; detail: string; unlocked: boolean; at?: string; have: number; need: number; unit?: string }`
- `lifetimeStats(data): { workouts: number; hours: number; bestStreak: number; tonnes: number }`
- `medalsFor(data): Medal[]` (orden del spec) · `MEDAL_GROUPS: readonly { id: MedalGroup; label: string }[]`
- Tests: vacío → 26 medallas, 0 desbloqueadas; 10 sesiones → `entrenos-10` desbloqueada con `at` = fecha de la 10.ª; tonelaje con «62,5»×8 y series vacías/no hechas; mejor racha de 3 semanas en el pasado con un hueco después = 3; sesión a las 7:30 → Madrugador; `character` y `characterName` → sus medallas; `shop.owned` no vacío → primera compra.

### Task 2: `medal-art.ts`
**Produces:** `medalSvg(medal: Medal, opts?: { size?: 'sm' | 'lg'; fresh?: boolean }): string`
- Tests: ids de `<linearGradient>` distintos en dos llamadas; bloqueada contiene `md-lock` y un arco con `stroke-dasharray` proporcional a `have/need`; desbloqueada de oro contiene 3 estrellas (`md-star`).
- Requiere exportar `iconPaths(name: IconName): string` de `shared/icons.ts`.

### Task 3: perfil, hoja y aviso
- `profile.ts`: `renderProfile(data, seen: Set<string>)` → tarjeta (sin semana), cifras, grupos con botones `data-medal="<id>"` (punto `.md-new` si desbloqueada y no vista). Test: contiene «de 26», 26 `data-medal`, `.md-new` solo en las no vistas.
- `main.ts`: clic en `[data-medal]` → `openSheet` con medalla grande, título, detalle y fecha/progreso; al pintar Perfil se marcan como vistas las desbloqueadas. En `saveWorkout`: medallas antes/después → `showToast('¡Nuevo logro!' | '¡N logros nuevos!', títulos, { icon: medalSvg(primera, {size:'sm'}) })`.
- CSS: tarjeta grande, cifras, rejilla 4 columnas, brillo y entrada con muelle, `prefers-reduced-motion`.
- Verificación: `npx vitest run`, `npx tsc --noEmit`, navegador móvil claro/oscuro.
