// When a backup is due, and how old the last one is. Pure, so it can be unit-tested.
import type { Session } from './data';

const DAY_MS = 86_400_000;
// A copy is due once a workout has waited this long outside any copy, or this many have piled up.
export const BACKUP_DAYS = 14;
export const BACKUP_SESSIONS = 10;
// After a reminder, the next one waits this long, so it never nags after every workout.
export const NUDGE_GAP_DAYS = 3;

const time = (iso: string | undefined): number | undefined => {
  const value = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(value) ? value : undefined;
};

// Workouts saved after the last copy: the ones only this phone holds.
export function unsavedSessions(sessions: readonly Session[], lastBackupAt: string | undefined): Session[] {
  const since = time(lastBackupAt) ?? -Infinity;
  return sessions.filter((session) => (time(session.date) ?? Infinity) > since);
}

export function backupDue(sessions: readonly Session[], lastBackupAt: string | undefined, now: number): boolean {
  const unsaved = unsavedSessions(sessions, lastBackupAt);
  if (unsaved.length === 0) return false;
  if (unsaved.length >= BACKUP_SESSIONS) return true;
  const oldest = Math.min(...unsaved.map((session) => time(session.date) ?? now));
  return now - oldest >= BACKUP_DAYS * DAY_MS;
}

export function shouldNudge(sessions: readonly Session[], lastBackupAt: string | undefined, lastNudgeAt: string | undefined, now: number): boolean {
  const nudged = time(lastNudgeAt);
  return backupDue(sessions, lastBackupAt, now) && (nudged === undefined || now - nudged >= NUDGE_GAP_DAYS * DAY_MS);
}

// «Última copia: hoy», «… hace 12 días», or that there is none yet.
export function backupLabel(lastBackupAt: string | undefined, now: number): string {
  const at = time(lastBackupAt);
  if (at === undefined) return 'Aún no has hecho ninguna copia.';
  const start = (value: number): number => new Date(value).setHours(0, 0, 0, 0);
  const days = Math.round((start(now) - start(at)) / DAY_MS);
  if (days <= 0) return 'Última copia: hoy.';
  if (days === 1) return 'Última copia: ayer.';
  return `Última copia: hace ${days} días.`;
}
