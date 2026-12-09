-- Cadence database setup. Safe to run more than once.
create table if not exists public.profiles(
  id uuid primary key references auth.users on delete cascade,
  username text unique not null,
  display_name text default '',
  settings jsonb default '{}'::jsonb,
  created_at timestamptz default now());
create table if not exists public.collections(
  id uuid primary key default gen_random_uuid(),
  owner uuid not null references public.profiles(id) on delete cascade,
  name text not null, created_at timestamptz default now());
create table if not exists public.collection_items(
  id uuid primary key default gen_random_uuid(),
  collection_id uuid not null references public.collections(id) on delete cascade,
  track_id text not null, track jsonb not null, added_at timestamptz default now(),
  unique(collection_id, track_id));
create table if not exists public.fusion_requests(
  id uuid primary key default gen_random_uuid(),
  from_id uuid not null references public.profiles(id) on delete cascade,
  to_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted','declined')),
  created_at timestamptz default now(),
  unique(from_id, to_id), check (from_id <> to_id));

create or replace function public.handle_new_user() returns trigger language plpgsql security definer set search_path = public as $$
declare base text; n text;
begin
  base := lower(regexp_replace(coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1)), '[^a-zA-Z0-9_]', '', 'g'));
  if base = '' then base := 'user'; end if;
  n := base;
  while exists (select 1 from public.profiles where username = n) loop n := base || floor(random()*9000+1000)::int; end loop;
  insert into public.profiles(id, username) values (new.id, n) on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user on auth.users;
create trigger on_auth_user after insert on auth.users for each row execute function public.handle_new_user();

-- Give profiles to accounts created before this script ran
insert into public.profiles(id, username)
select u.id, lower(regexp_replace(coalesce(u.raw_user_meta_data->>'username', split_part(u.email,'@',1)), '[^a-zA-Z0-9_]', '', 'g')) || substr(u.id::text, 1, 4)
from auth.users u where not exists (select 1 from public.profiles p where p.id = u.id) on conflict do nothing;

alter table public.profiles enable row level security;
alter table public.collections enable row level security;
alter table public.collection_items enable row level security;
alter table public.fusion_requests enable row level security;

drop policy if exists "profiles read" on public.profiles;
create policy "profiles read" on public.profiles for select to authenticated using (true);
drop policy if exists "profiles insert own" on public.profiles;
create policy "profiles insert own" on public.profiles for insert to authenticated with check (id = auth.uid());
drop policy if exists "profiles update own" on public.profiles;
create policy "profiles update own" on public.profiles for update to authenticated using (id = auth.uid()) with check (id = auth.uid());
drop policy if exists "collections own" on public.collections;
create policy "collections own" on public.collections for all to authenticated using (owner = auth.uid()) with check (owner = auth.uid());
drop policy if exists "items own" on public.collection_items;
create policy "items own" on public.collection_items for all to authenticated
  using (exists (select 1 from public.collections c where c.id = collection_id and c.owner = auth.uid()))
  with check (exists (select 1 from public.collections c where c.id = collection_id and c.owner = auth.uid()));
drop policy if exists "req read" on public.fusion_requests;
create policy "req read" on public.fusion_requests for select to authenticated using (from_id = auth.uid() or to_id = auth.uid());
drop policy if exists "req send" on public.fusion_requests;
create policy "req send" on public.fusion_requests for insert to authenticated with check (from_id = auth.uid());
drop policy if exists "req answer" on public.fusion_requests;
create policy "req answer" on public.fusion_requests for update to authenticated using (to_id = auth.uid());
drop policy if exists "req delete" on public.fusion_requests;
create policy "req delete" on public.fusion_requests for delete to authenticated using (from_id = auth.uid() or to_id = auth.uid());

grant usage on schema public to anon, authenticated;
grant all on all tables in schema public to authenticated;
notify pgrst, 'reload schema';
