import { describe, expect, it } from 'vitest';
import { graft, mergeFields, mergeList, pick, same } from './merge';

describe('same', () => {
  it('ignores the order of the keys, which Postgres changes', () => {
    expect(same({ a: 1, b: { c: [1, 2], d: 2 } }, { b: { d: 2, c: [1, 2] }, a: 1 })).toBe(true);
  });
  it('takes a missing key and an undefined one as equal', () => {
    expect(same({ a: 1, b: undefined }, { a: 1 })).toBe(true);
  });
  it('tells apart different values, lengths and shapes', () => {
    expect(same({ a: 1 }, { a: 2 })).toBe(false);
    expect(same([1], [1, 2])).toBe(false);
    expect(same({ a: 1 }, { b: 1 })).toBe(false);
    expect(same([], {})).toBe(false);
    expect(same(null, {})).toBe(false);
  });
});

describe('pick', () => {
  it('takes the side that changed', () => {
    expect(pick(1, 1, 2)).toBe(2);
    expect(pick(1, 2, 1)).toBe(2);
  });
  it('keeps mine when both changed, unless there is a rule', () => {
    expect(pick(1, 2, 3)).toBe(2);
    expect(pick(1, 2, 3, (_base, mine, theirs) => Math.max(mine, theirs))).toBe(3);
  });
  it('drops what one side removed, but not what the other changed meanwhile', () => {
    expect(pick<number | undefined>(1, undefined, 1)).toBeUndefined();
    expect(pick<number | undefined>(1, 1, undefined)).toBeUndefined();
    expect(pick<number | undefined>(1, undefined, 2)).toBe(2);
    expect(pick<number | undefined>(1, 2, undefined)).toBe(2);
  });
});

describe('mergeFields', () => {
  it('joins changes made to different fields', () => {
    expect(mergeFields({ a: 1, b: 1 }, { a: 2, b: 1 }, { a: 1, b: 2, c: 3 } as never)).toEqual({ a: 2, b: 2, c: 3 });
  });
});

describe('mergeList', () => {
  type Item = { id: string; n?: number };
  const key = (item: Item): string => item.id;
  const ids = (list: Item[]): string => list.map((item) => item.id).join('');
  const a = { id: 'a' }, b = { id: 'b' }, c = { id: 'c' }, d = { id: 'd' };

  it('keeps what each side added', () => {
    expect(ids(mergeList([a], [a, b], [a, c], key))).toBe('abc');
  });
  it('leaves out what one side removed', () => {
    expect(ids(mergeList([a, b, c], [a, c], [a, b, c, d], key))).toBe('acd');
    expect(ids(mergeList([a, b, c], [a, b, c, d], [a, c], key))).toBe('acd');
  });
  it('without a common copy, removes nothing', () => {
    expect(ids(mergeList(undefined, [a, c], [a, b], key))).toBe('acb');
  });
  it('follows the side that changed the order', () => {
    expect(ids(mergeList<Item>([a, b], [{ id: 'a', n: 1 }, b], [b, a], key))).toBe('ba');
    expect(ids(mergeList<Item>([a, b], [b, a], [{ id: 'a', n: 1 }, b], key))).toBe('ba');
  });
  it('never loses items that share a key', () => {
    expect(mergeList([], [{ id: '', n: 1 }, { id: '', n: 2 }], [a], key)).toEqual([{ id: '', n: 1 }, { id: '', n: 2 }, a]);
  });
});

describe('graft', () => {
  it('brings an object up to date without replacing it or what hangs from it', () => {
    const set = { weight: '50' };
    const live = { drafts: { x: { id: 'x', sets: [set] } }, old: 1 } as Record<string, unknown>;
    const { drafts } = live;
    graft(live, { drafts: { x: { id: 'x', sets: [{ weight: '60' }, { weight: '70' }] } }, status: 'hola' });
    expect(live).toEqual({ drafts: { x: { id: 'x', sets: [{ weight: '60' }, { weight: '70' }] } }, status: 'hola' });
    expect(live.drafts).toBe(drafts);
    expect((live.drafts as { x: { sets: unknown[] } }).x.sets[0]).toBe(set);
  });
  it('follows the items of a list by their id when they move', () => {
    const a = { id: 'a', n: 1 }, b = { id: 'b', n: 1 };
    const live = [a, b];
    graft(live, [{ id: 'c', n: 1 }, { id: 'b', n: 2 }]);
    expect(live).toEqual([{ id: 'c', n: 1 }, { id: 'b', n: 2 }]);
    expect(live[1]).toBe(b);
  });
});
