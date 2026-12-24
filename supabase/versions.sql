-- Gimnasio: earlier versions of what each person has saved, to give back a workout that got lost. Run in Supabase →
-- SQL Editor after schema.sql; it can be run again. It only adds things: user_stores (the workouts) is not touched.
-- A version is kept when the new one has fewer workouts, and otherwise one an hour at most; they last 30 days. The app
-- cannot read them: only this panel (README.md, «Recuperar un entreno perdido»).

create table if not exists public.user_store_versions (
  id          bigint generated always as identity primary key,
  user_id     uuid not null references auth.users on delete cascade,
  namespace   text not null,
  data        jsonb not null,
  saved_at    timestamptz not null,
  replaced_at timestamptz not null default now()
);
create index if not exists user_store_versions_latest on public.user_store_versions (user_id, namespace, replaced_at desc);

alter table public.user_store_versions enable row level security;
revoke all on public.user_store_versions from anon, authenticated;
-- No grants and no policies on purpose.

create or replace function public.workouts_in(data jsonb) returns int language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(data -> 'sessions') = 'array' then jsonb_array_length(data -> 'sessions') else 0 end;
$$;

create or replace function public.keep_store_version() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if public.workouts_in(new.data) < public.workouts_in(old.data) or not exists (
    select 1 from public.user_store_versions v
    where v.user_id = old.user_id and v.namespace = old.namespace and v.replaced_at > now() - interval '1 hour'
  ) then
    insert into public.user_store_versions (user_id, namespace, data, saved_at)
    values (old.user_id, old.namespace, old.data, old.updated_at);
    delete from public.user_store_versions v where v.user_id = old.user_id and v.replaced_at < now() - interval '30 days';
  end if;
  return null;
exception when others then
  -- Saving today's workout matters more than keeping yesterday's copy.
  raise warning 'user_store_versions: %', sqlerrm;
  return null;
end;
$$;
revoke execute on function public.keep_store_version(), public.workouts_in(jsonb) from public, anon, authenticated;

drop trigger if exists user_stores_versions on public.user_stores;
create trigger user_stores_versions after update on public.user_stores
  for each row when (old.data is distinct from new.data) execute function public.keep_store_version();
