-- ════════════════════════════════════════════════════════════════════
-- EON · 6 · Activation-code paywall, passkey admin sign-in, live updates,
--          rider removal, rider salary, city-wide restaurant list.
-- Run after 1–5. Safe to re-run.
-- ════════════════════════════════════════════════════════════════════

-- ── Admin: authenticator code (aal2) OR passkey sign-in ──────────────
-- A passkey is itself two factors (device + biometric/PIN), so it skips the authenticator code.
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select (coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
          or coalesce(auth.jwt() ->> 'amr', '') ~* '(passkey|webauthn)')
     and exists (select 1 from profiles where id = auth.uid() and role = 'admin')
$$;

-- ── Activation codes (restaurant paywall) ────────────────────────────
-- A restaurant only becomes visible to customers when status = 'approved'.
-- Restaurant staff have no UPDATE privilege on `status` (see 3_security_rls.sql), so the ONLY
-- way to go live is redeem_activation_code(), which checks a code the admin issued after payment.
-- Codes live in an admin-only table; failed guesses are rate-limited per restaurant.
create table if not exists public.activation_codes (
  restaurant_id uuid primary key references public.restaurants on delete cascade,
  code          text not null,
  amount_paid   int not null default 0 check (amount_paid >= 0),
  note          text not null default '',
  created_by    uuid references auth.users on delete set null,
  created_at    timestamptz not null default now(),
  redeemed_at   timestamptz
);
alter table public.activation_codes enable row level security;
drop policy if exists "admin activation codes" on public.activation_codes;
create policy "admin activation codes" on public.activation_codes for all using (is_admin()) with check (is_admin());
revoke all on public.activation_codes from anon;

create table if not exists public.activation_attempts (
  id            bigint generated always as identity primary key,
  restaurant_id uuid not null references public.restaurants on delete cascade,
  success       boolean not null,
  created_at    timestamptz not null default now()
);
create index if not exists activation_attempts_idx on public.activation_attempts (restaurant_id, created_at);
alter table public.activation_attempts enable row level security; -- no policies: only definer functions touch it
revoke all on public.activation_attempts from anon, authenticated;

/** Admin: payment verified → issue (or re-issue) a single-use code for a restaurant. */
create or replace function public.admin_issue_activation_code(p_restaurant uuid, p_amount int default 0, p_note text default '')
returns text language plpgsql security definer set search_path = public, extensions as $$
declare alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; b bytea; c text := ''; i int;
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  if not exists (select 1 from restaurants where id = p_restaurant) then raise exception 'restaurant_not_found'; end if;
  b := gen_random_bytes(10);
  for i in 0..9 loop c := c || substr(alphabet, 1 + (get_byte(b, i) % length(alphabet)), 1); end loop;
  c := substr(c, 1, 5) || '-' || substr(c, 6, 5);
  insert into activation_codes (restaurant_id, code, amount_paid, note, created_by)
  values (p_restaurant, c, greatest(coalesce(p_amount, 0), 0), coalesce(p_note, ''), auth.uid())
  on conflict (restaurant_id) do update set code = excluded.code, amount_paid = excluded.amount_paid,
    note = excluded.note, created_by = excluded.created_by, created_at = now(), redeemed_at = null;
  insert into audit_log (actor_id, action, entity, entity_id, details)
  values (auth.uid(), 'issue_activation_code', 'restaurants', p_restaurant::text, jsonb_build_object('amount_paid', p_amount));
  return c;
end $$;

