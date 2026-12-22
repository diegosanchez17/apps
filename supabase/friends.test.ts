// The permissions of friends.sql, against a real Postgres in memory (PGlite) set up like Supabase: its roles, its
// auth schema and its habit of granting everything new in `public` to the API roles.

import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const id = (n: number): string => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const ANA = id(1);
const LUIS = id(2);
const EVA = id(3);
const REAL = id(4);
const DOMAIN = 'diegosanchez17.github.io';
let db: PGlite;

type Row = Record<string, unknown>;
async function run(role: 'authenticated' | 'anon', user: string | null, sql: string, params: unknown[] = []): Promise<Row[]> {
  return db.transaction(async (tx) => {
    await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user ?? '']);
    await tx.exec(`set local role ${role}`);
    return (await tx.query<Row>(sql, params)).rows;
  });
}
const as = (user: string, sql: string, params: unknown[] = []): Promise<Row[]> => run('authenticated', user, sql, params);
const send = async (from: string, username: string): Promise<unknown> => (await as(from, 'select public.send_friend_request($1) as r', [username]))[0].r;
const answer = (who: string, other: string, accept: boolean): Promise<Row[]> => as(who, 'select public.answer_friend_request($1, $2)', [other, accept]);
const remove = (who: string, other: string): Promise<Row[]> => as(who, 'select public.remove_friendship($1)', [other]);
const list = (who: string): Promise<Row[]> => as(who, 'select * from public.list_friends()');
const pairs = async (): Promise<Row[]> => (await db.query<Row>('select * from public.friendships')).rows;
const saveCard = (who: string, name: string): Promise<Row[]> => as(who,
  `insert into public.cards ("character", name, level, streak, last_workout) values ('{"skin":"miel"}', $1, 8, 5, '2026-12-22')
   on conflict (user_id) do update set name = excluded.name`, [name]);
const befriend = async (): Promise<void> => { await send(ANA, 'luis'); await answer(LUIS, ANA, true); };

