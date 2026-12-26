-- Core application data and idempotent payment functions.

alter table public.orders
  add column if not exists buyer_gender text,
  add column if not exists paid_at timestamptz,
  add column if not exists cancelled_at timestamptz;

alter table public.events
  add column if not exists cancellation_reason text,
  add column if not exists cancelled_at timestamptz;

alter table public.withdrawals
  add column if not exists requested_by uuid references public.profiles(id),
  add column if not exists bank_account_id uuid references public.bank_accounts(id),
  add column if not exists failed_reason text,
  add column if not exists paid_at timestamptz;

alter table public.refunds
  add column if not exists paystack_reference text,
  add column if not exists paid_at timestamptz,
  add column if not exists updated_at timestamptz not null default now();

create or replace function public.create_checkout_order(
  p_event_id uuid,
  p_tier_id uuid,
  p_quantity integer,
  p_buyer_name text,
  p_buyer_email text,
  p_buyer_phone text,
  p_buyer_gender text default null
)
returns table(order_id uuid, hold_id uuid, subtotal integer, service_fee integer, total integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order_id uuid;
  v_hold_id uuid;
  v_tier public.ticket_tiers%rowtype;
  v_subtotal integer;
  v_service_fee integer;
  v_total integer;
  v_reference text;
begin
  if p_quantity is null or p_quantity < 1 then
    raise exception 'Quantity must be at least one';
  end if;

  select * into v_tier
  from public.ticket_tiers
  where id = p_tier_id and event_id = p_event_id
  for update;

  if not found then
    raise exception 'Ticket tier not found';
  end if;

  v_hold_id := public.create_stock_hold(p_event_id, p_tier_id, p_quantity);
  v_subtotal := v_tier.price * p_quantity;

  if v_subtotal = 0 then
    v_service_fee := 0;
  else
    v_service_fee := least(200000, ((v_subtotal * 15 + 500) / 1000) + 100);
  end if;

  v_total := v_subtotal + v_service_fee;
  v_reference := 'TIX-' || replace(gen_random_uuid()::text, '-', '');

  insert into public.orders (
    event_id, buyer_name, buyer_email, buyer_phone, buyer_gender,
    subtotal, service_fee, total, reference, status
  )
  values (
    p_event_id, p_buyer_name, lower(trim(p_buyer_email)), p_buyer_phone, p_buyer_gender,
    v_subtotal, v_service_fee, v_total, v_reference, 'pending'
  )
  returning id into v_order_id;

  insert into public.order_items (order_id, tier_id, quantity, unit_price)
  values (v_order_id, p_tier_id, p_quantity, v_tier.price);

  return query
  select v_order_id, v_hold_id, v_subtotal, v_service_fee, v_total;
end;
$$;

create or replace function public.process_paid_order(
  p_event_key text,
  p_payload jsonb,
  p_reference text,
  p_amount integer,
  p_currency text
)
returns table(order_id uuid, tickets_created integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order public.orders%rowtype;
  v_tier_item public.order_items%rowtype;
  v_created integer := 0;
  v_loop_index integer;
  v_existing text;
  v_org_id uuid;
  v_raw_token text;
  v_hash text;
begin
  if p_currency <> 'NGN' then
    raise exception 'Currency must be NGN';
  end if;

  select event_key into v_existing
  from public.webhook_events
  where event_key = p_event_key
  for update;

  if found then
    select id into v_order
    from public.orders
    where reference = p_reference;
    return query select v_order.id, 0;
    return;
  end if;

  insert into public.webhook_events (event_key, payload, processed_at)
  values (p_event_key, p_payload, now());

  select * into v_order
  from public.orders
  where reference = p_reference or id::text = p_reference
  for update;

  if not found then
    raise exception 'Order reference not found';
  end if;

  if p_amount <> v_order.total then
    raise exception 'Paid amount does not match order total';
  end if;

  if v_order.status = 'paid' then
    return query select v_order.id, 0;
    return;
  end if;

  update public.orders
  set status = 'paid', paid_at = now()
  where id = v_order.id;

  for v_tier_item in
    select * from public.order_items where order_id = v_order.id
  loop
    for v_loop_index in 1..v_tier_item.quantity loop
      v_raw_token := encode(gen_random_bytes(32), 'hex');
      v_hash := encode(digest(v_raw_token, 'sha256'), 'hex');
      insert into public.tickets (order_id, tier_id, qr_token_hash)
      values (v_order.id, v_tier_item.tier_id, v_hash);
      v_created := v_created + 1;
    end loop;
  end loop;

  select organization_id into v_org_id
  from public.events
  where id = v_order.event_id;

  insert into public.ledger_entries (
    organization_id, event_id, type, amount, order_id
  )
  values (v_org_id, v_order.event_id, 'sale', v_order.subtotal, v_order.id);

  insert into public.ledger_entries (
    organization_id, event_id, type, amount, order_id
  )
  values (v_org_id, v_order.event_id, 'commission', (v_order.subtotal * 5 + 50) / 100, v_order.id);

  return query select v_order.id, v_created;
end;
$$;

create or replace function public.cancel_event_refunds(
  p_event_id uuid,
  p_cancellation_reason text default null
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_order record;
  v_count integer := 0;
begin
  update public.events
  set status = 'cancelled',
      cancellation_reason = p_cancellation_reason,
      cancelled_at = now()
  where id = p_event_id;

  for v_order in
    select * from public.orders
    where event_id = p_event_id and status = 'paid'
    for update
  loop
    insert into public.refunds (order_id, amount, status)
    values (v_order.id, v_order.total, 'pending')
    on conflict do nothing;

    update public.orders
    set status = 'cancelled', cancelled_at = now()
    where id = v_order.id;

    v_count := v_count + 1;
  end loop;

  return v_count;
end;
$$;

grant execute on function public.create_checkout_order(uuid, uuid, integer, text, text, text, text) to anon, authenticated, service_role;
grant execute on function public.process_paid_order(text, jsonb, text, integer, text) to service_role;
grant execute on function public.cancel_event_refunds(uuid, text) to authenticated, service_role;
