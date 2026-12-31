// Gym data model (v2): routines and an exercise catalog, plus the migration from the pre-routines format.
// Pure and DOM-free so it can be unit-tested; gym/routine.ts only holds the seed used to migrate.

import { SEED_EXERCISES, SEED_ROUTINE } from './routine';
import { GAME_IDS, type GameId } from './games/state';
import { fixCharacter, fixName, type Character } from './character';
import { fixHome, type HomeId } from './homes';
import { fixPet, type PetId } from './pets';
import { fixPlays, type Play } from './daily-games';
import { fixFound, type Corner } from './home-tags';
import { fixOutfits, type Outfit } from './outfits';
import { fixStatus } from './status';
import { MAX_COINS, SHOP_IDS } from './shop';
import { isSideNote, isUnilateral, syncRows, type SideOrder } from './sides';
import { goalFor, isTimed } from './timed';
import { fixToday, type TodayChanges } from './today';

export interface SetLog {
  weight: string;
  reps: string;  // The seconds, in exercises done by time (gym/timed.ts).
  done: boolean;
  side?: 'L' | 'R';  // Only in one-sided exercises, always in pairs (see gym/sides.ts).
}

export interface Session {
  id: string;
  date: string;
  routineId: string;
  dayId: string;
  // Copy of the day's name and color at save time, for when the day is later removed from its routine.
  day?: { name: string; color: string };
  entries: Record<string, SetLog[]>;
  demo?: boolean;
  // Rest games finished while this workout was open, and the coins it earned once saved (see coinsFor).
  games?: GameId[];
  coins?: number;
  // The rest games picked for this workout (see pickBlock); passing them all earns the second coin.
  block?: GameId[];
  blockAt?: string;
  // When the first and the latest set were ticked (ISO), and the length saved with the workout.
  startedAt?: string;
  lastSetAt?: string;
  durationSeconds?: number;
  // What the person wrote: about the whole workout, and per exercise.
  note?: string;
  notes?: Record<string, string>;
  // Sets added (or taken away, below 0) for this workout only, per exercise; the routine stays as it is.
  extraSets?: Record<string, number>;
  // Exercises swapped, skipped or added for this workout only (gym/today.ts). Only in drafts.
  today?: TodayChanges;
  // Added or edited by hand from «Historial» (a workout logged later), not ticked live.
  edited?: boolean;
  // Its stretches were done to the end afterwards. They never count in its length.
  stretched?: true;
}

export interface ExerciseDef {
  id: string;
  name: string;
  hidden?: boolean;  // Hidden from the picker only; never affects history.
  bankId?: string;   // Exercise of the bank (gym/bank.ts) it was picked from.
  unilateral?: boolean;  // Chosen by the person; without it the app tells from the name or the note (gym/sides.ts).
  timed?: boolean;  // By time and not by reps: chosen by the person; without it, gym/timed.ts tells.
  sideOrder?: SideOrder;  // How its sides were last done; alternating without it.
  // The exercise it replaced in a routine, when both work the same muscles: until it has a history of its own,
  // its last sets are that one's, as a guide to the weight (see lastSetsOf).
  similarTo?: string;
}

export interface RoutineExercise {
  exerciseId: string;
  sets: number;
  reps: string;
  restSeconds: number;
  notes?: string;
}

export interface RoutineDay {
  id: string;
  name: string;
  shortName?: string;
  focus: string;
  color: string;
  exercises: RoutineExercise[];
}

export interface Routine {
  id: string;
  name: string;
  createdAt: string;
  activatedAt?: string;
  archived?: boolean;
  days: RoutineDay[];
}

