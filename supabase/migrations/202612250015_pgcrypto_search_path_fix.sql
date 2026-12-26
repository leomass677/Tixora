create extension if not exists pgcrypto;

create or replace function public.tixora_random_bytes(p_count integer)
returns bytea
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
begin
  return gen_random_bytes(p_count);
end;
$$;

create or replace function public.tixora_sha256(p_data text)
returns text
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
begin
  return encode(digest(p_data, 'sha256'), 'hex');
end;
$$;

revoke execute on function public.tixora_random_bytes(integer) from public, anon;
grant execute on function public.tixora_random_bytes(integer) to authenticated, service_role;
revoke execute on function public.tixora_sha256(text) from public, anon;
grant execute on function public.tixora_sha256(text) to authenticated, service_role;

alter table public.orders
  alter column access_token set default encode(public.tixora_random_bytes(32), 'hex');

create or replace function public.issue_free_tickets(
  p_event_id uuid,
  p_tier_id uuid,
  p_quantity integer,
  p_buyer_name text,
  p_buyer_email text,
  p_buyer_phone text default '',
  p_buyer_gender text default null
)
returns table(order_id uuid, access_token text, qr_tokens text[])
language plpgsql
security definer
set search_path = public, extensions, pg_catalog
as $$
declare
  v_tier public.ticket_tiers%rowtype;
  v_order_id uuid;
  v_access_token text;
  v_raw_token text;
  v_tokens text[] := '{}';
  v_loop_index integer;
begin
  if p_quantity is null or p_quantity < 1 or p_quantity > 20 then
    raise exception 'Quantity must be between 1 and 20';
  end if;
  if coalesce(trim(p_buyer_name), '') = '' or coalesce(trim(p_buyer_email), '') = '' then
    raise exception 'Buyer name and email are required';
  end if;

  select * into v_tier
  from public.ticket_tiers
  where id = p_tier_id and event_id = p_event_id
  for update;

  if not found then
    raise exception 'Ticket tier not found';
  end if;
  if v_tier.price <> 0 then
    raise exception 'Free tickets are not available for this tier';
  end if;
  if v_tier.available_quantity < p_quantity then
    raise exception 'Not enough tickets available';
  end if;

  v_access_token := encode(public.tixora_random_bytes(32), 'hex');
  insert into public.orders (
    event_id, buyer_name, buyer_email, buyer_phone, buyer_gender,
    subtotal, service_fee, total, access_token, status, paid_at
  )
  values (
    p_event_id, trim(p_buyer_name), lower(trim(p_buyer_email)), trim(p_buyer_phone),
    p_buyer_gender, 0, 0, 0, v_access_token, 'paid', now()
  )
  returning id into v_order_id;

  insert into public.order_items (order_id, tier_id, quantity, unit_price)
  values (v_order_id, p_tier_id, p_quantity, 0);

  update public.ticket_tiers
  set available_quantity = available_quantity - p_quantity
  where id = p_tier_id;

  for v_loop_index in 1..p_quantity loop
    v_raw_token := encode(public.tixora_random_bytes(32), 'hex');
    insert into public.tickets (order_id, tier_id, qr_token_hash)
    values (v_order_id, p_tier_id, public.tixora_sha256(v_raw_token));
    v_tokens := array_append(v_tokens, v_raw_token);
  end loop;

  return query select v_order_id, v_access_token, v_tokens;
end;
$$;

grant execute on function public.issue_free_tickets(uuid, uuid, integer, text, text, text, text)
  to anon, authenticated, service_role;
