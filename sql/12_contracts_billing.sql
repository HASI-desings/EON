-- 12 · Contracts + billing: what each company owes EON, and the admin's "received" button.
-- Run after 11_platforms_readiness.sql.
--
-- A signed contract sets a company's registration fee (after discount), monthly fee and due day.
-- billing_charges is the ledger: one row per registration / month / month of platform fees.
-- Rows are created lazily (billing_sync) whenever the admin or the restaurant app asks, so nothing needs a cron job.
-- Only the admin can mark a row paid or waived; the restaurant app reminds its own staff about unpaid rows.

create table if not exists public.contracts (
  id               uuid primary key default gen_random_uuid(),
  no               bigint generated always as identity unique,
  restaurant_id    uuid references public.restaurants(id) on delete set null,
  company_type     text not null default 'restaurant' check (company_type in ('restaurant', 'mart', 'other')),
  company_name     text not null check (char_length(company_name) between 2 and 80),
  client_name      text not null check (char_length(client_name) between 2 and 80),
  client_cnic      text check (client_cnic is null or client_cnic ~ '^\d{13}$'),
  client_phone     text check (client_phone is null or client_phone ~ '^\d{11}$'),
  client_email     text check (client_email is null or char_length(client_email) <= 120),
  location         text check (location is null or char_length(location) <= 160),
  start_date       date not null default (now() at time zone 'Asia/Karachi')::date,
  registration_fee int not null default 0 check (registration_fee between 0 and 10000000),
  registration_discount_pct int not null default 0 check (registration_discount_pct between 0 and 100),
  monthly_fee      int not null default 0 check (monthly_fee between 0 and 10000000),
  due_day          int not null default 5 check (due_day between 1 and 28),
  grace_days       int not null default 5 check (grace_days between 0 and 30),
  min_term_months  int not null default 3 check (min_term_months between 0 and 36),
  notice_days      int not null default 30 check (notice_days between 0 and 180),
  platform_fee_per_order int not null default 20 check (platform_fee_per_order between 0 and 10000),
  featured         boolean not null default false,
  featured_fee     int not null default 0 check (featured_fee between 0 and 10000000),
  featured_days    int not null default 30 check (featured_days between 1 and 365),
  payment_method   text not null default 'bank' check (payment_method in ('bank', 'wallet')),
  payment_details  text check (payment_details is null or char_length(payment_details) <= 200),
  court_city       text not null default 'Narowal' check (char_length(court_city) between 2 and 40),
  eon_signatory    text not null default 'Hussnain Sohail' check (char_length(eon_signatory) between 2 and 80),
  notes            text check (notes is null or char_length(notes) <= 600),
  status           text not null default 'draft' check (status in ('draft', 'signed', 'ended')),
  signed_at        timestamptz,
  ended_at         timestamptz,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);
create index if not exists contracts_restaurant on public.contracts (restaurant_id, status);

create table if not exists public.billing_charges (
  id            uuid primary key default gen_random_uuid(),
  restaurant_id uuid not null references public.restaurants(id) on delete cascade,
  contract_id   uuid references public.contracts(id) on delete set null,
  kind          text not null check (kind in ('registration', 'monthly', 'platform_fee')),
  period        date not null,          -- registration: contract start · monthly / platform_fee: 1st of the month
  amount        int not null check (amount >= 0),
  due_on        date not null,
  status        text not null default 'due' check (status in ('due', 'paid', 'waived')),
  paid_at       timestamptz,
  note          text check (note is null or char_length(note) <= 200),
  created_at    timestamptz not null default now(),
  unique (restaurant_id, kind, period)
);
create index if not exists billing_open on public.billing_charges (restaurant_id, status, due_on);

alter table public.contracts enable row level security;
alter table public.billing_charges enable row level security;
drop policy if exists contracts_admin on public.contracts;
create policy contracts_admin on public.contracts for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists billing_admin on public.billing_charges;
create policy billing_admin on public.billing_charges for all to authenticated using (is_admin()) with check (is_admin());
drop policy if exists billing_staff_read on public.billing_charges;
create policy billing_staff_read on public.billing_charges for select to authenticated using (is_staff_of(restaurant_id));