export interface GymData {
  version: 2;
  sessions: Session[];
  // One in-progress workout per (routine, day), so switching day tabs never loses what was typed.
  drafts: Record<string, Session>;
  exercises: Record<string, ExerciseDef>;
  routines: Routine[];
  activeRoutineId: string;
  shop: { owned: string[] };
  // The last draws of rest games, newest last (see gym/blocks.ts).
  blocks?: { at: string; games: GameId[] }[];
  // The games passed each day (daily-games.ts).
  plays?: Play[];
  // Only once the person has made theirs; without it the app shows the original one.
  character?: Character;
  // Apart from it: the original one can have a name too.
  characterName?: string;
  // The room chosen for it; read it with homeOf (homes.ts), which checks it is owned.
  home?: HomeId;
  // Its pet; read it with petOf (pets.ts), for the same reason.
  pet?: PetId;
  // The outfits saved for it (outfits.ts).
  outfits?: Outfit[];
  // What has been opened from inside the house: its label is no longer there (home-tags.ts).
  found?: Corner[];
  // What it says (status.ts).
  status?: string;
}

export const draftKey = (routineId: string, dayId: string): string => `${routineId}:${dayId}`;

export const findRoutine = (data: GymData, id: string): Routine | undefined =>
  data.routines.find((routine) => routine.id === id);

export function activeRoutine(data: GymData): Routine {
  return findRoutine(data, data.activeRoutineId) ?? data.routines[0];
}

// A new account starts with one routine that has no days: there is always an active one, but nothing in it was
// chosen for the person. While it stays like that, the screens invite to create the first routine.
const FIRST_ROUTINE_ID = 'primera';
const firstRoutine = (): Routine => ({ id: FIRST_ROUTINE_ID, name: 'Mi rutina', createdAt: new Date().toISOString(), days: [] });
export const isBlankStart = (data: GymData): boolean => data.sessions.length === 0 && data.routines.length === 1
  && data.routines[0].id === FIRST_ROUTINE_ID && data.routines[0].days.length === 0;

export const findDay = (data: GymData, routineId: string, dayId: string): RoutineDay | undefined =>
  findRoutine(data, routineId)?.days.find((day) => day.id === dayId);

// Position of an exercise in a day, or -1. Views keep the exercise id and resolve it on each edit,
// since positions shift when exercises are inserted or removed.
export const findExerciseIndex = (day: RoutineDay, exerciseId: string): number =>
  day.exercises.findIndex((e) => e.exerciseId === exerciseId);

export const exerciseName = (data: GymData, id: string): string => data.exercises[id]?.name ?? id;

// Legacy (pre-routines) and v2 data share the same loose shape on load, so everything is optional here.
interface RawData {
  version?: number;
  sessions?: Partial<Session>[];
  drafts?: Record<string, Partial<Session>>;
  draft?: Partial<Session> | null;
  exercises?: Record<string, ExerciseDef>;
  routines?: Routine[];
  activeRoutineId?: string;
  shop?: unknown;
  blocks?: unknown;
  plays?: unknown;
  character?: unknown;
  characterName?: unknown;
  home?: unknown;
  pet?: unknown;
  outfits?: unknown;
  found?: unknown;
  status?: unknown;
}

const seedDay = (dayId: string | undefined) => SEED_ROUTINE.days.find((day) => day.id === dayId);

function fixSession(raw: Partial<Session>, routineId: string): Session {
  const dayId = raw.dayId ?? '';
  const day = raw.day ?? (routineId === SEED_ROUTINE.id && seedDay(dayId)
    ? { name: seedDay(dayId)!.name, color: seedDay(dayId)!.color }
    : undefined);
  const { coins, games, block, blockAt, startedAt, lastSetAt, durationSeconds, note, notes, extraSets, today, edited, stretched, ...rest } = raw;
  const fixedNote = fixNote(note);
  const fixedToday = fixToday(today);
  const fixedNotes = fixRecord(notes, fixNote);
  const fixedExtra = fixRecord(extraSets, (value) => (Number.isInteger(value) && Math.abs(value as number) <= MAX_SETS_PER_EXERCISE ? value as number : undefined));
  const fixedGames = Array.isArray(games) ? GAME_IDS.filter((id) => games.includes(id)) : [];
  const fixedBlock = Array.isArray(block) ? GAME_IDS.filter((id) => block.includes(id)) : [];
  return {
    ...rest, id: raw.id ?? '', date: raw.date ?? '', routineId, dayId, entries: raw.entries ?? {}, ...(day && { day }),
    ...(fixedGames.length > 0 && { games: fixedGames }),
    ...(fixedBlock.length > 0 && { block: fixedBlock }),
    ...(isTime(blockAt) && { blockAt }),
    ...(Number.isInteger(coins) && coins! >= 1 && coins! <= MAX_COINS && { coins }),
    ...(isTime(startedAt) && { startedAt }),
    ...(isTime(lastSetAt) && { lastSetAt }),
    ...(Number.isInteger(durationSeconds) && durationSeconds! >= 0 && durationSeconds! <= MAX_DURATION_SECONDS && { durationSeconds }),
    ...(fixedNote && { note: fixedNote }),
    ...(fixedNotes && { notes: fixedNotes }),
    ...(fixedExtra && { extraSets: fixedExtra }),
    ...(fixedToday && { today: fixedToday }),
    ...(edited === true && { edited }),
    ...(stretched === true && { stretched }),
  };
}

