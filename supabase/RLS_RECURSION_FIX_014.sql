-- Stabilize role and ownership checks without RLS policy recursion.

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
      and coalesce(suspended, false) = false
  );
$$;

create or replace function public.owns_organization(p_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.organizations
    where id = p_organization_id
      and owner_id = auth.uid()
  );
$$;

create or replace function public.owns_event(p_event_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.events e
    join public.organizations o on o.id = e.organization_id
    where e.id = p_event_id
      and o.owner_id = auth.uid()
  );
$$;

revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;
revoke execute on function public.owns_organization(uuid) from public, anon;
grant execute on function public.owns_organization(uuid) to authenticated;
revoke execute on function public.owns_event(uuid) from public, anon;
grant execute on function public.owns_event(uuid) to authenticated;

-- Profiles
drop policy if exists "users read own profile" on public.profiles;
create policy "users read own profile"
on public.profiles for select to authenticated
using (id = auth.uid() or public.is_admin());

drop policy if exists "users update own profile" on public.profiles;
create policy "users update own profile"
on public.profiles for update to authenticated
using (id = auth.uid() or public.is_admin())
with check (id = auth.uid() or public.is_admin());

-- Organizations
drop policy if exists "organizers read their organizations" on public.organizations;
drop policy if exists "organizers manage their organizations" on public.organizations;
create policy "owners read organizations"
on public.organizations for select to authenticated
using (owner_id = auth.uid() or public.is_admin());

create policy "owners insert organizations"
on public.organizations for insert to authenticated
with check (owner_id = auth.uid());

create policy "owners update organizations"
on public.organizations for update to authenticated
using (owner_id = auth.uid() or public.is_admin())
with check (owner_id = auth.uid() or public.is_admin());

-- Events
drop policy if exists "organizers read their events" on public.events;
drop policy if exists "organizers manage their events" on public.events;
drop policy if exists "public reads published events" on public.events;
drop policy if exists "scanner reads assigned event" on public.events;
drop policy if exists "admins read all events" on public.events;
drop policy if exists "admins manage events" on public.events;

create policy "public reads published events"
on public.events for select to anon
using (status = 'published');

create policy "authenticated reads visible events"
on public.events for select to authenticated
using (
  status = 'published'
  or public.owns_event(id)
  or public.is_admin()
);

create policy "owners manage events"
on public.events for all to authenticated
using (public.owns_event(id) or public.is_admin())
with check (
  public.owns_organization(organization_id)
  or public.is_admin()
);

-- Ticket tiers
drop policy if exists "public reads published ticket tiers" on public.ticket_tiers;
create policy "public reads published ticket tiers"
on public.ticket_tiers for select to anon
using (
  exists (
    select 1
    from public.events e
    where e.id = event_id
      and e.status = 'published'
  )
);

drop policy if exists "organizers manage ticket tiers" on public.ticket_tiers;
create policy "organizers manage ticket tiers"
on public.ticket_tiers for all to authenticated
using (public.owns_event(event_id) or public.is_admin())
with check (public.owns_event(event_id) or public.is_admin());
