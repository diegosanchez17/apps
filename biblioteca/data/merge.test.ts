import { describe, expect, it } from 'vitest';
import { addBook, getItem, removeBook, touch, withRating, type NewBook } from './library';
import { applyChanges, changesFromBackup, cleanLibrary, isImageData, mergeLibraries, safeUrl } from './merge';
import { emptyLibrary, type Library, type Status } from './types';

const add = (lib: Library, id: string, title: string, status: Status = 'read'): Library => {
  const data: NewBook = { id, title, author: 'Ana Ruiz', genre: '', year: null, synopsis: '', coverUrl: '', source: 'manual' };
  return applyChanges(lib, addBook(lib, data, status).changes);
};

describe('two copies', () => {
  it('keeps what each one did on different books', () => {
    const base = add(add(emptyLibrary(), 'a', 'A'), 'b', 'B');
    const one = applyChanges(base, { entries: [withRating(base.entries.a, 5)] });
    const two = applyChanges(base, { entries: [touch(base.entries.b, { review: 'Precioso' })] });
    const { library, changed } = mergeLibraries(one, two);
    expect(library.entries.a.rating).toBe(5);
    expect(library.entries.b.review).toBe('Precioso');
    expect(changed).toBe(true);
  });

  it('says nothing changed when both are the same, and keeps the same object', () => {
    const lib = add(emptyLibrary(), 'a', 'A');
    const merged = mergeLibraries(lib, structuredClone(lib));
    expect(merged.changed).toBe(false);
    expect(merged.library).toBe(lib);
  });

  it('a deletion reaches the other copy', () => {
    const lib = add(emptyLibrary(), 'a', 'A');
    expect(getItem(mergeLibraries(lib, applyChanges(lib, removeBook(lib, 'a'))).library, 'a')).toBeUndefined();
  });
});

describe('backup', () => {
  it('brings back deleted books and leaves newer changes alone', () => {
    const backup = add(add(emptyLibrary(), 'a', 'A'), 'b', 'B');
    let now = applyChanges(backup, removeBook(backup, 'a'));
    now = applyChanges(now, { entries: [withRating(now.entries.b, 4)] });
    const back = applyChanges(now, changesFromBackup(now, backup));
    expect(getItem(back, 'a')!.entry.status).toBe('read');
    expect(getItem(back, 'b')!.entry.rating).toBe(4);
  });
});

describe('data from outside', () => {
  it('drops what is not a library', () => {
    for (const raw of [null, 3, 'x', [], { books: 3 }, { books: { a: null } }]) expect(cleanLibrary(raw)).toEqual(emptyLibrary());
  });

  it('keeps types, limits and safe addresses only', () => {
    const lib = cleanLibrary({
      books: { a: { id: 'a', title: 3, coverUrl: 'javascript:alert(1)', updatedAt: 5 }, b: { id: '"><img', title: 'X' } },
      entries: { a: { id: 'a', status: 'hacked', rating: 99, cover: { kind: 'url', url: 'data:text/html,x' } } },
    });
    expect(lib.books).toEqual({ a: expect.objectContaining({ title: '', coverUrl: '', updatedAt: 5 }) });
    expect(lib.entries.a).toMatchObject({ status: 'none', rating: 5, cover: null });
  });

  it('is stable: cleaning twice changes nothing', () => {
    const lib = add(emptyLibrary(), 'a', 'A');
    expect(cleanLibrary(JSON.parse(JSON.stringify(lib)))).toEqual(lib);
  });

  it('knows a safe address and a picture', () => {
    expect(safeUrl('https://a.com/x.jpg')).toBe('https://a.com/x.jpg');
    expect(safeUrl('nada')).toBe('');
    expect(isImageData('data:image/webp;base64,AAAA')).toBe(true);
    expect(isImageData('data:image/svg+xml;base64,AAAA')).toBe(false);
  });
});