/** Restaurant owner: enter the code from EON → restaurant goes live. */
create or replace function public.redeem_activation_code(p_restaurant uuid, p_code text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare ac activation_codes; fails int; clean text := upper(regexp_replace(coalesce(p_code, ''), '[^A-Za-z0-9]', '', 'g'));
begin
  if not is_staff_of(p_restaurant, array['owner']::staff_role[]) then raise exception 'owner_only'; end if;
  select count(*) into fails from activation_attempts
   where restaurant_id = p_restaurant and not success and created_at > now() - interval '1 hour';
  if fails >= 5 then return jsonb_build_object('ok', false, 'reason', 'too_many_attempts'); end if;
  select * into ac from activation_codes where restaurant_id = p_restaurant;
  if ac.restaurant_id is null or ac.redeemed_at is not null or replace(ac.code, '-', '') <> clean then
    insert into activation_attempts (restaurant_id, success) values (p_restaurant, false);
    return jsonb_build_object('ok', false, 'reason', 'wrong_code', 'left', 4 - fails);
  end if;
  insert into activation_attempts (restaurant_id, success) values (p_restaurant, true);
  update activation_codes set redeemed_at = now() where restaurant_id = p_restaurant;
  update restaurants set status = 'approved', setup_complete = true, updated_at = now() where id = p_restaurant;
  insert into audit_log (actor_id, action, entity, entity_id, details)
  values (auth.uid(), 'redeem_activation_code', 'restaurants', p_restaurant::text, '{}'::jsonb);
  return jsonb_build_object('ok', true);
end $$;
revoke execute on function public.admin_issue_activation_code(uuid, int, text) from public, anon;
revoke execute on function public.redeem_activation_code(uuid, text) from public, anon;
grant execute on function public.admin_issue_activation_code(uuid, int, text) to authenticated;
grant execute on function public.redeem_activation_code(uuid, text) to authenticated;

-- ── Riders: monthly salary; Remove = delete everything + sign out ────
alter table public.riders add column if not exists salary_monthly int not null default 0;
do $$ begin
  alter table public.riders add constraint riders_salary_monthly_check check (salary_monthly between 0 and 1000000);
exception when duplicate_object then null; end $$;

create or replace function public.add_rider(p_restaurant uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r riders; code text;
begin
  if not is_staff_of(p_restaurant, array['owner', 'manager']::staff_role[]) then raise exception 'forbidden'; end if;
  insert into riders (restaurant_id, full_name, phone, photo_url, bike_number, pay_type, per_delivery_rate, salary_monthly)
  values (p_restaurant, p ->> 'full_name', p ->> 'phone', nullif(p ->> 'photo_url', ''), coalesce(p ->> 'bike_number', ''),
    (p ->> 'pay_type')::rider_pay_type, coalesce((p ->> 'per_delivery_rate')::int, 0), coalesce((p ->> 'salary_monthly')::int, 0))
  returning * into r;
  code := new_rider_code(r.id);
  return jsonb_build_object('rider_id', r.id, 'code', code);
end $$;

/** Remove a rider: their login is deleted (the app signs out within seconds) and the rider record is erased. */
create or replace function public.revoke_rider(p_rider uuid) returns void
language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  select restaurant_id into rid from riders where id = p_rider;
  if rid is null or not is_staff_of(rid, array['owner', 'manager']::staff_role[]) then raise exception 'forbidden'; end if;
  perform sign_out_rider(p_rider);
  delete from riders where id = p_rider;
end $$;

-- ── Customers see every approved restaurant in their city ────────────
-- City = the zone containing the customer, else the nearest zone. `delivers` says whether the
-- customer is inside the restaurant's own delivery radius (the cart blocks checkout if not).
drop function if exists public.discover_restaurants(float8, float8);
create function public.discover_restaurants(p_lat float8, p_lng float8)
returns table (id uuid, slug text, name text, name_ur text, cover_url text, logo_url text, cuisines text[], price_level smallint,
  rating_avg numeric, rating_count int, distance_km numeric, eta_min int, delivery_fee int, min_order int,
  is_open boolean, is_busy boolean, accepting boolean, is_featured boolean, has_deal boolean, ordered_before boolean, delivers boolean)
language sql stable security definer set search_path = public, extensions as $$
  with pt as (select st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography g),
  city as (select z.id, z.area from zones z order by st_distance(z.area, (select g from pt)) limit 1),
  rs as (
    select r.*, st_distance(r.location, (select g from pt)) / 1000.0 as km
    from restaurants r
    left join areas a on a.id = r.area_id
    where r.status = 'approved'
      and (a.zone_id = (select id from city) or (a.zone_id is null and st_dwithin(r.location, (select area from city), 3000)))
  )
  select rs.id, rs.slug, rs.name, rs.name_ur, rs.cover_url, rs.logo_url, rs.cuisines, rs.price_level,
    rs.rating_avg, rs.rating_count, round(rs.km::numeric, 2),
    (rs.prep_time_min + round(rs.km * 4) + 5 + case when rs.is_busy then 15 else 0 end)::int,
    delivery_fee_for(rs.km::numeric), rs.min_order,
    is_open_at(rs.hours, rs.holidays) and not rs.is_paused, rs.is_busy, restaurant_accepting(rs.id),
    exists (select 1 from featured_slots f where f.restaurant_id = rs.id and now() between f.starts_at and f.ends_at),
    exists (select 1 from promo_codes pc where pc.restaurant_id = rs.id and pc.active and (pc.ends_at is null or pc.ends_at > now())),
    exists (select 1 from orders o where o.restaurant_id = rs.id and o.customer_id = auth.uid() and o.status = 'delivered'),
    rs.km * 1000 <= rs.delivery_radius_m
  from rs
$$;
grant execute on function public.discover_restaurants(float8, float8) to anon, authenticated;

-- The plan (own delivery vs marketplace) only changes commission; it must not hide a restaurant.
create or replace function public.food_finder_candidates(p_lat float8, p_lng float8)
returns table (item_id uuid, item_name text, item_name_ur text, price int, image_url text, restaurant_id uuid,
  in_stock boolean, available_now boolean, dish_type_ids uuid[], restaurant_name text, rating_avg numeric, rating_count int,
  eta_min int, distance_km numeric, delivery_fee int, cover_url text, accepting boolean, delivers boolean)
language sql stable security definer set search_path = public, extensions as $$
  with pt as (select st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography g),
  rs as (
    select r.*, st_distance(r.location, (select g from pt)) / 1000.0 as km
    from restaurants r where r.status = 'approved'
  ),
  ok as (select rs.*, restaurant_accepting(rs.id) as acc from rs where rs.km * 1000 <= rs.delivery_radius_m)
  select i.id, i.name, i.name_ur,
    coalesce((select v.price from item_variants v where v.item_id = i.id order by v.is_default desc, v.price limit 1), i.base_price),
    i.image_url, i.restaurant_id, i.in_stock, item_available_now(i.available_from, i.available_to),
    array(select t.dish_type_id from menu_item_dish_types t where t.item_id = i.id),
    ok.name, ok.rating_avg, ok.rating_count,
    (ok.prep_time_min + round(ok.km * 4) + 5 + case when ok.is_busy then 15 else 0 end)::int,
    round(ok.km::numeric, 2), delivery_fee_for(ok.km::numeric), ok.cover_url, ok.acc, true
  from menu_items i join ok on ok.id = i.restaurant_id
$$;

-- ── Live updates: every table the apps show is streamed over Realtime (RLS still applies) ──
do $$
declare t text;
begin
  foreach t in array array['menu_categories','item_variants','item_addons','menu_item_dish_types','restaurant_staff','banners',
    'featured_slots','promo_codes','complaints','reviews','fee_settings','zones','areas','dish_types','dish_groups','addresses',
    'favorites','rider_cash_handovers','rider_codes','activation_codes','audit_log','app_settings','profiles','order_items']
  loop
    if not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t) then
      execute format('alter publication supabase_realtime add table public.%I', t);
    end if;
  end loop;
end $$;
alter table public.restaurants replica identity full;
alter table public.menu_items replica identity full;

-- Preset areas with plain lat/lng for the restaurant setup map.
create or replace function public.areas_with_coords()
returns table (id uuid, name text, name_ur text, zone_id uuid, zone_name text, lat float8, lng float8, sort int)
language sql stable security definer set search_path = public, extensions as $$
  select a.id, a.name, a.name_ur, a.zone_id, z.name, st_y(a.center::geometry), st_x(a.center::geometry), a.sort
  from areas a join zones z on z.id = a.zone_id
  order by z.name, a.sort
$$;
grant execute on function public.areas_with_coords() to anon, authenticated;