export const MAX_NOTE_LENGTH = 500;
export const MAX_SETS_PER_EXERCISE = 10;
// Starting point for an exercise added from the picker.
export const NEW_EXERCISE = { sets: 3, reps: '8-12', restSeconds: 90 };
export const newExercise = (def: ExerciseDef | undefined): typeof NEW_EXERCISE => ({ ...NEW_EXERCISE, reps: goalFor(isTimed(def), NEW_EXERCISE.reps) });

const fixNote = (value: unknown): string | undefined =>
  (typeof value === 'string' && value.trim() ? value.trim().slice(0, MAX_NOTE_LENGTH) : undefined);

// Only string keys with a valid value; undefined when nothing is left.
function fixRecord<T>(raw: unknown, fix: (value: unknown) => T | undefined): Record<string, T> | undefined {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return undefined;
  const entries = Object.entries(raw).flatMap(([key, value]) => { const fixed = fix(value); return fixed === undefined ? [] : [[key, fixed] as const]; });
  return entries.length ? Object.fromEntries(entries) : undefined;
}

// The sets an exercise has in this workout: the routine's, plus or minus the ones changed for today (at least 1).
export const setsToday = (draft: Pick<Session, 'extraSets'>, exercise: Pick<RoutineExercise, 'exerciseId' | 'sets'>): number =>
  Math.min(MAX_SETS_PER_EXERCISE, Math.max(1, exercise.sets + (draft.extraSets?.[exercise.exerciseId] ?? 0)));

// Saved workouts stay in date order: records, «last time» and the history all read them oldest first.
export function sortSessions(data: GymData): void {
  data.sessions.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
}

const isTime = (value: unknown): value is string => typeof value === 'string' && Number.isFinite(Date.parse(value));

// ---- Workout length: from the first ticked set to the latest one. ----

// Longer than this, the workout was left open (say, from one day to the next): no length is kept.
export const MAX_DURATION_SECONDS = 14_400;

export function markSetDone(session: Session, now: Date): void {
  session.startedAt ??= now.toISOString();
  session.lastSetAt = now.toISOString();
}

// Un-ticking the last ticked set means the workout has not really started: a stray tick hours
// before the real workout would otherwise stretch its length.
export function markSetUndone(session: Session): void {
  if (Object.values(session.entries).flat().some((set) => set.done)) return;
  delete session.startedAt;
  delete session.lastSetAt;
}

export function sessionDuration(session: Pick<Session, 'startedAt' | 'lastSetAt'>): number | undefined {
  if (!isTime(session.startedAt) || !isTime(session.lastSetAt)) return undefined;
  const seconds = Math.floor((Date.parse(session.lastSetAt) - Date.parse(session.startedAt)) / 1000);
  return seconds >= 0 && seconds <= MAX_DURATION_SECONDS ? seconds : undefined;
}

// "<1 min", "52 min", "1 h 05 min". Minutes are truncated, so 59:59 never shows as an hour.
export function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  if (minutes < 1) return '<1 min';
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')} min`;
}

