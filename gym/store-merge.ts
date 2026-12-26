// What is kept of each store of the account when two copies of it changed apart: two phones, two tabs, or one without a
// connection. Nothing trained is ever dropped; for the rest, what was done here counts. Pure (rules in shared/merge.ts).

import { mergeFields, mergeList, pick, same, type Both } from '../shared/merge';
import type { SyncedNs } from '../shared/sync';
import { hasProgress, migrate, sortSessions, type GymData, type Routine, type RoutineDay, type Session, type SetLog } from './data';
import { mergePlay, type Play } from './daily-games';
import { isSided } from './sides';

type Draft = Session;
type Drafts = GymData['drafts'];

// Workouts from old builds may have no id.
const sessionKey = (session: Session): string => session.id || `${session.date} ${session.dayId}`;
const doneCount = (rows: readonly SetLog[]): number => rows.filter((set) => set.done).length;
const allRows = (draft: Draft): SetLog[] => Object.values(draft.entries).flat();
const union = <T>(base: T[] | undefined, mine: T[], theirs: T[]): T[] => mergeList(base, mine, theirs, String);

const mergeSet: Both<SetLog> = (_base, mine, theirs) => {
  if (mine.done !== theirs.done) return mine.done ? mine : theirs;
  return mine.weight || mine.reps ? mine : theirs;
};

const mergeRows: Both<SetLog[]> = (base, mine, theirs) => {
  if (mine.length === theirs.length && isSided(mine) === isSided(theirs)) {
    return mine.map((set, index) => pick(base?.[index], set, theirs[index], mergeSet));
  }
  return doneCount(theirs) > doneCount(mine) ? theirs : mine;
};

const mergeEntries: Both<Draft['entries']> = (base, mine, theirs) => mergeFields(base, mine, theirs, () => mergeRows);

// The rest games go with their draw: games passed in one mean nothing in another.
const drawOf = ({ block, blockAt, games }: Draft): Pick<Draft, 'block' | 'blockAt' | 'games'> => ({ block, blockAt, games });

const mergeDraft: Both<Draft> = (base, mine, theirs) => {
  if (mine.id !== theirs.id) {
    // Two workouts of the same day started apart. Just opening the day leaves a blank one, which never counts.
    const [main, other] = doneCount(allRows(theirs)) > doneCount(allRows(mine)) || !hasProgress(mine) ? [theirs, mine] : [mine, theirs];
    return hasProgress(other) ? { ...main, entries: mergeEntries(undefined, main.entries, other.entries) } : main;
  }
  const { block: _block, blockAt: _blockAt, games: _games, ...rest } = mergeFields(base, mine, theirs, (key) => {
    if (key === 'entries') return mergeEntries;
    if (key === 'startedAt') return (_base, a: string, b: string) => (a < b ? a : b);
    if (key === 'lastSetAt') return (_base, a: string, b: string) => (a > b ? a : b);
    if (key === 'notes' || key === 'extraSets') return mergeFields;
    return undefined;
  });
  const draw = pick(base && drawOf(base), drawOf(mine), drawOf(theirs), (from, a, b) => (
    a.blockAt === b.blockAt && same(a.block, b.block) ? { ...a, games: union(from?.games, a.games ?? [], b.games ?? []) } : a));
  return { ...rest, ...draw };
};

const mergeDay: Both<RoutineDay> = (base, mine, theirs) => mergeFields(base, mine, theirs, (key) => (key === 'exercises'
  ? (from: RoutineDay['exercises'] | undefined, a: RoutineDay['exercises'], b: RoutineDay['exercises']) => mergeList(from, a, b, (item) => item.exerciseId)
  : undefined));

const mergeRoutine: Both<Routine> = (base, mine, theirs) => mergeFields(base, mine, theirs, (key) => (key === 'days'
  ? (from: RoutineDay[] | undefined, a: RoutineDay[], b: RoutineDay[]) => mergeList(from, a, b, (day) => day.id, mergeDay)
  : undefined));

const mergeGym: Both<GymData> = (base, mine, theirs) => {
  const sessions = mergeList(base?.sessions, mine.sessions, theirs.sessions, sessionKey);
  // A workout keeps the id it had while under way: once saved on one side, the half-done copy of the other goes.
  const saved = new Set(sessions.map((session) => session.id));
  const underWay = (drafts: Drafts = {}): Drafts => Object.fromEntries(Object.entries(drafts).filter(([, draft]) => !saved.has(draft.id)));
  const drafts = mergeFields(underWay(base?.drafts), underWay(mine.drafts), underWay(theirs.drafts), () => mergeDraft);
  const merged = mergeFields(base, mine, theirs, (key) => {
    if (key === 'exercises') return (from, a, b) => mergeFields(from, a, b, () => mergeFields);
    if (key === 'routines') return (from: Routine[] | undefined, a: Routine[], b: Routine[]) => mergeList(from, a, b, (routine) => routine.id, mergeRoutine);
    if (key === 'plays') return (from: Play[] | undefined, a: Play[], b: Play[]) => mergeList(from, a, b, (play) => play.day, mergePlay);
    if (key === 'found') return (from: GymData['found'], a: GymData['found'], b: GymData['found']) => union(from, a ?? [], b ?? []);
    if (key === 'shop') return (from: GymData['shop'] | undefined, a: GymData['shop'], b: GymData['shop']) => ({ owned: union(from?.owned, a.owned, b.owned) });
    return undefined;
  });
  const joined = { ...merged, sessions, drafts };
  sortSessions(joined);
  return migrate(joined);
};

export function mergeStore(namespace: SyncedNs, base: unknown, mine: unknown, theirs: unknown): unknown {
  return pick<any>(base, mine, theirs, (from, a, b) => {
    switch (namespace) {
      // All three in today's shape, so an update of the app is not taken for a change of the person.
      case 'gym': return mergeGym(from && migrate(from), migrate(a), migrate(b));
      case 'gym-arcade-best': return mergeFields<Record<string, number>>(from, a, b, () => (_base, one: number, two: number) => Math.max(one, two));
      case 'gym-medals-seen': return union(from, a, b);
      default: return mergeFields(from, a, b);
    }
  });
}
