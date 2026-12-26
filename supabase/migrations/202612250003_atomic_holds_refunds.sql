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
