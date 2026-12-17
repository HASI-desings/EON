-- Companies getting orders are billed: auto-sign their draft agreement, and count this month's platform fees as owed right away.

create or replace function public.billing_sync(p_restaurant uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
  c contracts;
  today date := (now() at time zone 'Asia/Karachi')::date;
  this_month date := date_trunc('month', today)::date;
  m date; net int; last_month date;
begin
  -- A company that is getting orders has signed: if it has a draft agreement but no signed one, sign the
  -- newest draft automatically, dated from its first order, so billing starts.
  if not exists (select 1 from contracts where restaurant_id = p_restaurant and status in ('signed', 'ended'))
     and exists (select 1 from orders where restaurant_id = p_restaurant and status = 'delivered') then
    update contracts set status = 'signed',
           signed_at = (select min(placed_at) from orders where restaurant_id = p_restaurant and status = 'delivered'), updated_at = now()
     where id = (select id from contracts where restaurant_id = p_restaurant and status = 'draft' order by created_at desc limit 1);
  end if;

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

    -- plan: 'monthly' → only the monthly fee is billed · 'per_order' → only the platform fee per order is billed
    delete from billing_charges where restaurant_id = p_restaurant and status = 'due'
      and kind = case when c.pricing_plan = 'per_order' then 'monthly' else 'platform_fee' end;

    if c.pricing_plan = 'monthly' and c.monthly_fee > 0 then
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

  -- Platform fees from delivered orders, per month — the current month too, growing with every delivery (due on the due day of the next month).
  if c.id is not null and c.pricing_plan <> 'per_order' then return; end if;
  insert into billing_charges (restaurant_id, contract_id, kind, period, amount, due_on)
  select p_restaurant, c.id, 'platform_fee', mo, amt, (mo + interval '1 month')::date + (coalesce(c.due_day, 5) - 1)
    from (select date_trunc('month', o.placed_at at time zone 'Asia/Karachi')::date mo, sum(o.platform_fee)::int amt
            from orders o where o.restaurant_id = p_restaurant and o.status = 'delivered'
           group by 1) x
   where amt > 0
  on conflict (restaurant_id, kind, period) do update set amount = excluded.amount, due_on = excluded.due_on
    where billing_charges.status = 'due';
end $$;
revoke all on function public.billing_sync(uuid) from public, anon, authenticated;

-- Revenue: a company's "owes" is everything unpaid (incl. this month's platform fees still building up)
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
        'contract', (select jsonb_build_object('id', c.id, 'no', c.no, 'monthly_fee', c.monthly_fee, 'due_day', c.due_day, 'start_date', c.start_date, 'status', c.status, 'pricing_plan', c.pricing_plan, 'platform_fee_per_order', c.platform_fee_per_order)
                       from contracts c where c.restaurant_id = rs.id and c.status in ('signed', 'ended')
                      order by (c.status = 'signed') desc, c.signed_at desc nulls last limit 1),
        'owed', (select coalesce(sum(amount), 0) from billing_charges b where b.restaurant_id = rs.id and b.status = 'due'),  -- everything unpaid, due yet or not
        'running_platform_fee', (select coalesce(sum(platform_fee), 0) from orders o where o.restaurant_id = rs.id and o.status = 'delivered'
                                   and o.placed_at >= month_start::timestamp at time zone 'Asia/Karachi'),
        'charges', coalesce((select jsonb_agg(jsonb_build_object('id', b.id, 'kind', b.kind, 'period', b.period, 'amount', b.amount,
                                'due_on', b.due_on, 'status', b.status, 'paid_at', b.paid_at) order by b.due_on desc, b.kind)
                              from billing_charges b where b.restaurant_id = rs.id and b.amount > 0), '[]')
      ) x from restaurants rs) t), '[]')
  );
end $$;
