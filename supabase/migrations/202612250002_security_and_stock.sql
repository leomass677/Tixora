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
