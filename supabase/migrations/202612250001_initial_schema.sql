create extension if not exists pgcrypto;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  phone_verified boolean not null default false,
  role text not null default 'organizer' check (role in ('organizer','scanner','admin')),
  created_at timestamptz not null default now()
);

create table public.organizations (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.profiles(id),
  name text not null,
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected')),
  created_at timestamptz not null default now()
);

create table public.bank_accounts (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  bank_code text not null,
  account_number text not null,
  account_name text not null,
  recipient_code text,
  changed_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table public.events (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  slug text unique not null,
  title text not null,
  description text not null default '',
  category text not null,
  venue text not null,
  city text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  banner_url text,
  status text not null default 'draft' check (status in ('draft','pending_review','published','suspended','cancelled','completed')),
  created_at timestamptz not null default now()
);

create table public.event_staff (
  event_id uuid not null references public.events(id) on delete cascade,
  profile_id uuid not null references public.profiles(id) on delete cascade,
  primary key (event_id, profile_id)
);

create table public.publishing_payments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id),
  amount integer not null,
  reference text unique not null,
  status text not null default 'pending'
);

create table public.ticket_tiers (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  price integer not null check (price >= 0),
  total_quantity integer not null check (total_quantity >= 0),
  available_quantity integer not null check (available_quantity >= 0)
);

create table public.orders (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id),
  buyer_name text not null,
  buyer_email text not null,
  buyer_phone text not null,
  subtotal integer not null,
  service_fee integer not null,
  total integer not null,
  reference text unique,
  access_token text unique not null default encode(gen_random_bytes(32), 'hex'),
  status text not null default 'pending' check (status in ('pending','paid','cancelled','expired','refunded')),
  expires_at timestamptz not null default (now() + interval '10 minutes'),
  created_at timestamptz not null default now()
);

create table public.order_items (
  order_id uuid not null references public.orders(id) on delete cascade,
  tier_id uuid not null references public.ticket_tiers(id),
  quantity integer not null check (quantity > 0),
  unit_price integer not null,
  primary key (order_id, tier_id)
);

create table public.tickets (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id),
  tier_id uuid not null references public.ticket_tiers(id),
  qr_token_hash text unique not null,
  checked_in_at timestamptz,
  checked_in_by uuid references public.profiles(id),
  status text not null default 'valid' check (status in ('valid','checked_in','cancelled'))
);

create table public.ledger_entries (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  event_id uuid not null references public.events(id),
  type text not null,
  amount integer not null,
  order_id uuid references public.orders(id),
  withdrawal_id uuid,
  created_at timestamptz not null default now()
);

create table public.withdrawals (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id),
  amount integer not null check (amount > 0),
  transfer_reference text unique,
  status text not null default 'pending' check (status in ('pending','paid','failed')),
  created_at timestamptz not null default now()
);

create table public.refunds (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id),
  amount integer not null,
  status text not null default 'pending' check (status in ('pending','processing','paid','failed')),
  attempts integer not null default 0,
  last_error text,
  created_at timestamptz not null default now()
);

create table public.reports (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id),
  reason text not null,
  status text not null default 'open' check (status in ('open','reviewing','resolved','dismissed')),
  buyer_email text,
  reference text,
  created_at timestamptz not null default now()
);

create table public.webhook_events (
  id uuid primary key default gen_random_uuid(),
  event_key text unique not null,
  payload jsonb not null,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);

create table public.admin_actions (
  id uuid primary key default gen_random_uuid(),
  admin_id uuid not null references public.profiles(id),
  action text not null,
  target_type text not null,
  target_id uuid not null,
  metadata jsonb not null default '{}',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.organizations enable row level security;
alter table public.bank_accounts enable row level security;
alter table public.events enable row level security;
alter table public.event_staff enable row level security;
alter table public.ticket_tiers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.tickets enable row level security;
alter table public.ledger_entries enable row level security;
alter table public.withdrawals enable row level security;

create policy "organizers read their organizations"
on public.organizations for select to authenticated
using (owner_id = auth.uid());

create policy "organizers manage their organizations"
on public.organizations for all to authenticated
using (owner_id = auth.uid()) with check (owner_id = auth.uid());

create policy "organizers read their events"
on public.events for select to authenticated
using (organization_id in (select id from public.organizations where owner_id = auth.uid()));

create policy "organizers manage their events"
on public.events for all to authenticated
using (organization_id in (select id from public.organizations where owner_id = auth.uid()))
with check (organization_id in (select id from public.organizations where owner_id = auth.uid()));

create policy "public reads published events"
on public.events for select to anon
using (status = 'published');

create policy "public reads published ticket tiers"
on public.ticket_tiers for select to anon
using (event_id in (select id from public.events where status = 'published'));

create policy "scanner reads assigned event"
on public.events for select to authenticated
using (id in (select event_id from public.event_staff where profile_id = auth.uid()));

create or replace function public.handle_new_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), coalesce(new.email,''));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users for each row execute function public.handle_new_profile();
