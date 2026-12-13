-- MONEY TREE Investor Portal
-- Run this entire script in Supabase > SQL Editor.
-- Admin role is assigned only to the email configured below.
-- Investor accounts must be created/invited in Supabase Authentication.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  role text not null default 'investor' check (role in ('admin','investor')),
  created_at timestamptz not null default now()
);

create table if not exists public.investments (
  id uuid primary key default gen_random_uuid(),
  investor_id uuid not null references public.profiles(id) on delete cascade,
  capital numeric(12,2) not null check (capital >= 0),
  return_rate numeric(7,3) not null default 0 check (return_rate >= 0),
  term_days integer not null check (term_days > 0),
  start_date date not null,
  status text not null default 'active',
  created_at timestamptz not null default now()
);

create table if not exists public.daily_updates (
  id uuid primary key default gen_random_uuid(),
  investment_id uuid not null references public.investments(id) on delete cascade,
  day_number integer not null check (day_number > 0),
  update_date date not null,
  amount numeric(12,2) not null default 0 check (amount >= 0),
  memo text,
  created_at timestamptz not null default now(),
  unique(investment_id, day_number)
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, role)
  values (
    new.id,
    new.email,
    case when lower(new.email) = 'vajerriluz@gmail.com' then 'admin' else 'investor' end
  )
  on conflict (id) do update set email = excluded.email;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Backfill profiles for users who already exist.
insert into public.profiles (id, email, role)
select id, email,
  case when lower(email) = 'vajerriluz@gmail.com' then 'admin' else 'investor' end
from auth.users
on conflict (id) do update set
  email = excluded.email,
  role = case when lower(excluded.email) = 'vajerriluz@gmail.com' then 'admin' else public.profiles.role end;

alter table public.profiles enable row level security;
alter table public.investments enable row level security;
alter table public.daily_updates enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = (select auth.uid()) and p.role = 'admin'
  );
$$;

drop policy if exists "profiles select self or admin" on public.profiles;
create policy "profiles select self or admin" on public.profiles
for select to authenticated
using (id = (select auth.uid()) or public.is_admin());

drop policy if exists "admin manage profiles" on public.profiles;
create policy "admin manage profiles" on public.profiles
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "investor sees own investments or admin sees all" on public.investments;
create policy "investor sees own investments or admin sees all" on public.investments
for select to authenticated
using (investor_id = (select auth.uid()) or public.is_admin());

drop policy if exists "admin manages investments" on public.investments;
create policy "admin manages investments" on public.investments
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "investor sees own daily updates or admin sees all" on public.daily_updates;
create policy "investor sees own daily updates or admin sees all" on public.daily_updates
for select to authenticated
using (
  public.is_admin() or exists (
    select 1 from public.investments i
    where i.id = daily_updates.investment_id
      and i.investor_id = (select auth.uid())
  )
);

drop policy if exists "admin manages daily updates" on public.daily_updates;
create policy "admin manages daily updates" on public.daily_updates
for all to authenticated
using (public.is_admin())
with check (public.is_admin());

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.profiles to authenticated;
grant select, insert, update, delete on public.investments to authenticated;
grant select, insert, update, delete on public.daily_updates to authenticated;