// Only known items, once each; anything else in a backup is dropped.
function fixShop(raw: unknown): GymData['shop'] {
  const owned = raw && typeof raw === 'object' ? (raw as { owned?: unknown }).owned : undefined;
  if (!Array.isArray(owned)) return { owned: [] };
  return { owned: [...new Set(owned.filter((id): id is string => typeof id === 'string' && SHOP_IDS.has(id)))] };
}

function fixBlocks(raw: unknown): GymData['blocks'] {
  if (!Array.isArray(raw)) return undefined;
  const blocks = raw.flatMap((item: { at?: unknown; games?: unknown } | null) => {
    const games = item?.games;
    return isTime(item?.at) && Array.isArray(games) ? [{ at: item.at, games: GAME_IDS.filter((id) => games.includes(id)) }] : [];
  });
  return blocks.length ? blocks : undefined;
}

export function migrate(input: unknown): GymData {
  const raw = (input && typeof input === 'object' ? input : {}) as RawData;
  const isV2 = raw.version === 2 && Array.isArray(raw.routines) && raw.routines.length > 0;

  // Data from before routines existed was logged with the one in the code; with no data at all, it is a new account.
  const isOld = !isV2 && !!(raw.sessions || raw.drafts || raw.draft);

  const routines = isV2 ? raw.routines! : [isOld ? structuredClone(SEED_ROUTINE) : firstRoutine()];
  const activeRoutineId = isV2 && routines.some((r) => r.id === raw.activeRoutineId)
    ? raw.activeRoutineId!
    : routines[0].id;

  const exercises: Record<string, ExerciseDef> = isV2
    ? { ...raw.exercises }
    : Object.fromEntries((isOld ? SEED_EXERCISES : []).map((exercise) => [exercise.id, { ...exercise }]));

  // Demo sessions were sample data from an old build; they are dropped, as before.
  const sessions = (raw.sessions ?? []).filter((session) => !session.demo)
    .map((session) => fixSession(session, session.routineId ?? SEED_ROUTINE.id));

  const drafts: Record<string, Session> = {};
  for (const [key, draft] of Object.entries(raw.drafts ?? {})) {
    if (isV2) { drafts[key] = fixSession(draft, draft.routineId ?? SEED_ROUTINE.id); continue; }
    const fixed = fixSession(draft, SEED_ROUTINE.id);
    drafts[draftKey(fixed.routineId, fixed.dayId || key)] = fixed;
  }
  if (raw.draft) {
    const fixed = fixSession(raw.draft, SEED_ROUTINE.id);
    drafts[draftKey(fixed.routineId, fixed.dayId)] ??= fixed;
  }

  // Exercise ids that no catalog entry knows (old routines already gone from the code) keep their data
  // under a provisional entry named after the id; the user can rename or hide it later.
  const referenced = [...sessions, ...Object.values(drafts)].flatMap((session) => Object.keys(session.entries));
  for (const id of referenced) exercises[id] ??= { id, name: id };

  // Exercises done by time that were added when everything went by reps.
  const rows = [...routines.flatMap((routine) => routine.days.flatMap((day) => day.exercises)), ...Object.values(drafts).flatMap((draft) => draft.today?.extra?.map((item) => item.exercise) ?? [])];
  for (const row of rows) if (isTimed(exercises[row.exerciseId])) row.reps = goalFor(true, row.reps);

  const character = fixCharacter(raw.character);
  const characterName = fixName(raw.characterName);
  const home = fixHome(raw.home);
  const pet = fixPet(raw.pet);
  const outfits = fixOutfits(raw.outfits);
  const found = fixFound(raw.found);
  const status = fixStatus(raw.status);
  const blocks = fixBlocks(raw.blocks);
  const plays = fixPlays(raw.plays);
  return { version: 2, sessions, drafts, exercises, routines, activeRoutineId, shop: fixShop(raw.shop), ...(blocks && { blocks }), ...(plays.length > 0 && { plays }), ...(character && { character }),
    ...(characterName && { characterName }), ...(home && { home }), ...(pet && { pet }), ...(outfits.length > 0 && { outfits }), ...(found.length > 0 && { found }), ...(status && { status }) };
}