do $$ begin
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'billing_charges') then
    alter publication supabase_realtime add table public.billing_charges;
  end if;
  if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'contracts') then
    alter publication supabase_realtime add table public.contracts;
  end if;
end $$;

-- ── Ledger sync for one company ────────────────────────────────────────────────
-- Unpaid rows follow contract edits; paid / waived rows are never touched again.
create or replace function public.billing_sync(p_restaurant uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  c contracts;
  today date := (now() at time zone 'Asia/Karachi')::date;
  this_month date := date_trunc('month', today)::date;
  m date; net int; last_month date;
begin
  select * into c from contracts where restaurant_id = p_restaurant and status in ('signed', 'ended')
   order by (status = 'signed') desc, signed_at desc nulls last limit 1;

  if found then
    net := round(c.registration_fee * (100 - c.registration_discount_pct) / 100.0);
    if net > 0 then
      insert into billing_charges (restaurant_id, contract_id, kind, period, amount, due_on)
      values (p_restaurant, c.id, 'registration', c.start_date, net, c.start_date)
      on conflict (restaurant_id, kind, period) do update set amount = excluded.amount, contract_id = excluded.contract_id
        where billing_charges.status = 'due';
    end if;
    delete from billing_charges where restaurant_id = p_restaurant and kind = 'registration' and status = 'due' and net = 0;

    if c.monthly_fee > 0 then
      last_month := case when c.status = 'ended' and c.ended_at is not null
                         then date_trunc('month', (c.ended_at at time zone 'Asia/Karachi'))::date else this_month end;
      m := date_trunc('month', c.start_date)::date;
      while m <= last_month loop
        insert into billing_charges (restaurant_id, contract_id, kind, period, amount, due_on)
        values (p_restaurant, c.id, 'monthly', m, c.monthly_fee, greatest(c.start_date, m + (c.due_day - 1)))
        on conflict (restaurant_id, kind, period) do update set amount = excluded.amount, due_on = excluded.due_on, contract_id = excluded.contract_id
          where billing_charges.status = 'due';
        m := (m + interval '1 month')::date;
      end loop;
    end if;
  end if;

  -- Platform fees customers paid through the company's riders, per finished month (due on the due day of the next month).
  insert into billing_charges (restaurant_id, contract_id, kind, period, amount, due_on)
  select p_restaurant, c.id, 'platform_fee', mo, amt, (mo + interval '1 month')::date + (coalesce(c.due_day, 5) - 1)
    from (select date_trunc('month', o.placed_at at time zone 'Asia/Karachi')::date mo, sum(o.platform_fee)::int amt
            from orders o where o.restaurant_id = p_restaurant and o.status = 'delivered'
           group by 1) x
   where mo < this_month and amt > 0
  on conflict (restaurant_id, kind, period) do update set amount = excluded.amount, due_on = excluded.due_on
    where billing_charges.status = 'due';
end $$;
revoke all on function public.billing_sync(uuid) from public, anon, authenticated;

-- ── What a company owes right now (restaurant app reminder + admin) ───────────────────
create or replace function public.restaurant_dues(p_restaurant uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  today date := (now() at time zone 'Asia/Karachi')::date;
  c contracts; running int;
begin
  if not (is_staff_of(p_restaurant) or is_admin()) then raise exception 'forbidden'; end if;
  perform billing_sync(p_restaurant);
  select * into c from contracts where restaurant_id = p_restaurant and status = 'signed' order by signed_at desc nulls last limit 1;
  select coalesce(sum(platform_fee), 0)::int into running from orders
   where restaurant_id = p_restaurant and status = 'delivered'
     and placed_at >= date_trunc('month', now() at time zone 'Asia/Karachi') at time zone 'Asia/Karachi';
  return jsonb_build_object(
    'due', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'kind', kind, 'period', period, 'amount', amount, 'due_on', due_on,
                       'overdue', due_on + coalesce(c.grace_days, 5) < today) order by due_on)
                     from billing_charges where restaurant_id = p_restaurant and status = 'due' and due_on <= today and amount > 0), '[]'),
    'due_total', (select coalesce(sum(amount), 0) from billing_charges where restaurant_id = p_restaurant and status = 'due' and due_on <= today),
    'upcoming', (select jsonb_build_object('amount', amount, 'due_on', due_on, 'kind', kind) from billing_charges
                  where restaurant_id = p_restaurant and status = 'due' and due_on > today order by due_on limit 1),
    'running_platform_fee', running,
    'payment_method', c.payment_method,
    'payment_details', c.payment_details
  );
