-- Allow authenticated users to read their own profile, which the
-- dashboard, scanner, and admin layouts use for role checks.

alter table public.profiles enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

drop policy if exists "users read own profile" on public.profiles;
create policy "users read own profile"
on public.profiles for select to authenticated
using (id = auth.uid());

drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile"
on public.profiles for update to authenticated
using (id = auth.uid())
with check (id = auth.uid());

drop policy if exists "admins read all profiles" on public.profiles;
create policy "admins read all profiles"
on public.profiles for select to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists "admins update profiles" on public.profiles;
create policy "admins update profiles"
on public.profiles for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "admins read all events" on public.events;
create policy "admins read all events"
on public.events for select to authenticated
using (public.is_admin());

drop policy if exists "admins manage events" on public.events;
create policy "admins manage events"
on public.events for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "admins read reports" on public.reports;
create policy "admins read reports"
on public.reports for select to authenticated
using (public.is_admin());

drop policy if exists "admins manage reports" on public.reports;
create policy "admins manage reports"
on public.reports for update to authenticated
using (public.is_admin())
with check (public.is_admin());

drop policy if exists "admins read audit" on public.admin_actions;
create policy "admins read audit"
on public.admin_actions for select to authenticated
using (public.is_admin());

drop policy if exists "admins insert audit" on public.admin_actions;
create policy "admins insert audit"
on public.admin_actions for insert to authenticated
with check (
  admin_id = auth.uid()
  and public.is_admin()
);
