-- ════════════════════════════════════════════════════════════════════
-- EON · 3 · Row Level Security (every table) + column grants
-- Rules: customers see only their own data · riders see only orders their
-- own restaurant assigned to them · staff see only their own restaurant.
-- All order writes go through RPCs / edge functions (no direct UPDATE).
-- ════════════════════════════════════════════════════════════════════
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', t);
  end loop;
end $$;

-- service-only functions
revoke execute on function public.create_order(jsonb) from public, anon, authenticated;
grant execute on function public.create_order(jsonb) to service_role;

-- ── column-level write protection ───────────────────────────────────
revoke update on public.profiles from anon, authenticated;
grant update (full_name, avatar_url, locale, expo_push_token) on public.profiles to authenticated;
revoke update on public.restaurants from anon, authenticated;
grant update (name, name_ur, description, phone, logo_url, cover_url, address_line, area_id, location, cuisines, price_level, min_order,
  delivery_radius_m, prep_time_min, hours, holidays, is_busy, is_paused, auto_print, setup_complete, updated_at) on public.restaurants to authenticated;
revoke insert, update, delete on public.orders, public.order_items, public.order_events, public.riders, public.rider_codes,
  public.reviews, public.promo_redemptions, public.rider_cash_handovers, public.audit_log, public.rider_code_attempts from anon, authenticated;

-- ── settings ────────────────────────────────────────────────────────
create policy "public read safe settings" on public.app_settings for select using (key in ('app_env', 'support_whatsapp', 'faq', 'referral_bonus'));
create policy "admin all settings" on public.app_settings for all using (is_admin()) with check (is_admin());
create policy "read fees" on public.fee_settings for select using (true);
create policy "admin fees" on public.fee_settings for all using (is_admin()) with check (is_admin());

-- ── profiles & addresses ────────────────────────────────────────────
create policy "own profile" on public.profiles for select using (id = auth.uid() or is_admin());
create policy "update own profile" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "own addresses" on public.addresses for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "admin read addresses" on public.addresses for select using (is_admin());

-- ── geography ───────────────────────────────────────────────────────
create policy "read zones" on public.zones for select using (true);
create policy "admin zones" on public.zones for all using (is_admin()) with check (is_admin());
create policy "read areas" on public.areas for select using (true);
create policy "admin areas" on public.areas for all using (is_admin()) with check (is_admin());

-- ── restaurants ─────────────────────────────────────────────────────
create policy "read approved or own restaurants" on public.restaurants for select
  using (status = 'approved' or is_staff_of(id) or is_admin());
create policy "owners manage restaurant" on public.restaurants for update
  using (is_staff_of(id, array['owner', 'manager']::staff_role[])) with check (is_staff_of(id, array['owner', 'manager']::staff_role[]));
create policy "admin restaurants" on public.restaurants for all using (is_admin()) with check (is_admin());

create policy "read staff of my restaurant" on public.restaurant_staff for select
  using (user_id = auth.uid() or is_staff_of(restaurant_id) or is_admin());
create policy "owner removes staff" on public.restaurant_staff for delete
  using (is_staff_of(restaurant_id, array['owner']::staff_role[]) and user_id <> auth.uid());

-- ── riders ──────────────────────────────────────────────────────────
create policy "staff and self read riders" on public.riders for select
  using (is_staff_of(restaurant_id) or user_id = auth.uid() or is_admin());
create policy "staff read rider codes" on public.rider_codes for select
  using (exists (select 1 from riders r where r.id = rider_id and is_staff_of(r.restaurant_id)));
create policy "admin read attempts" on public.rider_code_attempts for select using (is_admin());
create policy "read cash handovers" on public.rider_cash_handovers for select
  using (is_staff_of(restaurant_id) or rider_id = current_rider_id() or is_admin());

