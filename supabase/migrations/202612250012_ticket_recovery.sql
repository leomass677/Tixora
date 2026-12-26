-- Private ticket lookup and generic free-ticket recovery.

create or replace function public.get_free_ticket(p_access_token text)
returns table(
  order_id uuid,
  event_id uuid,
  event_title text,
  buyer_name text,
  buyer_email text,
  quantity integer,
  access_token text,
  qr_tokens text[]
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_event public.events%rowtype;
  v_quantity integer;
begin
  select * into v_order
  from public.orders
  where orders.access_token = p_access_token;

  if not found then
    return;
  end if;

  select * into v_event
  from public.events
  where id = v_order.event_id;

  select coalesce(sum(order_items.quantity), 0)
  into v_quantity
  from public.order_items
  where order_items.order_id = v_order.id;

  return query
  select v_order.id,
         v_order.event_id,
         v_event.title,
         v_order.buyer_name,
         v_order.buyer_email,
         v_quantity,
         v_order.access_token,
         array[]::text[];
end;
$$;

create or replace function public.recover_free_tickets(p_email text)
returns table(access_token text)
language plpgsql
security definer
set search_path = public
as $$
begin
  return query
  select o.access_token
  from public.orders o
  where lower(o.buyer_email) = lower(trim(p_email))
    and o.status = 'paid'
  order by o.created_at desc
  limit 10;
end;
$$;

revoke execute on function public.get_free_ticket(text) from public, anon;
revoke execute on function public.recover_free_tickets(text) from public, anon;
grant execute on function public.get_free_ticket(text) to anon, authenticated, service_role;
grant execute on function public.recover_free_tickets(text) to anon, authenticated, service_role;