// ---- Routine editing operations. All mutate `data` in place and throw Error on invalid ids/indices. ----

export const DAY_COLORS: string[] = ['#10b981', '#84cc16', '#ef4444', '#eab308', '#3b82f6', '#8b5cf6', '#ec4899', '#f97316'];

// Neutral colour for views that need a day colour while a routine has no days.
export const FALLBACK_COLOR = '#84cc16';

function needRoutine(data: GymData, id: string): Routine {
  const routine = findRoutine(data, id);
  if (!routine) throw new Error(`Unknown routine: ${id}`);
  return routine;
}

function needDay(data: GymData, routineId: string, dayId: string): RoutineDay {
  const day = needRoutine(data, routineId).days.find((d) => d.id === dayId);
  if (!day) throw new Error(`Unknown day: ${dayId}`);
  return day;
}

function checkIndex(list: unknown[], index: number, max = list.length - 1): void {
  if (!Number.isInteger(index) || index < 0 || index > max) throw new Error(`Index out of range: ${index}`);
}

function move<T>(list: T[], from: number, to: number): void {
  checkIndex(list, from);
  checkIndex(list, to);
  list.splice(to, 0, ...list.splice(from, 1));
}

const newDay = (name: string, color: string): RoutineDay => ({ id: crypto.randomUUID(), name, focus: '', color, exercises: [] });

// Day of the routine that is «Hoy». The one trained today keeps that place until the calendar day changes
// (local time); after that, the day following the last one trained.
export function nextDayId(data: GymData, now = new Date()): string | undefined {
  const routine = activeRoutine(data);
  if (routine.days.length === 0) return undefined;
  const last = data.sessions.filter((s) => s.routineId === routine.id)
    .reduce<Session | undefined>((a, s) => (!a || s.date > a.date ? s : a), undefined);
  const index = last ? routine.days.findIndex((d) => d.id === last.dayId) : -1;
  if (last && index >= 0 && new Date(last.date).toDateString() === now.toDateString()) return last.dayId;
  return routine.days[(index + 1) % routine.days.length].id;
}

export function createRoutine(data: GymData, name: string): Routine {
  const routine: Routine = { id: crypto.randomUUID(), name, createdAt: new Date().toISOString(), days: [newDay('Día 1', DAY_COLORS[0])] };
  data.routines.push(routine);
  return routine;
}

export function duplicateRoutine(data: GymData, id: string): Routine {
  const copy: Routine = structuredClone(needRoutine(data, id));
  copy.id = crypto.randomUUID();
  copy.name = `${copy.name} (copia)`;
  copy.createdAt = new Date().toISOString();
  delete copy.activatedAt;
  delete copy.archived;
  data.routines.push(copy);
  return copy;
}

export function activateRoutine(data: GymData, id: string): void {
  const routine = needRoutine(data, id);
  routine.activatedAt = new Date().toISOString();
  delete routine.archived;
  data.activeRoutineId = id;
}

export function removeRoutine(data: GymData, id: string): 'archived' | 'deleted' {
  const routine = needRoutine(data, id);
  if (id === data.activeRoutineId) throw new Error('Cannot remove the active routine');
  if (data.sessions.some((s) => s.routineId === id)) {
    routine.archived = true;
    return 'archived';
  }
  data.routines.splice(data.routines.indexOf(routine), 1);
  for (const [key, draft] of Object.entries(data.drafts)) if (draft.routineId === id) delete data.drafts[key];
  return 'deleted';
}

// The next day of a routine, with a name and a free colour, not added yet.
export function suggestDay(data: GymData, routineId: string): RoutineDay {
  const routine = needRoutine(data, routineId);
  const color = DAY_COLORS.find((c) => !routine.days.some((d) => d.color === c)) ?? DAY_COLORS[routine.days.length % DAY_COLORS.length];
  return newDay(`Día ${routine.days.length + 1}`, color);
}

export function addDay(data: GymData, routineId: string, day = suggestDay(data, routineId)): RoutineDay {
  needRoutine(data, routineId).days.push(day);
  return day;
}