-- ── menu & taxonomy ─────────────────────────────────────────────────
create policy "read dish groups" on public.dish_groups for select using (true);
create policy "admin dish groups" on public.dish_groups for all using (is_admin()) with check (is_admin());
create policy "read dish types" on public.dish_types for select using (true);
create policy "admin dish types" on public.dish_types for all using (is_admin()) with check (is_admin());

create policy "read menu categories" on public.menu_categories for select
  using (exists (select 1 from restaurants r where r.id = restaurant_id));
create policy "staff write categories" on public.menu_categories for all
  using (is_staff_of(restaurant_id, array['owner', 'manager']::staff_role[]))
  with check (is_staff_of(restaurant_id, array['owner', 'manager']::staff_role[]));

create policy "read menu items" on public.menu_items for select
  using (exists (select 1 from restaurants r where r.id = restaurant_id));
create policy "staff delete items" on public.menu_items for delete
  using (is_staff_of(restaurant_id, array['owner', 'manager']::staff_role[]));
revoke insert, update on public.menu_items, public.item_variants, public.item_addons, public.menu_item_dish_types from anon, authenticated;

create policy "read variants" on public.item_variants for select using (exists (select 1 from menu_items i where i.id = item_id));
create policy "read addons" on public.item_addons for select using (exists (select 1 from menu_items i where i.id = item_id));
create policy "read item tags" on public.menu_item_dish_types for select using (exists (select 1 from menu_items i where i.id = item_id));

-- ── orders ──────────────────────────────────────────────────────────
create policy "order parties read" on public.orders for select using (
  customer_id = auth.uid()
  or is_staff_of(restaurant_id)
  or (rider_id is not null and rider_id = current_rider_id())
  or is_admin());
create policy "read order items" on public.order_items for select using (exists (select 1 from orders o where o.id = order_id));
create policy "read order events" on public.order_events for select using (exists (select 1 from orders o where o.id = order_id));
create policy "own promo redemptions" on public.promo_redemptions for select using (user_id = auth.uid() or is_admin());

create policy "rider shares location on own active order" on public.rider_locations for insert with check (
  rider_id = current_rider_id()
  and exists (select 1 from orders o where o.id = order_id and o.rider_id = rider_locations.rider_id and o.status in ('picked_up', 'on_the_way')));
create policy "order parties read locations" on public.rider_locations for select using (exists (select 1 from orders o where o.id = order_id));

create policy "chat read" on public.order_messages for select using (
  exists (select 1 from orders o where o.id = order_id and (
    o.customer_id = auth.uid() or is_admin()
    or (thread = 'restaurant' and is_staff_of(o.restaurant_id))
    or (thread = 'rider' and (o.rider_id = current_rider_id() or is_staff_of(o.restaurant_id))))));
create policy "chat write" on public.order_messages for insert with check (
  sender_id = auth.uid() and exists (select 1 from orders o where o.id = order_id and (
    (sender_role = 'customer' and o.customer_id = auth.uid())
    or (sender_role = 'restaurant' and thread = 'restaurant' and is_staff_of(o.restaurant_id))
    or (sender_role = 'rider' and thread = 'rider' and o.rider_id = current_rider_id()))));

-- ── feedback & marketing ────────────────────────────────────────────
create policy "public reviews" on public.reviews for select using (true);
create policy "admin promos" on public.promo_codes for all using (is_admin()) with check (is_admin());
create policy "read live banners" on public.banners for select using ((active and starts_at <= now() and (ends_at is null or ends_at > now())) or is_admin());
create policy "admin banners" on public.banners for all using (is_admin()) with check (is_admin());
create policy "read featured" on public.featured_slots for select using (true);
create policy "admin featured" on public.featured_slots for all using (is_admin()) with check (is_admin());
create policy "own favorites" on public.favorites for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create policy "own complaints" on public.complaints for select using (customer_id = auth.uid() or is_admin());
create policy "file complaint on own order" on public.complaints for insert with check (
  customer_id = auth.uid() and exists (select 1 from orders o where o.id = order_id and o.customer_id = auth.uid()));
