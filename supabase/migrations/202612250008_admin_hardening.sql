alter table public.profiles
  add column if not exists suspended boolean not null default false,
  add column if not exists suspended_at timestamptz,
  add column if not exists suspension_reason text;

alter table public.events
  add column if not exists suspended_at timestamptz,
  add column if not exists suspension_reason text;

create index if not exists profiles_role_suspended_idx
  on public.profiles(role, suspended);
create index if not exists admin_actions_created_idx
  on public.admin_actions(created_at desc);
create index if not exists reports_status_created_idx
  on public.reports(status, created_at desc);

drop policy if exists "admins read all profiles" on public.profiles;
create policy "admins read all profiles"
on public.profiles for select to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "admins update profiles" on public.profiles;
create policy "admins update profiles"
on public.profiles for update to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "admins read all events" on public.events;
create policy "admins read all events"
on public.events for select to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "admins manage events" on public.events;
create policy "admins manage events"
on public.events for update to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "admins read reports" on public.reports;
create policy "admins read reports"
on public.reports for select to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "admins manage reports" on public.reports;
create policy "admins manage reports"
on public.reports for update to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'))
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "admins read audit" on public.admin_actions;
create policy "admins read audit"
on public.admin_actions for select to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin'));

drop policy if exists "admins insert audit" on public.admin_actions;
create policy "admins insert audit"
on public.admin_actions for insert to authenticated
with check (
  admin_id = auth.uid()
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'admin')
);