export function updateDay(data: GymData, routineId: string, dayId: string, patch: Partial<Omit<RoutineDay, 'id' | 'exercises'>>): void {
  Object.assign(needDay(data, routineId, dayId), patch);
}

export function removeDay(data: GymData, routineId: string, dayId: string): void {
  const routine = needRoutine(data, routineId);
  needDay(data, routineId, dayId);
  routine.days = routine.days.filter((d) => d.id !== dayId);
}

export function moveDay(data: GymData, routineId: string, from: number, to: number): void {
  move(needRoutine(data, routineId).days, from, to);
}

export function addExercise(data: GymData, routineId: string, dayId: string, ex: RoutineExercise): void {
  const day = needDay(data, routineId, dayId);
  if (day.exercises.some((e) => e.exerciseId === ex.exerciseId)) throw new Error(`Exercise already in day: ${ex.exerciseId}`);
  day.exercises.push(ex);
}

export function updateExercise(data: GymData, routineId: string, dayId: string, index: number, patch: Partial<Omit<RoutineExercise, 'exerciseId'>>): void {
  const day = needDay(data, routineId, dayId);
  checkIndex(day.exercises, index);
  Object.assign(day.exercises[index], patch);
}

export function removeExercise(data: GymData, routineId: string, dayId: string, index: number): RoutineExercise {
  const day = needDay(data, routineId, dayId);
  checkIndex(day.exercises, index);
  return day.exercises.splice(index, 1)[0];
}

// Counterpart of removeExercise, used to undo it: puts the exercise back at its old position.
export function insertExercise(data: GymData, routineId: string, dayId: string, index: number, ex: RoutineExercise): void {
  const day = needDay(data, routineId, dayId);
  checkIndex(day.exercises, index, day.exercises.length);
  if (day.exercises.some((e) => e.exerciseId === ex.exerciseId)) throw new Error(`Exercise already in day: ${ex.exerciseId}`);
  day.exercises.splice(index, 0, ex);
}

// Swaps the exercise of a row for another one, keeping its sets, reps, rest and notes.
const loggedSets = (sets: SetLog[] | undefined): boolean => !!sets?.some((set) => set.weight || set.reps);

// Sets of an exercise from the most recent saved session that logged it, in any routine; without any yet, those of
// the similar exercise it replaced (and so on back). `from` says whose they are.
export function lastSetsOf(data: GymData, exerciseId: string): { sets: SetLog[]; from: string } | undefined {
  const visited = new Set<string>();
  const timed = isTimed(data.exercises[exerciseId]);
  // Reps say nothing about seconds, nor the other way round.
  for (let id: string | undefined = exerciseId; id && !visited.has(id) && isTimed(data.exercises[id]) === timed; id = data.exercises[id]?.similarTo) {
    visited.add(id);
    for (let i = data.sessions.length - 1; i >= 0; i--) {
      const sets = data.sessions[i].entries[id];
      if (loggedSets(sets)) return { sets: sets!, from: id };
    }
  }
  return undefined;
}

// Swapping `fromId` for `toId`, an exercise for the same muscles: the new one leans on the old one's weights until
// it has its own. One with a history already, or the same exercise, is left as it is.
export function linkSimilar(data: GymData, fromId: string, toId: string): void {
  const def = data.exercises[toId];
  if (!def || fromId === toId || isTimed(def) !== isTimed(data.exercises[fromId]) || data.sessions.some((session) => loggedSets(session.entries[toId]))) return;
  def.similarTo = fromId;
}

export function replaceExercise(data: GymData, routineId: string, dayId: string, index: number, exerciseId: string): void {
  const day = needDay(data, routineId, dayId);
  checkIndex(day.exercises, index);
  if (day.exercises.some((e, i) => i !== index && e.exerciseId === exerciseId)) throw new Error(`Exercise already in day: ${exerciseId}`);
  if (day.exercises[index].exerciseId !== exerciseId && isSideNote(day.exercises[index].notes)) delete day.exercises[index].notes;
  const row = day.exercises[index];
  const timed = isTimed(data.exercises[exerciseId]);
  if (isTimed(data.exercises[row.exerciseId]) !== timed) row.reps = goalFor(timed, row.reps);
  row.exerciseId = exerciseId;
}

