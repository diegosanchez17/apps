-- Gimnasio: friend requests and the card friends see. Run in Supabase → SQL Editor after schema.sql; it can be run
-- again. It only adds things: user_stores (the workouts) is not touched.
-- A card holds only what a person shows: Minimi, name, level, weeks in a row and the day of the last workout. Each one
-- writes their own; friends read it through list_friends(). Friendships change only through the functions below.

create table if not exists public.cards (
  user_id      uuid primary key default auth.uid() references auth.users on delete cascade,
  "character"  jsonb check (length("character"::text) <= 4000),
  name         text check (char_length(name) <= 12),
  level        int not null default 1 check (level >= 1),
  streak       int not null default 0 check (streak >= 0),
  last_workout date,
  updated_at   timestamptz not null default now()
);

create table if not exists public.friendships (
  requester  uuid not null references auth.users on delete cascade,
  addressee  uuid not null references auth.users on delete cascade,
  status     text not null default 'pending' check (status in ('pending', 'accepted')),
  created_at timestamptz not null default now(),
  primary key (requester, addressee),
  check (requester <> addressee)
);
-- One row per pair, whoever asked first.
create unique index if not exists friendships_pair on public.friendships (least(requester, addressee), greatest(requester, addressee));
create index if not exists friendships_addressee on public.friendships (addressee);

alter table public.cards enable row level security;
alter table public.friendships enable row level security;
revoke all on public.cards, public.friendships from anon, authenticated;
grant select, insert, update on public.cards to authenticated;
-- friendships: no grants and no policies on purpose.

drop policy if exists "own card: select" on public.cards;
drop policy if exists "own card: insert" on public.cards;
drop policy if exists "own card: update" on public.cards;
create policy "own card: select" on public.cards for select to authenticated using (user_id = auth.uid());
create policy "own card: insert" on public.cards for insert to authenticated with check (user_id = auth.uid());
create policy "own card: update" on public.cards for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());

create or replace function public.touch_card() returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists cards_touch on public.cards;
create trigger cards_touch before update on public.cards for each row execute function public.touch_card();

-- The username of an account: the part before the app's own domain, with the same rules as gym/username.ts. An account
-- with a real email has none, so its address is never shown.
create or replace function public.username_of(account uuid) returns text
language sql stable security definer set search_path = '' as $$
  select left(u.email, -length('@diegosanchez17.github.io'))
  from auth.users u
  where u.id = account and u.email ~ '^[a-z0-9][a-z0-9_-]{2,19}@diegosanchez17\.github\.io$';
$$;

create or replace function public.send_friend_request(username text) returns text
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  other uuid;
  pair public.friendships;
begin
  if me is null then raise exception 'not signed in'; end if;
  if public.username_of(me) is null then return 'no_username'; end if;
  select u.id into other from auth.users u where u.email = lower(trim(username)) || '@diegosanchez17.github.io';
  if other is null or public.username_of(other) is null then return 'not_found'; end if;
  if other = me then return 'self'; end if;

  -- Two people asking each other at the same moment take turns here, so the second one finds the first request.
  perform pg_advisory_xact_lock(hashtextextended(least(me, other)::text || greatest(me, other)::text, 0));
  select f.* into pair from public.friendships f
    where (f.requester = me and f.addressee = other) or (f.requester = other and f.addressee = me);
  if found then
    if pair.status = 'accepted' or pair.requester = me then return 'already'; end if;
    update public.friendships f set status = 'accepted' where f.requester = other and f.addressee = me;
    return 'accepted';
  end if;

  if (select count(*) from public.friendships f where f.requester = me and f.status = 'pending') >= 30 then return 'limit'; end if;
  insert into public.friendships (requester, addressee) values (me, other);
  return 'sent';
end;
$$;

-- Usernames to suggest while one is typed: two letters at least and five results at most, so nobody gets the whole list
-- at once. Only the username comes out, never the id, the card or a real email, and only to someone who has one too.
create or replace function public.search_users(term text) returns table (username text)
language sql stable security definer set search_path = '' as $$
  select f.name
  from (select lower(trim(term)) as word) w
  cross join lateral (
    select u.id, left(u.email, -length('@diegosanchez17.github.io')) as name
    from auth.users u
    where u.email ~ '^[a-z0-9][a-z0-9_-]{2,19}@diegosanchez17\.github\.io$'
  ) f
  where w.word ~ '^[a-z0-9_-]{2,20}$'
    and public.username_of(auth.uid()) is not null
    and strpos(f.name, w.word) > 0
    and f.id <> auth.uid()
    and not exists (
      select 1 from public.friendships p
      where (p.requester = auth.uid() and p.addressee = f.id) or (p.requester = f.id and p.addressee = auth.uid())
    )
  order by strpos(f.name, w.word) > 1, f.name
  limit 5;
$$;

-- Only who received it answers; one that is gone, or already accepted, is left as it is.
create or replace function public.answer_friend_request(other uuid, accept boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  if accept then
    update public.friendships f set status = 'accepted' where f.requester = other and f.addressee = auth.uid() and f.status = 'pending';
  else
    delete from public.friendships f where f.requester = other and f.addressee = auth.uid() and f.status = 'pending';
  end if;
end;
$$;

-- Only who sent it cancels; one accepted in the meantime stays, since ending a friendship asks first.
create or replace function public.cancel_friend_request(other uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from public.friendships f where f.requester = auth.uid() and f.addressee = other and f.status = 'pending';
end;
$$;

-- Ends a friendship, from either side.
create or replace function public.remove_friendship(other uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from public.friendships f
    where (f.requester = auth.uid() and f.addressee = other) or (f.requester = other and f.addressee = auth.uid());
end;
$$;

-- Everyone tied to the person asking. The card comes only with an accepted friendship.
create or replace function public.list_friends() returns table (user_id uuid, username text, kind text, card jsonb)
language sql stable security definer set search_path = '' as $$
  select p.other, public.username_of(p.other), p.kind,
    case when c.user_id is not null then jsonb_build_object(
      'character', c."character", 'name', c.name, 'level', c.level, 'streak', c.streak, 'last_workout', c.last_workout) end
  from (
    select case when f.requester = auth.uid() then f.addressee else f.requester end as other,
      case when f.status = 'accepted' then 'friend' when f.requester = auth.uid() then 'sent' else 'received' end as kind
    from public.friendships f
    where auth.uid() in (f.requester, f.addressee)
  ) p
  left join public.cards c on c.user_id = p.other and p.kind = 'friend';
$$;

-- Supabase lets the API roles run every new function: only signed-in people get these, and nobody the helpers.
revoke execute on function public.touch_card(), public.username_of(uuid), public.send_friend_request(text), public.search_users(text),
  public.answer_friend_request(uuid, boolean), public.cancel_friend_request(uuid), public.remove_friendship(uuid), public.list_friends() from public, anon, authenticated;
grant execute on function public.send_friend_request(text), public.search_users(text), public.answer_friend_request(uuid, boolean),
  public.cancel_friend_request(uuid), public.remove_friendship(uuid), public.list_friends() to authenticated;
