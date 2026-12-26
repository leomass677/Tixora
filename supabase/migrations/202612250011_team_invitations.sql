-- Persist organizer scanner assignments.

create or replace function public.invite_event_scanner(p_event_id uuid, p_email text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_profile_id uuid;
  v_org_id uuid;
begin
  select e.organization_id into v_org_id
  from public.events e
  where e.id = p_event_id;

  if v_org_id is null then
    raise exception 'Event not found';
  end if;

  if not exists (
    select 1
    from public.organizations o
    where o.id = v_org_id and o.owner_id = auth.uid()
  ) then
    raise exception 'Not authorized to manage this event';
  end if;

  select id into v_profile_id
  from public.profiles
  where lower(email) = lower(trim(p_email))
  limit 1;

  if v_profile_id is null then
    raise exception 'No registered account exists for this email';
  end if;

  insert into public.event_staff(event_id, profile_id)
  values(p_event_id, v_profile_id)
  on conflict do nothing;

  return v_profile_id;
end;
$$;

grant execute on function public.invite_event_scanner(uuid, text) to authenticated;

create or replace function public.get_event_team(p_event_id uuid)
returns table(profile_id uuid, full_name text, email text, role text)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org_id uuid;
begin
  select e.organization_id into v_org_id
  from public.events e
  where e.id = p_event_id;

  if not exists (
    select 1
    from public.organizations o
    where o.id = v_org_id and o.owner_id = auth.uid()
  ) then
    raise exception 'Not authorized';
  end if;

  return query
  select p.id, p.full_name, p.email, p.role
  from public.event_staff es
  join public.profiles p on p.id = es.profile_id
  where es.event_id = p_event_id;
end;
$$;

create or replace function public.remove_event_scanner(p_event_id uuid, p_profile_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  v_org_id uuid;
begin
  select e.organization_id into v_org_id
  from public.events e
  where e.id = p_event_id;

  if not exists (
    select 1
    from public.organizations o
    where o.id = v_org_id and o.owner_id = auth.uid()
  ) then
    raise exception 'Not authorized';
  end if;

  delete from public.event_staff
  where event_id = p_event_id and profile_id = p_profile_id;

  return true;
end;
$$;

grant execute on function public.get_event_team(uuid) to authenticated;
grant execute on function public.remove_event_scanner(uuid, uuid) to authenticated;
