-- ════════════════════════════════════════════════════════════════════
-- EON · 2 · Functions, triggers and RPCs
-- (run after 1_schema.sql)
-- ════════════════════════════════════════════════════════════════════

-- ── identity helpers (security definer so RLS policies can call them) ──
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  -- Admin powers only for sessions that passed the authenticator code (aal2).
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
     and exists (select 1 from profiles where id = auth.uid() and role = 'admin')
$$;

create or replace function public.is_staff_of(p_restaurant uuid, p_roles public.staff_role[] default null) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from restaurant_staff
    where restaurant_id = p_restaurant and user_id = auth.uid() and (p_roles is null or role = any (p_roles))
  )
$$;

create or replace function public.my_restaurant_ids() returns setof uuid
language sql stable security definer set search_path = public as $$
  select restaurant_id from restaurant_staff where user_id = auth.uid()
$$;

/** The caller's rider id — only while joined and not revoked. */
create or replace function public.current_rider_id() returns uuid
language sql stable security definer set search_path = public as $$
  select id from riders where user_id = auth.uid() and joined_at is not null and revoked_at is null limit 1
$$;

create or replace function public.app_env() returns text
language sql stable security definer set search_path = public as $$
  select coalesce((select value #>> '{}' from app_settings where key = 'app_env'), 'production')
$$;

-- ── opening hours (mirrors packages/shared/src/hours.ts) ────────────
create or replace function public.is_open_at(p_hours jsonb, p_holidays date[], p_at timestamptz default now()) returns boolean
language plpgsql immutable as $$
declare
  k  timestamp := p_at at time zone 'Asia/Karachi';
  dw int := extract(dow from k);
  m  int := extract(hour from k) * 60 + extract(minute from k);
  d  date := k::date;
  r  jsonb; o int; c int;
begin
  if d = any (coalesce(p_holidays, '{}')) then return false; end if;
  for r in select * from jsonb_array_elements(coalesce(p_hours -> (dw::text), '[]'::jsonb)) loop
    o := split_part(r ->> 0, ':', 1)::int * 60 + split_part(r ->> 0, ':', 2)::int;
    c := split_part(r ->> 1, ':', 1)::int * 60 + split_part(r ->> 1, ':', 2)::int;
    if (c > o and m >= o and m < c) or (c <= o and m >= o) then return true; end if;
  end loop;
  if not ((d - 1) = any (coalesce(p_holidays, '{}'))) then
    for r in select * from jsonb_array_elements(coalesce(p_hours -> (((dw + 6) % 7)::text), '[]'::jsonb)) loop
      o := split_part(r ->> 0, ':', 1)::int * 60 + split_part(r ->> 0, ':', 2)::int;
      c := split_part(r ->> 1, ':', 1)::int * 60 + split_part(r ->> 1, ':', 2)::int;
      if c <= o and m < c then return true; end if;
    end loop;
  end if;
  return false;
end $$;

create or replace function public.item_available_now(p_from time, p_to time, p_at timestamptz default now()) returns boolean
language sql immutable as $$
  select case
    when p_from is null or p_to is null then true
    when p_to > p_from then (p_at at time zone 'Asia/Karachi')::time between p_from and p_to
    else (p_at at time zone 'Asia/Karachi')::time >= p_from or (p_at at time zone 'Asia/Karachi')::time <= p_to
  end
$$;

create or replace function public.restaurant_has_rider(p_restaurant uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from riders where restaurant_id = p_restaurant and joined_at is not null and revoked_at is null)
$$;

/** Accepting orders = approved, not paused, open now, and has ≥1 joined rider (own delivery only). */
create or replace function public.restaurant_accepting(p_restaurant uuid, p_at timestamptz default now()) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((
    select r.status = 'approved' and not r.is_paused and is_open_at(r.hours, r.holidays, p_at) and restaurant_has_rider(r.id)
    from restaurants r where r.id = p_restaurant), false)
$$;

-- ── fees (mirrors packages/shared/src/pricing.ts → deliveryFee) ─────
create or replace function public.delivery_fee_for(p_km numeric) returns int
language sql stable security definer set search_path = public as $$
  select least(f.delivery_max_fee,
               f.delivery_base_fee + greatest(0, ceil(greatest(p_km, 0) - f.delivery_included_km))::int * f.delivery_per_km)
  from fee_settings f where id = 1
$$;

-- ── order state machine (mirrors packages/shared/src/orderMachine.ts) ──
create or replace function public.order_transition_allowed(f public.order_status, t public.order_status) returns boolean
language sql immutable as $$
  select (f::text || '>' || t::text) = any (array[
    'placed>accepted', 'placed>rejected', 'placed>cancelled',
    'accepted>preparing', 'accepted>cancelled',
    'preparing>ready', 'preparing>cancelled',
    'ready>picked_up', 'ready>cancelled',
    'picked_up>on_the_way', 'on_the_way>delivered'])
$$;

create or replace function public.actor_transition_allowed(actor text, f public.order_status, t public.order_status) returns boolean
language sql immutable as $$
  select order_transition_allowed(f, t) and (actor || ':' || f::text || '>' || t::text) = any (array[
    'customer:placed>cancelled',
    'restaurant:placed>accepted', 'restaurant:placed>rejected', 'restaurant:accepted>preparing', 'restaurant:accepted>cancelled',
    'restaurant:preparing>ready', 'restaurant:preparing>cancelled', 'restaurant:ready>cancelled',
    'rider:ready>picked_up', 'rider:picked_up>on_the_way', 'rider:on_the_way>delivered',
    'admin:placed>cancelled', 'admin:accepted>cancelled', 'admin:preparing>cancelled', 'admin:ready>cancelled'])
$$;

-- Postgres-level guard: no code path (RPC, service role, SQL editor) can make an invalid jump.
create or replace function public.orders_before_update() returns trigger
language plpgsql as $$
begin
  if new.status is distinct from old.status then
    if not order_transition_allowed(old.status, new.status) then
      raise exception 'invalid_transition: % -> %', old.status, new.status using errcode = 'P0001';
    end if;
    case new.status
      when 'accepted'  then new.accepted_at  := now();
      when 'ready'     then new.ready_at     := now();
      when 'picked_up' then new.picked_up_at := now();
      when 'delivered' then new.delivered_at := now();
      else null;
    end case;
  end if;
  new.updated_at := now();
  return new;
end $$;
create trigger orders_before_update before update on public.orders for each row execute function public.orders_before_update();

-- Every status change becomes an order_event + an inbox notification.
create or replace function public.orders_after_change() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  actor text := coalesce(nullif(current_setting('eon.actor_role', true), ''), 'system');
  actor_id uuid := nullif(current_setting('eon.actor_id', true), '')::uuid;
  note text := nullif(current_setting('eon.note', true), '');
  titles jsonb := '{"accepted":"Order accepted","preparing":"Your food is being prepared","ready":"Your order is ready","picked_up":"Rider picked up your order","on_the_way":"Rider is on the way","delivered":"Delivered — enjoy your meal!","rejected":"Restaurant could not accept your order","cancelled":"Order cancelled"}';
  prof profiles;
begin
  if tg_op = 'INSERT' then
    insert into order_events (order_id, from_status, to_status, actor_role, actor_id, note) values (new.id, null, new.status, 'customer', new.customer_id, null);
    return new;
  end if;
  if new.status is distinct from old.status then
    insert into order_events (order_id, from_status, to_status, actor_role, actor_id, note) values (new.id, old.status, new.status, actor, actor_id, note);
    if titles ? new.status::text then
      insert into notifications (user_id, title, body, data)
      values (new.customer_id, titles ->> new.status::text, new.code, jsonb_build_object('order_id', new.id, 'status', new.status));
    end if;
    -- refund credit on cancel / reject
    if new.status in ('cancelled', 'rejected') and new.credit_used > 0 then
      update profiles set credit_balance = credit_balance + new.credit_used where id = new.customer_id;
    end if;
    if new.status in ('cancelled', 'rejected') then
      delete from promo_redemptions where order_id = new.id;
    end if;
    -- referral reward on the customer's first delivered order
    if new.status = 'delivered' then
      select * into prof from profiles where id = new.customer_id;
      if prof.referred_by is not null and not exists (
        select 1 from orders where customer_id = new.customer_id and status = 'delivered' and id <> new.id) then
        update profiles set credit_balance = credit_balance + 100 where id in (new.customer_id, prof.referred_by);
        insert into notifications (user_id, title, body) values
          (new.customer_id, 'Rs 100 credit added', 'Thanks for joining with a friend’s code'),
          (prof.referred_by, 'Rs 100 credit added', 'Your friend placed their first order');
      end if;
    end if;
  end if;
  if new.rider_id is distinct from old.rider_id and new.rider_id is not null then
    insert into order_events (order_id, from_status, to_status, actor_role, actor_id, note)
    values (new.id, new.status, new.status, actor, actor_id, 'rider_assigned:' || (select full_name from riders where id = new.rider_id));
    insert into notifications (user_id, title, body, data)
    select r.user_id, 'New delivery assigned', new.code || ' · ' || new.delivery_area, jsonb_build_object('order_id', new.id)
    from riders r where r.id = new.rider_id and r.user_id is not null;
  end if;
  return new;
end $$;
create trigger orders_after_insert after insert on public.orders for each row execute function public.orders_after_change();
create trigger orders_after_update after update on public.orders for each row execute function public.orders_after_change();

/** The only way clients change an order's status. Row lock = no races (double accept, cancel vs accept). */
create or replace function public.transition_order(p_order_id uuid, p_to public.order_status, p_note text default null, p_prep_time int default null)
returns public.orders
language plpgsql security definer set search_path = public, extensions as $$
declare
  o orders;
  uid uuid := auth.uid();
  actor text;
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  select * into o from orders where id = p_order_id for update;
  if not found then raise exception 'order_not_found'; end if;

  if o.customer_id = uid then actor := 'customer';
  elsif is_staff_of(o.restaurant_id) then actor := 'restaurant';
  elsif o.rider_id is not null and o.rider_id = current_rider_id() then actor := 'rider';
  elsif is_admin() then actor := 'admin';
  else raise exception 'forbidden';
  end if;

  if not actor_transition_allowed(actor, o.status, p_to) then
    raise exception 'invalid_transition: % -> % by %', o.status, p_to, actor;
  end if;
  if p_to = 'picked_up' and o.rider_id is null then raise exception 'no_rider_assigned'; end if;

  perform set_config('eon.actor_role', actor, true);
  perform set_config('eon.actor_id', uid::text, true);
  perform set_config('eon.note', coalesce(p_note, ''), true);

  if p_to = 'accepted' then
    -- accepting starts the kitchen: placed → accepted → preparing (two events)
    update orders set status = 'accepted',
      prep_time_min = coalesce(p_prep_time, (select prep_time_min from restaurants where id = o.restaurant_id))
    where id = o.id;
    update orders set status = 'preparing' where id = o.id returning * into o;
  elsif p_to = 'rejected' then
    update orders set status = 'rejected', reject_reason = p_note where id = o.id returning * into o;
  elsif p_to = 'cancelled' then
    update orders set status = 'cancelled', cancel_reason = coalesce(p_note, actor) where id = o.id returning * into o;
  elsif p_to = 'delivered' then
    update orders set status = 'delivered',
      cash_collected_at = case when payment_method = 'cod' then now() else null end
    where id = o.id returning * into o;
  else
    update orders set status = p_to where id = o.id returning * into o;
  end if;
  return o;
end $$;

/** Restaurant picks one of ITS OWN joined riders. Re-assign allowed until pickup. */
create or replace function public.assign_rider(p_order_id uuid, p_rider_id uuid)
returns public.orders
language plpgsql security definer set search_path = public as $$
declare o orders; r riders;
begin
  select * into o from orders where id = p_order_id for update;
  if not found then raise exception 'order_not_found'; end if;
  if not is_staff_of(o.restaurant_id) then raise exception 'forbidden'; end if;
  if o.status not in ('accepted', 'preparing', 'ready') then raise exception 'cannot_assign_in_status: %', o.status; end if;
  select * into r from riders where id = p_rider_id;
  if not found or r.restaurant_id <> o.restaurant_id then raise exception 'rider_not_in_restaurant'; end if;
  if r.joined_at is null or r.revoked_at is not null then raise exception 'rider_not_active'; end if;
  perform set_config('eon.actor_role', 'restaurant', true);
  perform set_config('eon.actor_id', auth.uid()::text, true);
  update orders set rider_id = r.id where id = o.id returning * into o;
  return o;
end $$;

/** Called only by the place-order edge function (service role) after server-side pricing. */
create or replace function public.create_order(p jsonb) returns public.orders
language plpgsql security definer set search_path = public, extensions as $$
declare
  o orders;
  it jsonb;
  cust uuid := (p ->> 'customer_id')::uuid;
  credit int := coalesce((p ->> 'credit_used')::int, 0);
begin
  select * into o from orders where customer_id = cust and idempotency_key = p ->> 'idempotency_key';
  if found then return o; end if;

  insert into orders (customer_id, restaurant_id, address_id, customer_name, customer_phone, delivery_line, delivery_landmark,
    delivery_area, delivery_location, distance_km, payment_method, subtotal, delivery_fee, platform_fee, discount, credit_used,
    total, commission_pct, promo_code_id, note_restaurant, note_rider, scheduled_for, prep_time_min, idempotency_key)
  values (cust, (p ->> 'restaurant_id')::uuid, (p ->> 'address_id')::uuid, coalesce(p ->> 'customer_name', ''), coalesce(p ->> 'customer_phone', ''),
    p ->> 'delivery_line', coalesce(p ->> 'delivery_landmark', ''), coalesce(p ->> 'delivery_area', ''),
    st_setsrid(st_makepoint((p ->> 'lng')::float8, (p ->> 'lat')::float8), 4326)::geography,
    (p ->> 'distance_km')::numeric, (p ->> 'payment_method')::payment_method, (p ->> 'subtotal')::int, (p ->> 'delivery_fee')::int,
    (p ->> 'platform_fee')::int, (p ->> 'discount')::int, credit, (p ->> 'total')::int, (p ->> 'commission_pct')::numeric,
    nullif(p ->> 'promo_code_id', '')::uuid, coalesce(p ->> 'note_restaurant', ''), coalesce(p ->> 'note_rider', ''),
    nullif(p ->> 'scheduled_for', '')::timestamptz, (p ->> 'prep_time_min')::int, p ->> 'idempotency_key')
  on conflict (customer_id, idempotency_key) do nothing
  returning * into o;

  if o.id is null then -- lost a race with an identical request: return the winner
    select * into o from orders where customer_id = cust and idempotency_key = p ->> 'idempotency_key';
    return o;
  end if;

  for it in select * from jsonb_array_elements(p -> 'items') loop
    insert into order_items (order_id, item_id, name, variant_name, addons, spice_level, instructions, qty, unit_price, line_total)
    values (o.id, (it ->> 'item_id')::uuid, it ->> 'name', it ->> 'variant_name', coalesce(it -> 'addons', '[]'),
      it ->> 'spice_level', coalesce(it ->> 'instructions', ''), (it ->> 'qty')::int, (it ->> 'unit_price')::int, (it ->> 'line_total')::int);
  end loop;

  if credit > 0 then
    update profiles set credit_balance = credit_balance - credit where id = cust and credit_balance >= credit;
    if not found then raise exception 'insufficient_credit'; end if;
  end if;
  if o.promo_code_id is not null then
    insert into promo_redemptions (promo_id, order_id, user_id) values (o.promo_code_id, o.id, cust);
  end if;
  return o;
end $$;

-- ── promo codes ─────────────────────────────────────────────────────
create or replace function public.validate_promo(p_code text, p_restaurant uuid, p_user uuid default auth.uid())
returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare pc promo_codes; used int; mine int;
begin
  select * into pc from promo_codes where code = upper(trim(p_code)) and active
    and starts_at <= now() and (ends_at is null or ends_at > now())
    and (restaurant_id is null or restaurant_id = p_restaurant);
  if not found then return jsonb_build_object('ok', false, 'reason', 'invalid'); end if;
  select count(*) into used from promo_redemptions where promo_id = pc.id;
  if pc.usage_limit is not null and used >= pc.usage_limit then return jsonb_build_object('ok', false, 'reason', 'used_up'); end if;
  select count(*) into mine from promo_redemptions where promo_id = pc.id and user_id = p_user;
  if mine >= pc.per_user_limit then return jsonb_build_object('ok', false, 'reason', 'already_used'); end if;
  return jsonb_build_object('ok', true, 'id', pc.id, 'kind', pc.kind, 'value', pc.value, 'max_discount', pc.max_discount, 'min_order', pc.min_order);
end $$;

-- ── discovery & Food Finder ─────────────────────────────────────────
create or replace function public.discover_restaurants(p_lat float8, p_lng float8)
returns table (id uuid, slug text, name text, name_ur text, cover_url text, logo_url text, cuisines text[], price_level smallint,
  rating_avg numeric, rating_count int, distance_km numeric, eta_min int, delivery_fee int, min_order int,
  is_open boolean, is_busy boolean, accepting boolean, is_featured boolean, has_deal boolean, ordered_before boolean)
language sql stable security definer set search_path = public, extensions as $$
  with pt as (select st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography g),
  rs as (
    select r.*, st_distance(r.location, (select g from pt)) / 1000.0 as km
    from restaurants r where r.status = 'approved' and r.plan = 'marketplace'
  )
  select rs.id, rs.slug, rs.name, rs.name_ur, rs.cover_url, rs.logo_url, rs.cuisines, rs.price_level,
    rs.rating_avg, rs.rating_count, round(rs.km::numeric, 2),
    (rs.prep_time_min + round(rs.km * 4) + 5 + case when rs.is_busy then 15 else 0 end)::int,
    delivery_fee_for(rs.km::numeric), rs.min_order,
    is_open_at(rs.hours, rs.holidays) and not rs.is_paused, rs.is_busy, restaurant_accepting(rs.id),
    exists (select 1 from featured_slots f where f.restaurant_id = rs.id and now() between f.starts_at and f.ends_at),
    exists (select 1 from promo_codes pc where pc.restaurant_id = rs.id and pc.active and (pc.ends_at is null or pc.ends_at > now())),
    exists (select 1 from orders o where o.restaurant_id = rs.id and o.customer_id = auth.uid() and o.status = 'delivered')
  from rs where rs.km * 1000 <= rs.delivery_radius_m
$$;

/** Raw candidates for the Food Finder; packages/shared/foodFinder.ts filters & ranks them. */
create or replace function public.food_finder_candidates(p_lat float8, p_lng float8)
returns table (item_id uuid, item_name text, item_name_ur text, price int, image_url text, restaurant_id uuid,
  in_stock boolean, available_now boolean, dish_type_ids uuid[], restaurant_name text, rating_avg numeric, rating_count int,
  eta_min int, distance_km numeric, delivery_fee int, cover_url text, accepting boolean, delivers boolean)
language sql stable security definer set search_path = public, extensions as $$
  with pt as (select st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography g),
  rs as (
    select r.*, st_distance(r.location, (select g from pt)) / 1000.0 as km
    from restaurants r where r.status = 'approved' and r.plan = 'marketplace'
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

/** Dish types that exist right now for a location — zero-match types are never returned. */
create or replace function public.available_dish_types(p_lat float8, p_lng float8)
returns table (dish_type_id uuid, group_id text, slug text, name_en text, name_ur text, icon text, sort int, restaurant_count bigint, item_count bigint)
language sql stable security definer set search_path = public, extensions as $$
  select dt.id, dt.group_id, dt.slug, dt.name_en, dt.name_ur, dt.icon, dt.sort,
    count(distinct c.restaurant_id), count(distinct c.item_id)
  from food_finder_candidates(p_lat, p_lng) c
  join unnest(c.dish_type_ids) as t(id) on true
  join dish_types dt on dt.id = t.id and dt.active
  where c.accepting and c.delivers and c.in_stock and c.available_now
  group by dt.id
  order by dt.group_id, dt.sort
$$;

create or replace function public.available_dish_types_for_address(p_address uuid)
returns table (dish_type_id uuid, group_id text, slug text, name_en text, name_ur text, icon text, sort int, restaurant_count bigint, item_count bigint)
language sql stable security definer set search_path = public, extensions as $$
  select a.* from addresses ad, lateral available_dish_types(st_y(ad.location::geometry), st_x(ad.location::geometry)) a
  where ad.id = p_address and ad.user_id = auth.uid()
$$;

create or replace function public.search_menu(p_q text, p_lat float8, p_lng float8)
returns table (item_id uuid, item_name text, price int, image_url text, restaurant_id uuid, restaurant_name text)
language sql stable security definer set search_path = public, extensions as $$
  select c.item_id, c.item_name, c.price, c.image_url, c.restaurant_id, c.restaurant_name
  from food_finder_candidates(p_lat, p_lng) c
  where c.in_stock and (c.item_name ilike '%' || p_q || '%' or c.restaurant_name ilike '%' || p_q || '%')
  order by c.accepting desc, c.rating_avg desc limit 40
$$;

-- ── menu management ─────────────────────────────────────────────────
-- Items can't exist untagged: checked at COMMIT so item + tags can be written in one transaction.
create or replace function public.check_item_tagged() returns trigger
language plpgsql as $$
declare iid uuid;
begin
  -- to_jsonb() avoids plpgsql binding old.item_id against the menu_items row type
  if tg_table_name = 'menu_items' then iid := new.id; else iid := (to_jsonb(old) ->> 'item_id')::uuid; end if;
  if exists (select 1 from menu_items where id = iid)
     and not exists (select 1 from menu_item_dish_types where item_id = iid) then
    raise exception 'menu_item_untagged: every item needs at least one Food Finder dish type';
  end if;
  return null;
end $$;
create constraint trigger menu_items_tagged after insert or update on public.menu_items
  deferrable initially deferred for each row execute function public.check_item_tagged();
create constraint trigger menu_item_tags_kept after delete on public.menu_item_dish_types
  deferrable initially deferred for each row execute function public.check_item_tagged();

-- dish types must belong to the item's group
create or replace function public.check_item_tag_group() returns trigger
language plpgsql as $$
begin
  if (select group_id from dish_types where id = new.dish_type_id) <> (select dish_group_id from menu_items where id = new.item_id) then
    raise exception 'dish_type_group_mismatch';
  end if;
  return new;
end $$;
create trigger menu_item_tag_group before insert on public.menu_item_dish_types for each row execute function public.check_item_tag_group();

/** Create/update an item with variants, add-ons and Food Finder tags atomically. */
create or replace function public.upsert_menu_item(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare
  iid uuid := nullif(p ->> 'id', '')::uuid;
  cat menu_categories;
  x jsonb; n int := 0;
begin
  select * into cat from menu_categories where id = (p ->> 'category_id')::uuid;
  if not found then raise exception 'category_not_found'; end if;
  if not is_staff_of(cat.restaurant_id, array['owner', 'manager']::staff_role[]) then raise exception 'forbidden'; end if;
  if coalesce(p ->> 'dish_group_id', '') = '' or jsonb_array_length(coalesce(p -> 'dish_type_ids', '[]')) = 0 then
    raise exception 'menu_item_untagged: pick a Food Finder group and at least one dish type';
  end if;
  if iid is null then
    insert into menu_items (restaurant_id, category_id, name, name_ur, description, image_url, base_price, dish_group_id, is_popular, in_stock, available_from, available_to, sort)
    values (cat.restaurant_id, cat.id, p ->> 'name', nullif(p ->> 'name_ur', ''), coalesce(p ->> 'description', ''), nullif(p ->> 'image_url', ''),
      (p ->> 'base_price')::int, p ->> 'dish_group_id', coalesce((p ->> 'is_popular')::boolean, false), coalesce((p ->> 'in_stock')::boolean, true),
      nullif(p ->> 'available_from', '')::time, nullif(p ->> 'available_to', '')::time,
      coalesce((select max(sort) + 1 from menu_items where category_id = cat.id), 0))
    returning id into iid;
  else
    update menu_items set category_id = cat.id, name = p ->> 'name', name_ur = nullif(p ->> 'name_ur', ''), description = coalesce(p ->> 'description', ''),
      image_url = nullif(p ->> 'image_url', ''), base_price = (p ->> 'base_price')::int, dish_group_id = p ->> 'dish_group_id',
      is_popular = coalesce((p ->> 'is_popular')::boolean, false), in_stock = coalesce((p ->> 'in_stock')::boolean, true),
      available_from = nullif(p ->> 'available_from', '')::time, available_to = nullif(p ->> 'available_to', '')::time, updated_at = now()
    where id = iid and restaurant_id = cat.restaurant_id;
    if not found then raise exception 'item_not_found'; end if;
  end if;
  delete from item_variants where item_id = iid;
  delete from item_addons where item_id = iid;
  delete from menu_item_dish_types where item_id = iid;
  for x in select * from jsonb_array_elements(coalesce(p -> 'variants', '[]')) loop
    insert into item_variants (item_id, name, price, is_default, sort) values (iid, x ->> 'name', (x ->> 'price')::int, coalesce((x ->> 'is_default')::boolean, false), n);
    n := n + 1;
  end loop;
  n := 0;
  for x in select * from jsonb_array_elements(coalesce(p -> 'addons', '[]')) loop
    insert into item_addons (item_id, name, price, max_qty, sort) values (iid, x ->> 'name', (x ->> 'price')::int, coalesce((x ->> 'max_qty')::int, 1), n);
    n := n + 1;
  end loop;
  insert into menu_item_dish_types (item_id, dish_type_id) select iid, (v #>> '{}')::uuid from jsonb_array_elements(p -> 'dish_type_ids') v;
  return iid;
end $$;

create or replace function public.set_item_stock(p_item uuid, p_in_stock boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  update menu_items set in_stock = p_in_stock, updated_at = now() where id = p_item and is_staff_of(restaurant_id);
  if not found then raise exception 'forbidden'; end if;
end $$;

create or replace function public.reorder_categories(p_ids uuid[]) returns void
language plpgsql security definer set search_path = public as $$
declare i int;
begin
  for i in 1 .. coalesce(array_length(p_ids, 1), 0) loop
    update menu_categories set sort = i where id = p_ids[i] and is_staff_of(restaurant_id, array['owner', 'manager']::staff_role[]);
  end loop;
end $$;

create or replace function public.set_restaurant_flags(p_restaurant uuid, p_busy boolean, p_paused boolean) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_staff_of(p_restaurant) then raise exception 'forbidden'; end if;
  update restaurants set is_busy = coalesce(p_busy, is_busy), is_paused = coalesce(p_paused, is_paused), updated_at = now() where id = p_restaurant;
end $$;

-- ── riders ──────────────────────────────────────────────────────────
create or replace function public.new_rider_code(p_rider uuid) returns text
language plpgsql security definer set search_path = public, extensions as $$
declare
  alphabet text := '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';
  b bytea := gen_random_bytes(8);
  s text := '';
  code text;
begin
  update rider_codes set revoked_at = now() where rider_id = p_rider and redeemed_at is null and revoked_at is null;
  for i in 0 .. 7 loop s := s || substr(alphabet, (get_byte(b, i) & 31) + 1, 1); end loop;
  code := 'EON-' || substr(s, 1, 4) || '-' || substr(s, 5, 4);
  insert into rider_codes (rider_id, code_hash, code_hint, expires_at, created_by)
  values (p_rider, encode(digest(code, 'sha256'), 'hex'), right(code, 4), now() + interval '48 hours', auth.uid());
  return code;
end $$;
revoke execute on function public.new_rider_code(uuid) from public, anon, authenticated;

/** Signs a rider out everywhere by deleting their auth user (sessions + refresh tokens go with it). */
create or replace function public.sign_out_rider(p_rider uuid) returns void
language plpgsql security definer set search_path = public, auth as $$
declare u uuid;
begin
  select user_id into u from riders where id = p_rider;
  update riders set user_id = null, device_id = null, joined_at = null where id = p_rider;
  update orders set rider_id = null where rider_id = p_rider and status in ('accepted', 'preparing', 'ready');
  if u is not null then delete from auth.users where id = u; end if;
end $$;
revoke execute on function public.sign_out_rider(uuid) from public, anon, authenticated;

create or replace function public.add_rider(p_restaurant uuid, p jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare r riders; code text;
begin
  if not is_staff_of(p_restaurant, array['owner', 'manager']::staff_role[]) then raise exception 'forbidden'; end if;
  insert into riders (restaurant_id, full_name, phone, photo_url, bike_number, pay_type, per_delivery_rate)
  values (p_restaurant, p ->> 'full_name', p ->> 'phone', nullif(p ->> 'photo_url', ''), coalesce(p ->> 'bike_number', ''),
    (p ->> 'pay_type')::rider_pay_type, coalesce((p ->> 'per_delivery_rate')::int, 0))
  returning * into r;
  code := new_rider_code(r.id);
  return jsonb_build_object('rider_id', r.id, 'code', code);
end $$;

create or replace function public.update_rider(p_rider uuid, p jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
  update riders set full_name = coalesce(p ->> 'full_name', full_name), phone = coalesce(p ->> 'phone', phone),
    photo_url = case when p ? 'photo_url' then nullif(p ->> 'photo_url', '') else photo_url end,
    bike_number = coalesce(p ->> 'bike_number', bike_number), pay_type = coalesce((p ->> 'pay_type')::rider_pay_type, pay_type),
    per_delivery_rate = coalesce((p ->> 'per_delivery_rate')::int, per_delivery_rate)
  where id = p_rider and is_staff_of(restaurant_id, array['owner', 'manager']::staff_role[]);
  if not found then raise exception 'forbidden'; end if;
end $$;

/** Reset: sign the rider out and issue a fresh single-use code (also re-activates a revoked rider). */
create or replace function public.reset_rider_code(p_rider uuid) returns text
language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  select restaurant_id into rid from riders where id = p_rider;
  if rid is null or not is_staff_of(rid, array['owner', 'manager']::staff_role[]) then raise exception 'forbidden'; end if;
  perform sign_out_rider(p_rider);
  update riders set revoked_at = null where id = p_rider;
  return new_rider_code(p_rider);
end $$;

create or replace function public.revoke_rider(p_rider uuid) returns void
language plpgsql security definer set search_path = public as $$
declare rid uuid;
begin
  select restaurant_id into rid from riders where id = p_rider;
  if rid is null or not is_staff_of(rid, array['owner', 'manager']::staff_role[]) then raise exception 'forbidden'; end if;
  update rider_codes set revoked_at = now() where rider_id = p_rider and redeemed_at is null and revoked_at is null;
  perform sign_out_rider(p_rider);
  update riders set revoked_at = now() where id = p_rider;
end $$;

/** Service-only (redeem-rider-code edge function). Atomic single-use + per-device rate limit. */
create or replace function public.consume_rider_code(p_hash text, p_device text) returns public.riders
language plpgsql security definer set search_path = public as $$
declare rc rider_codes; r riders;
begin
  if (select count(*) from rider_code_attempts where device_id = p_device and not success and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'too_many_attempts';
  end if;
  update rider_codes set redeemed_at = now()
  where code_hash = p_hash and redeemed_at is null and revoked_at is null and expires_at > now()
  returning * into rc;
  if rc.id is null then
    insert into rider_code_attempts (device_id, success) values (p_device, false);
    raise exception 'code_invalid';
  end if;
  select * into r from riders where id = rc.rider_id and revoked_at is null;
  if not found then
    insert into rider_code_attempts (device_id, success) values (p_device, false);
    raise exception 'code_invalid';
  end if;
  insert into rider_code_attempts (device_id, success) values (p_device, true);
  return r;
end $$;
revoke execute on function public.consume_rider_code(text, text) from public, anon, authenticated;

create or replace function public.link_rider_user(p_rider uuid, p_user uuid, p_device text) returns void
language plpgsql security definer set search_path = public as $$
declare old_user uuid;
begin
  select user_id into old_user from riders where id = p_rider;
  update riders set user_id = p_user, device_id = p_device, joined_at = now() where id = p_rider;
  update profiles set role = 'rider', full_name = (select full_name from riders where id = p_rider) where id = p_user;
  if old_user is not null and old_user <> p_user then delete from auth.users where id = old_user; end if;
end $$;
revoke execute on function public.link_rider_user(uuid, uuid, text) from public, anon, authenticated;

/** Rider app calls this on launch/resume: bound device + not revoked, else it signs out. */
create or replace function public.rider_session_check(p_device text) returns jsonb
language sql stable security definer set search_path = public as $$
  select case
    when r.id is null then jsonb_build_object('ok', false, 'reason', 'not_a_rider')
    when r.revoked_at is not null then jsonb_build_object('ok', false, 'reason', 'revoked')
    when r.device_id is distinct from p_device then jsonb_build_object('ok', false, 'reason', 'other_device')
    else jsonb_build_object('ok', true, 'rider_id', r.id)
  end
  from (select 1) x left join riders r on r.user_id = auth.uid()
$$;

create or replace function public.mark_cash_handover(p_rider uuid) returns public.rider_cash_handovers
language plpgsql security definer set search_path = public as $$
declare r riders; h rider_cash_handovers; amt int; cnt int;
begin
  select * into r from riders where id = p_rider;
  if not found or not is_staff_of(r.restaurant_id) then raise exception 'forbidden'; end if;
  select coalesce(sum(total), 0), count(*) into amt, cnt from orders
  where rider_id = p_rider and payment_method = 'cod' and status = 'delivered' and cash_collected_at is not null and cash_handover_id is null;
  if cnt = 0 then raise exception 'nothing_to_hand_over'; end if;
  insert into rider_cash_handovers (rider_id, restaurant_id, amount, order_count, marked_by)
  values (p_rider, r.restaurant_id, amt, cnt, auth.uid()) returning * into h;
  update orders set cash_handover_id = h.id
  where rider_id = p_rider and payment_method = 'cod' and status = 'delivered' and cash_collected_at is not null and cash_handover_id is null;
  return h;
end $$;

/** Safe rider info for the customer tracking screen. */
create or replace function public.get_order_rider(p_order uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('id', r.id, 'full_name', r.full_name, 'phone', r.phone, 'photo_url', r.photo_url, 'bike_number', r.bike_number)
  from orders o join riders r on r.id = o.rider_id
  where o.id = p_order and (o.customer_id = auth.uid() or is_staff_of(o.restaurant_id) or is_admin())
$$;

-- ── reviews ─────────────────────────────────────────────────────────
create or replace function public.submit_review(p jsonb) returns uuid
language plpgsql security definer set search_path = public as $$
declare o orders; rid uuid;
begin
  select * into o from orders where id = (p ->> 'order_id')::uuid and customer_id = auth.uid();
  if not found then raise exception 'forbidden'; end if;
  if o.status <> 'delivered' then raise exception 'not_delivered'; end if;
  insert into reviews (order_id, customer_id, restaurant_id, rider_id, food_rating, rider_rating, tags, rider_tags, comment, photo_url, customer_name)
  values (o.id, o.customer_id, o.restaurant_id, o.rider_id, (p ->> 'food_rating')::smallint, nullif(p ->> 'rider_rating', '')::smallint,
    coalesce(array(select jsonb_array_elements_text(p -> 'tags')), '{}'), coalesce(array(select jsonb_array_elements_text(p -> 'rider_tags')), '{}'),
    coalesce(p ->> 'comment', ''), nullif(p ->> 'photo_url', ''), coalesce(nullif(split_part(o.customer_name, ' ', 1), ''), 'Customer'))
  returning id into rid;
  return rid;
end $$;

create or replace function public.reviews_after_insert() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  update restaurants set
    rating_count = (select count(*) from reviews where restaurant_id = new.restaurant_id),
    rating_avg = (select round(avg(food_rating)::numeric, 2) from reviews where restaurant_id = new.restaurant_id)
  where id = new.restaurant_id;
  return new;
end $$;
create trigger reviews_after_insert after insert on public.reviews for each row execute function public.reviews_after_insert();

create or replace function public.reply_review(p_review uuid, p_reply text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update reviews set reply = p_reply, replied_at = now() where id = p_review and is_staff_of(restaurant_id);
  if not found then raise exception 'forbidden'; end if;
end $$;

-- ── referral & customer helpers ─────────────────────────────────────
create or replace function public.apply_referral(p_code text) returns boolean
language plpgsql security definer set search_path = public as $$
declare ref uuid;
begin
  select id into ref from profiles where referral_code = upper(trim(p_code)) and id <> auth.uid();
  if ref is null then return false; end if;
  update profiles set referred_by = ref where id = auth.uid() and referred_by is null
    and not exists (select 1 from orders where customer_id = auth.uid());
  return found;
end $$;

-- ── reports ─────────────────────────────────────────────────────────
create or replace function public.restaurant_report(p_restaurant uuid, p_from timestamptz, p_to timestamptz) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare res jsonb;
begin
  if not (is_staff_of(p_restaurant) or is_admin()) then raise exception 'forbidden'; end if;
  with d as (select * from orders where restaurant_id = p_restaurant and placed_at between p_from and p_to)
  select jsonb_build_object(
    'orders', (select count(*) from d),
    'delivered', (select count(*) from d where status = 'delivered'),
    'sales', (select coalesce(sum(subtotal), 0) from d where status = 'delivered'),
    'commission', (select coalesce(sum(round(subtotal * commission_pct / 100)), 0) from d where status = 'delivered'),
    'avg_prep_min', (select round(avg(extract(epoch from (ready_at - accepted_at)) / 60)::numeric, 1) from d where ready_at is not null),
    'by_day', (select coalesce(jsonb_agg(x order by x.day), '[]') from (
        select to_char(placed_at at time zone 'Asia/Karachi', 'YYYY-MM-DD') as day, count(*) as orders, sum(subtotal) as sales
        from d where status = 'delivered' group by 1) x),
    'by_hour', (select coalesce(jsonb_agg(x order by x.hour), '[]') from (
        select extract(hour from placed_at at time zone 'Asia/Karachi')::int as hour, count(*) as orders from d group by 1) x),
    'top_items', (select coalesce(jsonb_agg(x), '[]') from (
        select oi.name, sum(oi.qty) as qty, sum(oi.line_total) as sales from order_items oi join d on d.id = oi.order_id
        where d.status = 'delivered' group by oi.name order by 2 desc limit 10) x)
  ) into res;
  return res;
end $$;

create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  return jsonb_build_object(
    'orders_today', (select count(*) from orders where placed_at >= date_trunc('day', now() at time zone 'Asia/Karachi') at time zone 'Asia/Karachi'),
    'gmv_today', (select coalesce(sum(total), 0) from orders where status = 'delivered' and placed_at >= date_trunc('day', now() at time zone 'Asia/Karachi') at time zone 'Asia/Karachi'),
    'active_orders', (select count(*) from orders where status not in ('delivered', 'rejected', 'cancelled')),
    'pending_restaurants', (select count(*) from restaurants where status = 'pending'),
    'open_complaints', (select count(*) from complaints where status in ('open', 'in_review')),
    'customers', (select count(*) from profiles where role = 'customer'),
    'waitlist', (select jsonb_object_agg(vertical, n) from (select vertical, count(*) n from waitlist_interest group by vertical) w)
  );
end $$;

create or replace function public.admin_set_restaurant_status(p_restaurant uuid, p_status public.restaurant_status, p_reason text default null) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  update restaurants set status = p_status, updated_at = now() where id = p_restaurant;
  insert into audit_log (actor_id, action, entity, entity_id, details)
  values (auth.uid(), 'set_status', 'restaurants', p_restaurant::text, jsonb_build_object('status', p_status, 'reason', p_reason));
end $$;

create or replace function public.admin_resolve_complaint(p_id uuid, p_status public.complaint_status, p_resolution text, p_refund int, p_credit int) returns void
language plpgsql security definer set search_path = public as $$
declare c complaints;
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  update complaints set status = p_status, resolution = p_resolution, refund_amount = coalesce(p_refund, 0), credit_amount = coalesce(p_credit, 0),
    resolved_by = auth.uid(), resolved_at = case when p_status in ('resolved', 'rejected') then now() end
  where id = p_id returning * into c;
  if coalesce(p_credit, 0) > 0 then
    update profiles set credit_balance = credit_balance + p_credit where id = c.customer_id;
  end if;
  insert into notifications (user_id, title, body, data)
  values (c.customer_id, 'Update on your report', coalesce(p_resolution, p_status::text), jsonb_build_object('complaint_id', c.id));
  insert into audit_log (actor_id, action, entity, entity_id, details)
  values (auth.uid(), 'resolve', 'complaints', p_id::text, jsonb_build_object('status', p_status, 'refund', p_refund, 'credit', p_credit));
end $$;

-- generic audit trail for admin-managed tables
create or replace function public.audit_admin_change() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if is_admin() then
    insert into audit_log (actor_id, action, entity, entity_id, details)
    values (auth.uid(), lower(tg_op), tg_table_name, coalesce(to_jsonb(new), to_jsonb(old)) ->> 'id',
      case when tg_op = 'DELETE' then to_jsonb(old) else to_jsonb(new) end);
  end if;
  return coalesce(new, old);
end $$;
do $$ declare t text; begin
  foreach t in array array['fee_settings', 'dish_groups', 'dish_types', 'zones', 'areas', 'promo_codes', 'banners', 'featured_slots', 'app_settings'] loop
    execute format('create trigger audit_%1$s after insert or update or delete on public.%1$s for each row execute function public.audit_admin_change()', t);
  end loop;
end $$;

-- ── new auth users get a profile (role comes from app_metadata, never user input) ──
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare r user_role := coalesce(nullif(new.raw_app_meta_data ->> 'role', '')::user_role, 'customer');
begin
  insert into profiles (id, role, full_name, phone)
  values (new.id, r, nullif(new.raw_user_meta_data ->> 'full_name', ''),
    case when r = 'customer' then nullif(new.raw_user_meta_data ->> 'phone', '') end)
  on conflict (id) do nothing;
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();

-- ── Edge-function support (added after review) ──────────────────────────
-- consume_rider_code used to RAISE after logging a failed attempt, which rolled the log back,
-- so the rate limit never counted. It now returns a result and the attempt row is kept.
alter table public.rider_code_attempts add column if not exists ip text;
create index if not exists rider_code_attempts_ip_idx on public.rider_code_attempts (ip, created_at);
drop function if exists public.consume_rider_code(text, text);
create or replace function public.consume_rider_code(p_hash text, p_device text, p_ip text default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare rc rider_codes; r riders;
begin
  if (select count(*) from rider_code_attempts where not success and created_at > now() - interval '1 hour'
        and (device_id = p_device or (p_ip is not null and ip = p_ip))) >= 10 then
    return jsonb_build_object('ok', false, 'reason', 'too_many_attempts');
  end if;
  update rider_codes set redeemed_at = now()
  where code_hash = p_hash and redeemed_at is null and revoked_at is null and expires_at > now()
  returning * into rc;
  if rc.id is not null then select * into r from riders where id = rc.rider_id and revoked_at is null; end if;
  if r.id is null then
    insert into rider_code_attempts (device_id, ip, success) values (p_device, p_ip, false);
    return jsonb_build_object('ok', false, 'reason', 'code_invalid');
  end if;
  insert into rider_code_attempts (device_id, ip, success) values (p_device, p_ip, true);
  return jsonb_build_object('ok', true, 'rider_id', r.id, 'full_name', r.full_name, 'restaurant_id', r.restaurant_id);
end $$;
revoke execute on function public.consume_rider_code(text, text, text) from public, anon, authenticated;

/** Service-only: everything place-order needs about a restaurant + address, computed in PostGIS. */
create or replace function public.order_context(p_restaurant uuid, p_address uuid, p_user uuid) returns jsonb
language sql stable security definer set search_path = public, extensions as $$
  select jsonb_build_object(
    'restaurant_id', r.id, 'restaurant_name', r.name, 'plan', r.plan, 'min_order', r.min_order, 'prep_time_min', r.prep_time_min,
    'hours', r.hours, 'holidays', r.holidays, 'is_busy', r.is_busy,
    'accepting', restaurant_accepting(r.id),
    'distance_km', round((st_distance(r.location, a.location) / 1000)::numeric, 2),
    'in_radius', st_dwithin(r.location, a.location, r.delivery_radius_m),
    'address_line', a.line, 'landmark', a.landmark, 'area', coalesce(ar.name, ''),
    'lat', st_y(a.location::geometry), 'lng', st_x(a.location::geometry),
    'customer_name', coalesce(p.full_name, ''), 'customer_phone', coalesce(p.phone, ''), 'credit_balance', p.credit_balance)
  from restaurants r
  join addresses a on a.id = p_address and a.user_id = p_user
  join profiles p on p.id = p_user
  left join areas ar on ar.id = a.area_id
  where r.id = p_restaurant and r.status = 'approved'
$$;
revoke execute on function public.order_context(uuid, uuid, uuid) from public, anon, authenticated;

/** Admin map: areas with lat/lng (PostgREST would return raw geography). */
create or replace function public.admin_areas_geo() returns table (id uuid, zone_id uuid, name text, lat float8, lng float8)
language sql stable security definer set search_path = public, extensions as $$
  select a.id, a.zone_id, a.name, st_y(a.center::geometry), st_x(a.center::geometry) from areas a where is_admin() order by a.sort
$$;
revoke execute on function public.admin_areas_geo() from public, anon;
grant execute on function public.admin_areas_geo() to authenticated;
