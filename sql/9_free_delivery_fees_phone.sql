-- ── Free delivery (per restaurant) ────────────────────────────────────
alter table public.restaurants add column if not exists free_delivery boolean not null default false;
grant update (free_delivery) on public.restaurants to authenticated;

-- ── Platform fee: Rs 20 ──────────────────────────────────────────────
alter table public.fee_settings alter column platform_fee set default 20;
update public.fee_settings set platform_fee = 20, updated_at = now() where id = 1;

-- ── Restaurant phone: any staff member of the restaurant may set it ────
create or replace function public.set_restaurant_phone(p_restaurant uuid, p_phone text) returns text
language plpgsql security definer set search_path = public as $$
declare d text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g');
begin
  if not (is_staff_of(p_restaurant) or is_admin()) then raise exception 'forbidden'; end if;
  if d !~ '^(92|0)?(3\d{9}|[1-9]\d{8,9})$' then raise exception 'invalid_phone'; end if;
  update restaurants set phone = trim(p_phone), updated_at = now() where id = p_restaurant;
  return trim(p_phone);
end $$;
revoke all on function public.set_restaurant_phone(uuid, text) from public, anon;
grant execute on function public.set_restaurant_phone(uuid, text) to authenticated;

-- ── Riders removed under the old rules: delete them completely ─────────
delete from public.riders where revoked_at is not null;

-- ── Customer list: every approved restaurant within 50 km (all three towns),
--    nearest first; `delivers` still says whether it reaches the customer. ──
drop function if exists public.discover_restaurants(double precision, double precision);
create function public.discover_restaurants(p_lat double precision, p_lng double precision)
returns table(id uuid, slug text, name text, name_ur text, cover_url text, logo_url text, cuisines text[], price_level smallint,
  rating_avg numeric, rating_count integer, distance_km numeric, eta_min integer, delivery_fee integer, min_order integer,
  is_open boolean, is_busy boolean, accepting boolean, is_featured boolean, has_deal boolean, ordered_before boolean,
  delivers boolean, free_delivery boolean)
language sql stable security definer set search_path to 'public', 'extensions' as $function$
  with pt as (select st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography g),
  rs as (
    select r.*, st_distance(r.location, (select g from pt)) / 1000.0 as km
    from restaurants r
    where r.status = 'approved' and st_dwithin(r.location, (select g from pt), 50000)
  )
  select rs.id, rs.slug, rs.name, rs.name_ur, rs.cover_url, rs.logo_url, rs.cuisines, rs.price_level,
    rs.rating_avg, rs.rating_count, round(rs.km::numeric, 2),
    (rs.prep_time_min + round(rs.km * 4) + 5 + case when rs.is_busy then 15 else 0 end)::int,
    case when rs.free_delivery then 0 else delivery_fee_for(rs.km::numeric) end, rs.min_order,
    is_open_at(rs.hours, rs.holidays) and not rs.is_paused, rs.is_busy, restaurant_accepting(rs.id),
    exists (select 1 from featured_slots f where f.restaurant_id = rs.id and now() between f.starts_at and f.ends_at),
    exists (select 1 from promo_codes pc where pc.restaurant_id = rs.id and pc.active and (pc.ends_at is null or pc.ends_at > now())),
    exists (select 1 from orders o where o.restaurant_id = rs.id and o.customer_id = auth.uid() and o.status = 'delivered'),
    rs.km * 1000 <= rs.delivery_radius_m,
    rs.free_delivery
  from rs
  order by rs.km
$function$;
grant execute on function public.discover_restaurants(double precision, double precision) to anon, authenticated;

create or replace function public.food_finder_candidates(p_lat double precision, p_lng double precision)
returns table(item_id uuid, item_name text, item_name_ur text, price integer, image_url text, restaurant_id uuid, in_stock boolean,
  available_now boolean, dish_type_ids uuid[], restaurant_name text, rating_avg numeric, rating_count integer, eta_min integer,
  distance_km numeric, delivery_fee integer, cover_url text, accepting boolean, delivers boolean)
language sql stable security definer set search_path to 'public', 'extensions' as $function$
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
    round(ok.km::numeric, 2), case when ok.free_delivery then 0 else delivery_fee_for(ok.km::numeric) end, ok.cover_url, ok.acc, true
  from menu_items i join ok on ok.id = i.restaurant_id
$function$;
