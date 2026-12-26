
-- ===== 202612250002_security_and_stock.sql =====
alter table public.orders add column if not exists buyer_gender text;

create index if not exists events_organization_status_idx
on public.events (organization_id, status);
create index if not exists tickets_order_status_idx
on public.tickets (order_id, status);
create index if not exists ledger_organization_event_idx
on public.ledger_entries (organization_id, event_id);
create index if not exists webhook_events_processed_idx
on public.webhook_events (processed_at);

alter table public.publishing_payments enable row level security;
alter table public.refunds enable row level security;
alter table public.reports enable row level security;
alter table public.webhook_events enable row level security;
alter table public.admin_actions enable row level security;

drop policy if exists "organizers read own bank accounts" on public.bank_accounts;
create policy "organizers read own bank accounts"
on public.bank_accounts for select to authenticated
using (organization_id in (select id from public.organizations where owner_id = auth.uid()));

drop policy if exists "organizers manage own bank accounts" on public.bank_accounts;
create policy "organizers manage own bank accounts"
on public.bank_accounts for all to authenticated
using (organization_id in (select id from public.organizations where owner_id = auth.uid()))
with check (organization_id in (select id from public.organizations where owner_id = auth.uid()));

drop policy if exists "organizers read own ledger" on public.ledger_entries;
create policy "organizers read own ledger"
on public.ledger_entries for select to authenticated
using (organization_id in (select id from public.organizations where owner_id = auth.uid()));

drop policy if exists "organizers read own withdrawals" on public.withdrawals;
create policy "organizers read own withdrawals"
on public.withdrawals for select to authenticated
using (organization_id in (select id from public.organizations where owner_id = auth.uid()));

drop policy if exists "organizers read own publishing payments" on public.publishing_payments;
create policy "organizers read own publishing payments"
on public.publishing_payments for select to authenticated
using (event_id in (
  select e.id from public.events e
  join public.organizations o on o.id = e.organization_id
  where o.owner_id = auth.uid()
));

drop policy if exists "organizers read own refunds" on public.refunds;
create policy "organizers read own refunds"
on public.refunds for select to authenticated
using (order_id in (
  select o.id from public.orders o
  join public.events e on e.id = o.event_id
  join public.organizations org on org.id = e.organization_id
  where org.owner_id = auth.uid()
));

drop policy if exists "organizers read own reports" on public.reports;
create policy "organizers read own reports"
on public.reports for select to authenticated
using (event_id in (
  select e.id from public.events e
  join public.organizations org on org.id = e.organization_id
  where org.owner_id = auth.uid()
));

create or replace function public.check_in_ticket(p_qr_token_hash text, p_scanner_id uuid)
returns table(status text, ticket_id uuid)
language plpgsql security definer set search_path = public as $$
declare
  v_ticket public.tickets%rowtype;
begin
  select * into v_ticket
  from public.tickets
  where qr_token_hash = p_qr_token_hash
  for update;

  if not found then
    return query select 'not_found'::text, null::uuid;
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