beforeAll(async () => {
  db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated;
    create schema auth;
    create table auth.users (id uuid primary key, email text);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
    grant usage on schema auth, public to anon, authenticated;
    alter default privileges in schema public grant all on tables to anon, authenticated;
    alter default privileges in schema public grant execute on functions to anon, authenticated;`);
  const sql = readFileSync(new URL('./friends.sql', import.meta.url), 'utf8');
  await db.exec(sql);
  await db.exec(sql);  // It can be run again.
}, 60_000);
afterAll(() => db?.close());

beforeEach(async () => {
  await db.exec('delete from auth.users');
  await db.query('insert into auth.users values ($1, $2), ($3, $4), ($5, $6), ($7, $8)',
    [ANA, `ana@${DOMAIN}`, LUIS, `luis@${DOMAIN}`, EVA, `eva@${DOMAIN}`, REAL, 'persona@correo.com']);
});

describe('requests', () => {
  it('shows a request to both sides without any card', async () => {
    await saveCard(ANA, 'Anita');
    await saveCard(LUIS, 'Luisfer');
    expect(await send(ANA, ' LUIS ')).toBe('sent');
    expect(await send(ANA, 'luis')).toBe('already');
    expect(await list(ANA)).toEqual([{ user_id: LUIS, username: 'luis', kind: 'sent', card: null }]);
    expect(await list(LUIS)).toEqual([{ user_id: ANA, username: 'ana', kind: 'received', card: null }]);
  });

  it('gives each one the card of the other once accepted', async () => {
    await saveCard(ANA, 'Anita');
    await befriend();
    expect(await list(LUIS)).toEqual([{ user_id: ANA, username: 'ana', kind: 'friend',
      card: { character: { skin: 'miel' }, name: 'Anita', level: 8, streak: 5, last_workout: '2026-12-22' } }]);
    expect(await list(ANA)).toEqual([{ user_id: LUIS, username: 'luis', kind: 'friend', card: null }]);
    expect(await send(ANA, 'luis')).toBe('already');
  });

  it('does not let the sender accept, nor a third person touch it', async () => {
    await send(ANA, 'luis');
    await answer(ANA, LUIS, true);
    await answer(EVA, ANA, true);
    await answer(EVA, LUIS, true);
    await remove(EVA, ANA);
    expect(await list(EVA)).toEqual([]);
    expect((await pairs()).map((row) => row.status)).toEqual(['pending']);
  });

  it('makes friends of two people who asked each other', async () => {
    await send(ANA, 'luis');
    expect(await send(LUIS, 'ana')).toBe('accepted');
    expect((await pairs()).map((row) => row.status)).toEqual(['accepted']);
  });

  it('says why a request cannot be sent', async () => {
    expect(await send(ANA, 'nadie')).toBe('not_found');
    expect(await send(ANA, 'ana')).toBe('self');
    expect(await send(REAL, 'ana')).toBe('no_username');
    expect(await send(ANA, 'persona@correo.com')).toBe('not_found');
    expect(await send(ANA, 'persona')).toBe('not_found');
  });

  it('stops at 30 requests waiting', async () => {
    for (let n = 0; n < 31; n++) await db.query('insert into auth.users values ($1, $2)', [id(100 + n), `amigo${n}@${DOMAIN}`]);
    for (let n = 0; n < 30; n++) expect(await send(ANA, `amigo${n}`)).toBe('sent');
    expect(await send(ANA, 'amigo30')).toBe('limit');
  });

  it('forgets the pair on reject, cancel and removal, from either side', async () => {
    await send(ANA, 'luis');
    await answer(LUIS, ANA, false);
    expect(await pairs()).toEqual([]);
    await send(ANA, 'luis');
    await remove(ANA, LUIS);
    expect(await pairs()).toEqual([]);
    await saveCard(ANA, 'Anita');
    await befriend();
    await remove(LUIS, ANA);
    expect(await list(LUIS)).toEqual([]);
    expect(await list(ANA)).toEqual([]);
    await answer(LUIS, ANA, true);  // Nothing left to answer: not an error.
    expect(await pairs()).toEqual([]);
  });

  it('does not undo a friendship by rejecting it late', async () => {
    await befriend();
    await answer(LUIS, ANA, false);
    expect((await pairs()).map((row) => row.status)).toEqual(['accepted']);
  });

  it('cancels only a request still waiting, and only its sender', async () => {
    const cancel = (who: string, other: string): Promise<Row[]> => as(who, 'select public.cancel_friend_request($1)', [other]);
    await send(ANA, 'luis');
    await cancel(LUIS, ANA);
    expect(await pairs()).toHaveLength(1);
    await answer(LUIS, ANA, true);
    await cancel(ANA, LUIS);  // Her screen still said «Pendiente».
    expect((await pairs()).map((row) => row.status)).toEqual(['accepted']);
    await remove(ANA, LUIS);
    await send(ANA, 'luis');
    await cancel(ANA, LUIS);
    expect(await pairs()).toEqual([]);
  });

  it('takes as a username only what the app would accept', async () => {
    await db.query('update auth.users set email = $1 where id = $2', [`luis.@${DOMAIN}`, LUIS]);
    expect(await send(LUIS, 'ana')).toBe('no_username');
    expect(await send(ANA, 'luis.')).toBe('not_found');
  });

  it('never shows an email', async () => {
    await db.query(`insert into public.friendships (requester, addressee, status) values ($1, $2, 'accepted')`, [REAL, ANA]);
    const rows = await list(ANA);
    expect(rows).toEqual([{ user_id: REAL, username: null, kind: 'friend', card: null }]);
  });
});

describe('suggestions', () => {
  const search = async (who: string, term: string): Promise<unknown[]> => (await as(who, 'select * from public.search_users($1)', [term])).map((row) => { expect(Object.keys(row)).toEqual(['username']); return row.username; });
  const add = (n: number, email: string): Promise<unknown> => db.query('insert into auth.users values ($1, $2)', [id(n), email]);

  it('finds whoever has it in the username, first who starts with it', async () => {
    await add(10, `mariluisa@${DOMAIN}`);
    expect(await search(ANA, ' LUI ')).toEqual(['luis', 'mariluisa']);
  });

  it('leaves out yourself and whoever is already a friend or has a request', async () => {
    expect(await search(ANA, 'ana')).toEqual([]);
    await send(ANA, 'luis');
    expect(await search(ANA, 'luis')).toEqual([]);
    expect(await search(LUIS, 'ana')).toEqual([]);
    expect(await search(EVA, 'luis')).toEqual(['luis']);
  });

  it('asks for two letters, gives five at most and takes no wildcards', async () => {
    for (let i = 0; i < 8; i++) await add(20 + i, `gente${i}@${DOMAIN}`);
    expect(await search(ANA, 'gente')).toEqual(['gente0', 'gente1', 'gente2', 'gente3', 'gente4']);
    for (const term of ['', 'g', '%%', '..', '__']) expect(await search(ANA, term)).toEqual([]);
  });

  it('never gives a real email, nor answers an account without a username', async () => {
    expect(await search(ANA, 'persona')).toEqual([]);
    expect(await search(ANA, 'correo')).toEqual([]);
    expect(await search(REAL, 'luis')).toEqual([]);
  });
});

describe('permissions', () => {
  it('keeps the friendships table out of reach', async () => {
    await send(ANA, 'luis');
    await expect(as(LUIS, 'select * from public.friendships')).rejects.toThrow(/permission denied/);
    await expect(as(LUIS, `insert into public.friendships (requester, addressee, status) values ($1, $2, 'accepted')`, [LUIS, EVA])).rejects.toThrow(/permission denied/);
    await expect(as(ANA, `update public.friendships set status = 'accepted'`)).rejects.toThrow(/permission denied/);
    await expect(as(ANA, 'delete from public.friendships')).rejects.toThrow(/permission denied/);
  });

  it('gives direct access only to the own card, even between friends', async () => {
    await saveCard(ANA, 'Anita');
    await saveCard(LUIS, 'Luisfer');
    await befriend();
    expect((await as(ANA, 'select name from public.cards'))).toEqual([{ name: 'Anita' }]);
    await as(ANA, `update public.cards set name = 'Mio'`);
    expect((await db.query<Row>('select name from public.cards where user_id = $1', [LUIS])).rows).toEqual([{ name: 'Luisfer' }]);
    await expect(as(ANA, 'insert into public.cards (user_id) values ($1)', [EVA])).rejects.toThrow(/row-level security/);
    await expect(as(ANA, 'update public.cards set user_id = $1', [EVA])).rejects.toThrow(/row-level security/);
  });

  it('gives nothing to someone not signed in', async () => {
    for (const sql of ['select * from public.cards', 'select * from public.friendships', 'select * from public.list_friends()',
      `select * from public.search_users('ana')`, `select public.send_friend_request('ana')`, `select public.answer_friend_request('${ANA}', true)`, `select public.remove_friendship('${ANA}')`, `select public.cancel_friend_request('${ANA}')`]) {
      await expect(run('anon', null, sql)).rejects.toThrow(/permission denied/);
    }
  });

  it('keeps the id to username helper private', async () => {
    await expect(as(ANA, 'select public.username_of($1)', [LUIS])).rejects.toThrow(/permission denied/);
  });

  it('refuses cards out of range', async () => {
    for (const [column, value] of [['level', 0], ['streak', -1], ['name', 'x'.repeat(13)], ['"character"', JSON.stringify({ a: 'x'.repeat(4000) })]]) {
      await expect(as(ANA, `insert into public.cards (${column}) values ($1)`, [value])).rejects.toThrow(/check constraint/);
    }
  });

  it('goes away with the account', async () => {
    await saveCard(ANA, 'Anita');
    await befriend();
    await db.query('delete from auth.users where id = $1', [ANA]);
    expect(await pairs()).toEqual([]);
    expect((await db.query('select * from public.cards')).rows).toEqual([]);
  });
});