export function moveExercise(data: GymData, routineId: string, dayId: string, from: number, to: number): void {
  move(needDay(data, routineId, dayId).exercises, from, to);
}

// Key to compare exercise names: ignores case, accents and surrounding spaces.
export const normalizeName = (name: string): string => name.normalize('NFD').replace(/\p{M}/gu, '').trim().toLowerCase();

// `bankId` links the entry to the bank exercise it was picked from (also an existing entry with that name).
export function createExerciseDef(data: GymData, name: string, bankId?: string): ExerciseDef {
  const key = normalizeName(name);
  const existing = Object.values(data.exercises).find((e) => normalizeName(e.name) === key);
  if (existing) {
    delete existing.hidden;
    if (bankId) existing.bankId ??= bankId;
    return existing;
  }
  const def: ExerciseDef = { id: crypto.randomUUID(), name: name.trim(), ...(bankId && { bankId }) };
  data.exercises[def.id] = def;
  return def;
}

export function renameExercise(data: GymData, id: string, name: string): void {
  const def = data.exercises[id];
  if (!def) throw new Error(`Unknown exercise: ${id}`);
  def.name = name.trim();
}

export function setUnilateral(data: GymData, id: string, unilateral: boolean): void {
  const def = data.exercises[id];
  if (!def) throw new Error(`Unknown exercise: ${id}`);
  def.unilateral = unilateral;
}

// By time or by reps, with the goal of its row in the routine to match. Back to what the app tells by itself, it is as if
// it had not been touched.
export function setTimed(data: GymData, row: RoutineExercise, timed: boolean): void {
  const def = data.exercises[row.exerciseId];
  if (!def) throw new Error(`Unknown exercise: ${row.exerciseId}`);
  delete def.timed;
  if (isTimed(def) !== timed) def.timed = timed;
  row.reps = goalFor(timed, row.reps);
}

export function setExerciseHidden(data: GymData, id: string, hidden: boolean): void {
  const def = data.exercises[id];
  if (!def) throw new Error(`Unknown exercise: ${id}`);
  if (hidden) def.hidden = true; else delete def.hidden;
}

export const isExerciseInUse = (data: GymData, id: string): boolean =>
  data.routines.some((r) => r.days.some((d) => d.exercises.some((e) => e.exerciseId === id)));

// A workout (draft or saved) with at least one set that has a weight, reps or is ticked.
export const hasProgress = (session: Session): boolean =>
  Object.values(session.entries).flat().some((set) => set.done || set.weight || set.reps);

// Whether today's draft of a day has logged sets, optionally only for one exercise. Used to warn before
// an edit that would drop them (replacing the exercise, removing the day).
export function hasDraftProgress(data: GymData, routineId: string, dayId: string, exerciseId?: string): boolean {
  const draft = data.drafts[draftKey(routineId, dayId)];
  if (!draft) return false;
  if (exerciseId === undefined) return hasProgress(draft);
  return hasProgress({ ...draft, entries: { [exerciseId]: draft.entries[exerciseId] ?? [] } });
}

// Whether any draft of a routine has logged sets (they go away if an unused routine is deleted).
export const routineHasDraftProgress = (data: GymData, routineId: string): boolean =>
  Object.values(data.drafts).some((draft) => draft.routineId === routineId && hasProgress(draft));

// Brings an in-progress draft in line with an edited day: new exercises get rows, and each exercise is
// padded up to `sets` rows (per side in one-sided ones) or trimmed down to it, dropping only empty rows from the end.
export function syncDraft(draft: Session, day: RoutineDay, catalog: Record<string, ExerciseDef> = {}): void {
  for (const exercise of day.exercises) {
    syncRows(draft.entries[exercise.exerciseId] ??= [], setsToday(draft, exercise), isUnilateral(catalog[exercise.exerciseId], exercise.notes));
  }
}