-- ===== 202612250003_atomic_holds_refunds.sql =====
create table if not exists public.stock_holds (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  tier_id uuid not null references public.ticket_tiers(id) on delete cascade,
  quantity integer not null check (quantity > 0),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

alter table public.stock_holds enable row level security;

create index if not exists stock_holds_expiry_idx
on public.stock_holds (expires_at);

create or replace function public.create_stock_hold(
  p_event_id uuid,
  p_tier_id uuid,
  p_quantity integer
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_hold_id uuid;
  v_available integer;
begin
  if p_quantity <= 0 then
    raise exception 'Quantity must be positive';
  end if;

  select available_quantity - coalesce((
    select sum(h.quantity)
    from public.stock_holds h
    where h.tier_id = p_tier_id
      and h.expires_at > now()
  ), 0)
  into v_available
  from public.ticket_tiers
  where id = p_tier_id and event_id = p_event_id
  for update;

  if v_available is null then
    raise exception 'Tier not found';
  elsif v_available < p_quantity then
    raise exception 'Not enough tickets available';
  end if;

  insert into public.stock_holds (event_id, tier_id, quantity, expires_at)
  values (p_event_id, p_tier_id, p_quantity, now() + interval '10 minutes')
  returning id into v_hold_id;

  return v_hold_id;
end;
$$;

create or replace function public.release_expired_stock_holds()
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_count integer;
begin
  delete from public.stock_holds
  where expires_at <= now();
  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

-- ===== 202612250004_supabase_application.sql =====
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

-- ===== 202612250005_production_hardening.sql =====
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

-- ===== 202612250006_free_tickets_and_hardening.sql =====
-- Payment-free tickets, report submission, scanner access, and data isolation.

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
set search_path = public
as $$
declare
  v_tier public.ticket_tiers%rowtype;
  v_order_id uuid;
  v_access_token text;
  v_raw_token text;
  v_tokens text[] := '{}';
  v_loop_index integer;
begin
  if p_quantity is null or p_quantity < 1 then
    raise exception 'Quantity must be at least one';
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

  v_access_token := encode(gen_random_bytes(32), 'hex');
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
    v_raw_token := encode(gen_random_bytes(32), 'hex');
    insert into public.tickets (order_id, tier_id, qr_token_hash)
    values (v_order_id, p_tier_id, encode(digest(v_raw_token, 'sha256'), 'hex'));
    v_tokens := array_append(v_tokens, v_raw_token);
  end loop;

  return query select v_order_id, v_access_token, v_tokens;
end;
$$;

grant execute on function public.issue_free_tickets(uuid, uuid, integer, text, text, text, text)
  to anon, authenticated, service_role;

drop policy if exists "public inserts reports" on public.reports;
create policy "public inserts reports"
on public.reports for insert to anon, authenticated
with check (event_id is not null and length(trim(reason)) > 0);


drop policy if exists "organizers read own event staff" on public.event_staff;
create policy "organizers read own event staff"
on public.event_staff for select to authenticated
using (
  event_id in (
    select e.id
    from public.events e
    join public.organizations o on o.id = e.organization_id
    where o.owner_id = auth.uid()
  )
);

drop policy if exists "organizers manage own event staff" on public.event_staff;
create policy "organizers manage own event staff"
on public.event_staff for all to authenticated
using (
  event_id in (
    select e.id
    from public.events e
    join public.organizations o on o.id = e.organization_id
    where o.owner_id = auth.uid()
  )
)
with check (
  event_id in (
    select e.id
    from public.events e
    join public.organizations o on o.id = e.organization_id
    where o.owner_id = auth.uid()
  )
);

drop policy if exists "organizers read own orders" on public.orders;
create policy "organizers read own orders"
on public.orders for select to authenticated
using (
  event_id in (
    select e.id
    from public.events e
    join public.organizations o on o.id = e.organization_id
    where o.owner_id = auth.uid()
  )
);

drop policy if exists "organizers read own tickets" on public.tickets;
create policy "organizers read own tickets"
on public.tickets for select to authenticated
using (
  order_id in (
    select o.id
    from public.orders o
    join public.events e on e.id = o.event_id
    join public.organizations org on org.id = e.organization_id
    where org.owner_id = auth.uid()
  )
);

-- ===== 202612250007_profile_identity.sql =====
alter table public.profiles
  add column if not exists gender text,
  add column if not exists phone_verified boolean not null default false;

update public.profiles
set phone_verified = false
where phone_verified is null;

create or replace function public.sync_profile_identity()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (
    id,
    full_name,
    email,
    phone,
    gender,
    phone_verified,
    role
  )
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'phone', null),
    coalesce(new.raw_user_meta_data->>'gender', null),
    false,
    'organizer'
  )
  on conflict (id) do update
  set
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    email = excluded.email,
    phone = coalesce(excluded.phone, public.profiles.phone),
    gender = coalesce(excluded.gender, public.profiles.gender);

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert or update of raw_user_meta_data, email on auth.users
for each row execute function public.sync_profile_identity();

-- ===== 202612250008_admin_hardening.sql =====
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

-- ===== 202612250009_profile_role_access.sql =====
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

-- ===== 202612250010_free_checkout_and_scan.sql =====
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

-- ===== 202612250011_team_invitations.sql =====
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

-- ===== 202612250012_ticket_recovery.sql =====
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

-- ===== 202612250013_profile_privilege_hardening.sql =====
-- Prevent ordinary users from granting themselves elevated roles or suspended state.

create or replace function public.protect_profile_privileges()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    if new.role is distinct from old.role then
      raise exception 'Only administrators can change profile roles';
    end if;
    if new.suspended is distinct from old.suspended
      or new.suspended_at is distinct from old.suspended_at
      or new.suspension_reason is distinct from old.suspension_reason
    then
      raise exception 'Only administrators can change suspension state';
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists protect_profile_privileges on public.profiles;
create trigger protect_profile_privileges
before update on public.profiles
for each row execute function public.protect_profile_privileges();

-- ===== 202612250014_rls_recursion_hardening.sql =====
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