end $$;
revoke all on function public.restaurant_dues(uuid) from public, anon;
grant execute on function public.restaurant_dues(uuid) to authenticated;

-- ── Admin: every company, what it owes, and totals ────────────────────────────────────
create or replace function public.admin_revenue() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  r record;
  today date := (now() at time zone 'Asia/Karachi')::date;
  month_start date := date_trunc('month', today)::date;
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  for r in select id from restaurants loop perform billing_sync(r.id); end loop;
  return jsonb_build_object(
    'outstanding', (select coalesce(sum(amount), 0) from billing_charges where status = 'due' and due_on <= today),
    'upcoming', (select coalesce(sum(amount), 0) from billing_charges where status = 'due' and due_on > today),
    'received_month', (select coalesce(sum(amount), 0) from billing_charges where status = 'paid' and paid_at >= month_start::timestamp at time zone 'Asia/Karachi'),
    'received_all', (select coalesce(sum(amount), 0) from billing_charges where status = 'paid'),
    'running_platform_fee', (select coalesce(sum(platform_fee), 0) from orders where status = 'delivered'
                               and placed_at >= month_start::timestamp at time zone 'Asia/Karachi'),
    'companies', coalesce((select jsonb_agg(x order by (x->>'owed')::int desc, x->>'name') from (
      select jsonb_build_object(
        'id', rs.id, 'name', rs.name, 'status', rs.status, 'phone', rs.phone,
        'contract', (select jsonb_build_object('id', c.id, 'no', c.no, 'monthly_fee', c.monthly_fee, 'due_day', c.due_day, 'start_date', c.start_date, 'status', c.status)
                       from contracts c where c.restaurant_id = rs.id and c.status in ('signed', 'ended')
                      order by (c.status = 'signed') desc, c.signed_at desc nulls last limit 1),
        'owed', (select coalesce(sum(amount), 0) from billing_charges b where b.restaurant_id = rs.id and b.status = 'due' and b.due_on <= today),
        'running_platform_fee', (select coalesce(sum(platform_fee), 0) from orders o where o.restaurant_id = rs.id and o.status = 'delivered'
                                   and o.placed_at >= month_start::timestamp at time zone 'Asia/Karachi'),
        'charges', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'kind', b.kind, 'period', b.period, 'amount', b.amount,
                                'due_on', b.due_on, 'status', b.status, 'paid_at', b.paid_at) order by b.due_on desc, b.kind)
                              from billing_charges b where b.restaurant_id = rs.id and b.amount > 0), '[]')
      ) x from restaurants rs) t), '[]')
  );
end $$;
revoke all on function public.admin_revenue() from public, anon;
grant execute on function public.admin_revenue() to authenticated;

-- ── Admin: the "received" button (and undo) ───────────────────────────────────────────
create or replace function public.admin_mark_charge(p_charge uuid, p_status text, p_note text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  if p_status not in ('due', 'paid', 'waived') then raise exception 'invalid_status'; end if;
  update billing_charges set status = p_status, paid_at = case when p_status = 'paid' then now() end,
         note = coalesce(left(p_note, 200), note)
   where id = p_charge;
  if not found then raise exception 'not_found'; end if;
  begin  -- audit is best-effort and never undoes the payment mark
    insert into audit_log (actor_id, action, entity, entity_id, details)
    values (auth.uid(), 'billing_' || p_status, 'billing_charges', p_charge::text, jsonb_build_object('note', p_note));
  exception when others then null;
  end;
end $$;
revoke all on function public.admin_mark_charge(uuid, text, text) from public, anon;
grant execute on function public.admin_mark_charge(uuid, text, text) to authenticated;
