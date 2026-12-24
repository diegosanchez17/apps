// user_stores and its earlier versions, against a real Postgres in memory (PGlite) set up like Supabase.

import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';

const ANA = '00000000-0000-4000-8000-000000000001';
const LUIS = '00000000-0000-4000-8000-000000000002';
let db: PGlite;
type Row = Record<string, any>;

const as = (user: string, sql: string, params: unknown[] = []): Promise<Row[]> => db.transaction(async (tx) => {
  await tx.query(`select set_config('request.jwt.claim.sub', $1, true)`, [user]);
  await tx.exec('set local role authenticated');
  return (await tx.query<Row>(sql, params)).rows;
});
const workouts = (...ids: string[]) => JSON.stringify({ sessions: ids.map((id) => ({ id })) });
const save = (user: string, data: string): Promise<Row[]> => as(user,
  `insert into public.user_stores (namespace, data) values ('gym', $1) on conflict (user_id, namespace) do update set data = excluded.data`, [data]);
const versions = async (): Promise<string[][]> => (await db.query<Row>('select data from public.user_store_versions order by id')).rows
  .map(({ data }) => (data.sessions ?? []).map((session: Row) => session.id));
// As if everything kept so far were older.
const passTime = (interval: string): Promise<unknown> => db.query('update public.user_store_versions set replaced_at = replaced_at - $1::interval', [interval]);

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
  await db.exec(readFileSync(new URL('./schema.sql', import.meta.url), 'utf8'));
  const sql = readFileSync(new URL('./versions.sql', import.meta.url), 'utf8');
  await db.exec(sql);
  await db.exec(sql);  // It can be run again.
}, 60_000);
afterAll(() => db?.close());
beforeEach(async () => {
  await db.exec('delete from auth.users');
  await db.query('insert into auth.users (id) values ($1), ($2)', [ANA, LUIS]);
});

describe('uploading over a known version', () => {
  const upload = (rev: string) => as(ANA, `update public.user_stores set data = $1 where namespace = 'gym' and updated_at = $2 returning updated_at::text`, [workouts('b'), rev]);
  it('goes over that one, and not over a newer one', async () => {
    await save(ANA, workouts('a'));
    const [{ updated_at: rev }] = await as(ANA, 'select updated_at::text from public.user_stores');
    expect(await upload(rev)).toHaveLength(1);
    expect(await upload(rev)).toHaveLength(0);
  });
});

describe('earlier versions', () => {
  it('always keeps the one that had more workouts', async () => {
    await save(ANA, workouts('a'));
    await save(ANA, workouts('a', 'b'));
    await save(ANA, workouts('a'));
    await save(ANA, workouts());
    expect(await versions()).toEqual([['a'], ['a', 'b'], ['a']]);
  });
  it('otherwise keeps one an hour, not one for every set', async () => {
    await save(ANA, workouts('a'));
    await save(ANA, workouts('a', 'b'));
    await save(ANA, workouts('a', 'b', 'c'));
    expect(await versions()).toEqual([['a']]);
    await passTime('61 minutes');
    await save(ANA, workouts('a', 'b', 'c', 'd'));
    expect(await versions()).toEqual([['a'], ['a', 'b', 'c']]);
  });
  it('drops the ones over 30 days old', async () => {
    await save(ANA, workouts('old'));
    await save(ANA, workouts('old', 'b'));
    await passTime('31 days');
    await save(ANA, workouts('old', 'b', 'c'));
    expect(await versions()).toEqual([['old', 'b']]);
  });
  it('keeps nothing when the data is the same', async () => {
    await save(ANA, workouts('a'));
    await save(ANA, workouts('a'));
    expect(await versions()).toEqual([]);
  });
  it('copes with stores of any shape', async () => {
    await save(ANA, '["a"]');
    await save(ANA, '{"sessions": 3}');
    await save(ANA, workouts('a'));
    expect((await as(ANA, 'select data from public.user_stores'))[0].data).toEqual({ sessions: [{ id: 'a' }] });
  });
  it('keeps each person to their own hour', async () => {
    await save(ANA, workouts('a'));
    await save(ANA, workouts('a', 'b'));
    await save(LUIS, workouts('l'));
    await save(LUIS, workouts('l', 'm'));
    expect(await versions()).toEqual([['a'], ['l']]);
  });
  it('are out of reach of the app, which only the panel can read', async () => {
    await save(ANA, workouts('a'));
    await save(ANA, workouts());
    await expect(as(ANA, 'select * from public.user_store_versions')).rejects.toThrow(/permission denied/);
    await expect(as(ANA, 'delete from public.user_store_versions')).rejects.toThrow(/permission denied/);
  });
  it('go with the account', async () => {
    await save(ANA, workouts('a'));
    await save(ANA, workouts());
    await db.query('delete from auth.users where id = $1', [ANA]);
    expect(await versions()).toEqual([]);
  });
  it('never stop a save, not even if they fail', async () => {
    await save(ANA, workouts('a'));
    await db.exec('alter table public.user_store_versions add constraint broken check (false) not valid');
    try {
      await save(ANA, workouts());
    } finally {
      await db.exec('alter table public.user_store_versions drop constraint broken');
    }
    expect((await as(ANA, 'select data from public.user_stores'))[0].data).toEqual({ sessions: [] });
  });
});

describe('the recipe in README.md', () => {
  const [list, giveBack] = [...readFileSync(new URL('./README.md', import.meta.url), 'utf8').matchAll(/```sql\r?\n([\s\S]*?)```/g)].map((match) => match[1]);
  const session = (id: string, date: string) => ({ id, date });

  it('gives back the workouts missing today, in date order, and nothing else', async () => {
    await db.query('update auth.users set email = $1 where id = $2', ['ana@diegosanchez17.github.io', ANA]);
    const [one, lost, latest] = [session('one', '2026-12-21'), session('lost', '2026-12-22'), session('latest', '2026-12-23')];
    await save(ANA, JSON.stringify({ sessions: [one, lost], status: 'antes' }));
    await save(ANA, JSON.stringify({ sessions: [one, latest].slice(0, 1), status: 'ahora' }));
    await save(ANA, JSON.stringify({ sessions: [one, latest], status: 'ahora' }));
    const [version] = (await db.query<Row>(list.replace('usuario@', 'ana@'))).rows;
    expect(version).toMatchObject({ entrenos: 2, ultimo: '2026-12-22' });
    await db.query(giveBack.replace('v.id = 0', `v.id = ${version.id}`));
    expect((await as(ANA, 'select data from public.user_stores'))[0].data).toEqual({ sessions: [one, lost, latest], status: 'ahora' });
  });
});