create policy "admin complaints" on public.complaints for update using (is_admin()) with check (is_admin());

create policy "own notifications" on public.notifications for select using (user_id = auth.uid());
create policy "mark own read" on public.notifications for update using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "delete own notifications" on public.notifications for delete using (user_id = auth.uid());
revoke insert on public.notifications from anon, authenticated;
revoke update on public.notifications from anon, authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy "own waitlist" on public.waitlist_interest for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "admin waitlist" on public.waitlist_interest for select using (is_admin());
create policy "admin audit" on public.audit_log for select using (is_admin());

-- ── Function hardening (deny by default, then explicit grants) ─────────
alter function public.is_open_at(jsonb, date[], timestamptz) set search_path = public;
alter function public.item_available_now(time, time, timestamptz) set search_path = public;
alter function public.order_transition_allowed(public.order_status, public.order_status) set search_path = public;
alter function public.actor_transition_allowed(text, public.order_status, public.order_status) set search_path = public;
alter function public.orders_before_update() set search_path = public;
alter function public.check_item_tag_group() set search_path = public;
alter function public.check_item_tagged() set search_path = public;

revoke execute on all functions in schema public from public, anon, authenticated;
alter default privileges in schema public revoke execute on functions from public, anon, authenticated;

-- read helpers used inside RLS policies + public discovery (browsing works signed-out)
grant execute on function
  public.is_admin(), public.is_staff_of(uuid, public.staff_role[]), public.my_restaurant_ids(), public.current_rider_id(),
  public.app_env(), public.is_open_at(jsonb, date[], timestamptz), public.item_available_now(time, time, timestamptz),
  public.restaurant_has_rider(uuid), public.restaurant_accepting(uuid, timestamptz), public.delivery_fee_for(numeric),
  public.order_transition_allowed(public.order_status, public.order_status),
  public.discover_restaurants(double precision, double precision), public.food_finder_candidates(double precision, double precision),
  public.available_dish_types(double precision, double precision), public.search_menu(text, double precision, double precision)
to anon, authenticated;

-- signed-in RPCs (each checks auth.uid() / role internally)
grant execute on function
  public.actor_transition_allowed(text, public.order_status, public.order_status),
  public.transition_order(uuid, public.order_status, text, integer), public.assign_rider(uuid, uuid),
  public.validate_promo(text, uuid, uuid), public.available_dish_types_for_address(uuid),
  public.upsert_menu_item(jsonb), public.set_item_stock(uuid, boolean), public.reorder_categories(uuid[]),
  public.set_restaurant_flags(uuid, boolean, boolean), public.add_rider(uuid, jsonb), public.update_rider(uuid, jsonb),
  public.reset_rider_code(uuid), public.revoke_rider(uuid), public.rider_session_check(text), public.mark_cash_handover(uuid),
  public.get_order_rider(uuid), public.submit_review(jsonb), public.reply_review(uuid, text), public.apply_referral(text),
  public.restaurant_report(uuid, timestamptz, timestamptz), public.admin_stats(),
  public.admin_set_restaurant_status(uuid, public.restaurant_status, text),
  public.admin_resolve_complaint(uuid, public.complaint_status, text, integer, integer)
to authenticated;

-- Plan decides commission + Food Finder visibility: admin-only.
create or replace function public.admin_set_plan(p_restaurant uuid, p_plan public.plan_type) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  update restaurants set plan = p_plan, updated_at = now() where id = p_restaurant;
  insert into audit_log (actor_id, action, entity, entity_id, details) values (auth.uid(), 'set_plan', 'restaurants', p_restaurant::text, jsonb_build_object('plan', p_plan));
end $$;
revoke execute on function public.admin_set_plan(uuid, public.plan_type) from public, anon;
grant execute on function public.admin_set_plan(uuid, public.plan_type) to authenticated;
