-- Free checkout persistence and event-scoped atomic scanning.

alter table public.orders
  add column if not exists cancelled_at timestamptz;

alter table public.tickets
  add column if not exists cancelled_at timestamptz;

create index if not exists orders_event_status_idx
  on public.orders(event_id, status);
create index if not exists tickets_status_checked_idx
  on public.tickets(status, checked_in_at);
create index if not exists order_items_tier_idx
  on public.order_items(tier_id);

create or replace function public.check_in_ticket(p_qr_token_hash text, p_scanner_id uuid, p_event_id uuid default null)
returns table(status text, ticket_id uuid)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_ticket public.tickets%rowtype;
  v_order public.orders%rowtype;
begin
  select * into v_ticket
  from public.tickets
  where qr_token_hash = p_qr_token_hash
  for update;

  if not found then
    return query select 'not_found'::text, null::uuid;
  end if;

  select * into v_order
  from public.orders
  where id = v_ticket.order_id;

  if not exists (
    select 1
    from public.event_staff es
    join public.profiles p on p.id = es.profile_id
    where es.profile_id = p_scanner_id
      and es.event_id = v_order.event_id
  ) and not exists (
    select 1
    from public.profiles p
    where p.id = p_scanner_id
      and p.role = 'admin'
  ) then
    return query select 'unauthorized'::text, v_ticket.id;
  elsif p_event_id is not null and v_order.event_id <> p_event_id then
    return query select 'wrong_event'::text, v_ticket.id;
  elsif v_ticket.status = 'checked_in' then
    return query select 'already_checked_in'::text, v_ticket.id;
  elsif v_ticket.status <> 'valid' then
    return query select 'invalid'::text, v_ticket.id;
  end if;

  update public.tickets
  set status = 'checked_in',
      checked_in_at = now(),
      checked_in_by = p_scanner_id
  where id = v_ticket.id;

  return query select 'checked_in'::text, v_ticket.id;
end;
$$;

grant execute on function public.check_in_ticket(text, uuid, uuid) to authenticated, service_role;
