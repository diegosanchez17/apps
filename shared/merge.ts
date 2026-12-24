// Joins two copies of the same data that changed apart, looking at the last copy they had in common (`base`): what only
// one side changed is taken as it is, removals too. Without that copy nothing counts as removed. Pure.

type Fields = Record<string, unknown>;
// What to keep when both sides changed the same thing.
export type Both<T> = (base: T | undefined, mine: T, theirs: T) => T;

const isFields = (value: unknown): value is Fields => !!value && typeof value === 'object' && !Array.isArray(value);

// Equal as data: Postgres gives the keys back in an order of its own.
export function same(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length && a.every((item, index) => same(item, b[index]));
  if (!isFields(a) || !isFields(b)) return false;
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].every((key) => same(a[key], b[key]));
}

export function pick<T>(base: T | undefined, mine: T, theirs: T, both: Both<NonNullable<T>> = (_base, own) => own): T {
  if (same(mine, theirs) || same(theirs, base)) return mine;
  if (same(mine, base)) return theirs;
  // Removed on one side and changed on the other: the change stays.
  if (mine === undefined || mine === null) return theirs;
  if (theirs === undefined || theirs === null) return mine;
  return both(base ?? undefined, mine, theirs);
}

export function mergeFields<T extends object>(base: T | undefined, mine: T, theirs: T, rule: (key: keyof T) => Both<any> | undefined = () => undefined): T {
  const merged: Partial<T> = {};
  for (const key of new Set([...Object.keys(mine), ...Object.keys(theirs)]) as Set<keyof T>) {
    const value = pick(base?.[key], mine[key], theirs[key], rule(key));
    if (value !== undefined) merged[key] = value;
  }
  return merged as T;
}

// Lists whose items are told apart by a key. The order is that of the side that changed it (mine, if both did), with
// what is only on the other side at the end.
export function mergeList<T>(base: T[] | undefined, mine: T[], theirs: T[], keyOf: (item: T) => string, both?: Both<T>): T[] {
  const byKey = (list: T[] = []): Map<string, T> => new Map(list.map((item) => [keyOf(item), item]));
  const [baseItems, myItems, theirItems] = [byKey(base), byKey(mine), byKey(theirs)];
  const [first, second] = base && same(mine.map(keyOf), base.map(keyOf)) ? [theirs, mine] : [mine, theirs];
  const known = new Set(first.map(keyOf));
  // An item stands for its own side, not the one found by its key: two may share it, and both stay.
  const join = (item: T, isMine: boolean): T | undefined => {
    const key = keyOf(item);
    return pick<T | undefined>(baseItems.get(key), isMine ? item : myItems.get(key), isMine ? theirItems.get(key) : item, both as Both<NonNullable<T>> | undefined);
  };
  return [
    ...first.map((item) => join(item, first === mine)),
    ...second.filter((item) => !known.has(keyOf(item))).map((item) => join(item, second === mine)),
  ].filter((item): item is NonNullable<typeof item> => item !== undefined);
}

const idOf = (item: unknown): unknown => (isFields(item) ? item.id ?? item.exerciseId : undefined);

// Brings `target` up to date with `source` in place, so whoever holds a piece of it goes on holding the live one.
export function graft<T>(target: T, source: T): T {
  if (Array.isArray(target) && Array.isArray(source)) {
    const byId = new Map(target.map((item) => [idOf(item), item]));
    const items = source.map((item, index) => {
      const id = idOf(item);
      const live = id === undefined ? target[index] : byId.get(id);
      byId.delete(id);
      return graft(live, item);
    });
    target.length = 0;
    for (const item of items) target.push(item);
    return target;
  }
  if (isFields(target) && isFields(source)) {
    for (const key of Object.keys(target)) if (!(key in source)) delete (target as Fields)[key];
    for (const key of Object.keys(source)) (target as Fields)[key] = graft((target as Fields)[key], source[key]);
    return target;
  }
  return source;
}
