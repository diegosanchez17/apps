-- Gimnasio: one row per (user, store) with the store's whole JSON. Run once in Supabase → SQL Editor.
-- Row Level Security: each person reads and writes only their own rows; the public key in the web app
-- is safe only because of these policies.

create table if not exists public.user_stores (
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  namespace  text not null,
  data       jsonb not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, namespace)
);

alter table public.user_stores enable row level security;

-- New Supabase projects no longer expose new tables to the API on their own: only signed-in people get access,
-- and the policies below still keep each one to their own rows. The anonymous role gets nothing.
grant select, insert, update, delete on public.user_stores to authenticated;

create policy "own rows: select" on public.user_stores for select to authenticated using (user_id = auth.uid());
create policy "own rows: insert" on public.user_stores for insert to authenticated with check (user_id = auth.uid());
create policy "own rows: update" on public.user_stores for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows: delete" on public.user_stores for delete to authenticated using (user_id = auth.uid());

create or replace function public.touch_updated_at() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists user_stores_touch on public.user_stores;
create trigger user_stores_touch before update on public.user_stores
  for each row execute function public.touch_updated_at();
