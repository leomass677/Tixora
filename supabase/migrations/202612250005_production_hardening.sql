-- Production hardening for stock, idempotency, refunds, ledger, and RLS.

create table if not exists public.stock_holds (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  tier_id uuid not null references public.ticket_tiers(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.stock_holds
  add column if not exists order_id uuid references public.orders(id) on delete set null;

create index if not exists stock_holds_order_idx
  on public.stock_holds(order_id);

create unique index if not exists refunds_one_active_per_order_idx
  on public.refunds(order_id)
  where status in ('pending', 'processing');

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
  where id = p_tier_id
    and event_id = p_event_id
  for update;

  if not found then
    raise exception 'Ticket tier not found';
  end if;

  v_hold_id := public.create_stock_hold(p_event_id, p_tier_id, p_quantity);
  v_subtotal := v_tier.price * p_quantity;
  v_service_fee := case
    when v_subtotal = 0 then 0
    else least(200000, ((v_subtotal * 15 + 500) / 1000) + 100)
  end;
  v_total := v_subtotal + v_service_fee;
  v_reference := 'TIX-' || replace(gen_random_uuid()::text, '-', '');

  insert into public.orders (
    event_id, buyer_name, buyer_email, buyer_phone, buyer_gender,
    subtotal, service_fee, total, reference, status
  )
  values (
    p_event_id,
    p_buyer_name,
    lower(trim(p_buyer_email)),
    p_buyer_phone,
    p_buyer_gender,
    v_subtotal,
    v_service_fee,
    v_total,
    v_reference,
    'pending'
  )
  returning id into v_order_id;

  insert into public.order_items (order_id, tier_id, quantity, unit_price)
  values (v_order_id, p_tier_id, p_quantity, v_tier.price);

  update public.stock_holds
  set order_id = v_order_id
  where id = v_hold_id;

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
  v_item public.order_items%rowtype;
  v_org_id uuid;
  v_raw_token text;
  v_hash text;
  v_created integer := 0;
  v_loop_index integer;
  v_commission integer;
begin
  if p_currency <> 'NGN' then
    raise exception 'Currency must be NGN';
  end if;

  if exists (
    select 1
    from public.webhook_events
    where event_key = p_event_key
  ) then
    select id into v_order
    from public.orders
    where reference = p_reference or id::text = p_reference;

    return query select v_order.id, 0;
    return;
  end if;

  insert into public.webhook_events (event_key, payload, processed_at)
  values (p_event_key, p_payload, now())
  on conflict (event_key) do nothing;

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

  for v_item in
    select * from public.order_items where order_id = v_order.id
  loop
    update public.ticket_tiers
    set available_quantity = available_quantity - v_item.quantity
    where id = v_item.tier_id
      and available_quantity >= v_item.quantity;

    if not found then
      raise exception 'Ticket stock changed before payment';
    end if;

    for v_loop_index in 1..v_item.quantity loop
      v_raw_token := encode(gen_random_bytes(32), 'hex');
      v_hash := encode(digest(v_raw_token, 'sha256'), 'hex');

      insert into public.tickets (order_id, tier_id, qr_token_hash)
      values (v_order.id, v_item.tier_id, v_hash);

      v_created := v_created + 1;
    end loop;
  end loop;

  delete from public.stock_holds
  where order_id = v_order.id;

  select organization_id into v_org_id
  from public.events
  where id = v_order.event_id;

  v_commission := case
    when v_order.subtotal = 0 then 0
    else (v_order.subtotal * 5 + 50) / 100
  end;

  insert into public.ledger_entries (
    organization_id, event_id, type, amount, order_id
  )
  values (v_org_id, v_order.event_id, 'sale', v_order.subtotal, v_order.id);

  insert into public.ledger_entries (
    organization_id, event_id, type, amount, order_id
  )
  values (v_org_id, v_order.event_id, 'commission', v_commission, v_order.id);

  insert into public.ledger_entries (
    organization_id, event_id, type, amount, order_id
  )
  values (
    v_org_id,
    v_order.event_id,
    'organizer_share',
    v_order.subtotal - v_commission,
    v_order.id
  );

  if v_order.service_fee > 0 then
    insert into public.ledger_entries (
      organization_id, event_id, type, amount, order_id
    )
    values (
      v_org_id,
      v_order.event_id,
      'buyer_service_fee',
      v_order.service_fee,
      v_order.id
    );
  end if;

  return query select v_order.id, v_created;
end;
$$;

grant execute on function public.create_checkout_order(uuid, uuid, integer, text, text, text, text)
  to anon, authenticated, service_role;
grant execute on function public.process_paid_order(text, jsonb, text, integer, text)
  to service_role;
