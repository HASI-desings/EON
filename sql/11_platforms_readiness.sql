-- 11 · Customer phone types for the admin dashboard + "why can't customers order?" for restaurants.
-- Run after 10_google_profile.sql.

-- ── Which phone each customer uses ─────────────────────────────────────────────
-- The customer apps never send their platform, but every sign-in/refresh records a user agent in
-- auth.sessions: the iPhone app shows up as "EON/… CFNetwork/… Darwin/…", Android as "okhttp/…".
-- A trigger copies that onto the profile, so the count survives sign-outs (sessions get deleted).
alter table public.profiles add column if not exists app_platform text check (app_platform in ('android', 'ios'));

create or replace function public.platform_from_agent(p_agent text) returns text
language sql immutable set search_path = public as $$
  select case
    when p_agent ~* '(cfnetwork|darwin|iphone|ipad)' and p_agent !~* 'macintosh' then 'ios'
    when p_agent ~* '(okhttp|android|dalvik)' then 'android'
  end
$$;

create or replace function public.track_session_platform() returns trigger
language plpgsql security definer set search_path = public as $$
declare pf text := platform_from_agent(new.user_agent);
begin
  if pf is not null then
    update profiles set app_platform = pf where id = new.user_id and app_platform is distinct from pf;
  end if;
  return new;
end $$;
revoke all on function public.track_session_platform() from public, anon, authenticated;

drop trigger if exists on_session_platform on auth.sessions;
create trigger on_session_platform after insert or update of user_agent on auth.sessions
  for each row execute function public.track_session_platform();

-- backfill from sessions that exist now (newest session wins)
update public.profiles p set app_platform = s.pf
from (select distinct on (user_id) user_id, platform_from_agent(user_agent) pf
      from auth.sessions where platform_from_agent(user_agent) is not null
      order by user_id, coalesce(refreshed_at, updated_at, created_at) desc) s
where s.user_id = p.id;

-- Customers = people using the customer app: not restaurant staff, not riders, not admins.
create or replace function public.admin_stats() returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare c record;
begin
  if not is_admin() then raise exception 'forbidden'; end if;
  select count(*) total,
         count(*) filter (where p.app_platform = 'android') android,
         count(*) filter (where p.app_platform = 'ios') ios
    into c
    from profiles p
   where p.role = 'customer'
     and not exists (select 1 from restaurant_staff s where s.user_id = p.id)
     and not exists (select 1 from riders r where r.user_id = p.id);
  return jsonb_build_object(
    'orders_today', (select count(*) from orders where placed_at >= date_trunc('day', now() at time zone 'Asia/Karachi') at time zone 'Asia/Karachi'),
    'gmv_today', (select coalesce(sum(total), 0) from orders where status = 'delivered' and placed_at >= date_trunc('day', now() at time zone 'Asia/Karachi') at time zone 'Asia/Karachi'),
    'active_orders', (select count(*) from orders where status not in ('delivered', 'rejected', 'cancelled')),
    'pending_restaurants', (select count(*) from restaurants where status = 'pending'),
    'open_complaints', (select count(*) from complaints where status in ('open', 'in_review')),
    'customers', c.total,
    'customers_android', c.android,
    'customers_ios', c.ios,
    'customers_unknown', c.total - c.android - c.ios,
    'waitlist', (select jsonb_object_agg(vertical, n) from (select vertical, count(*) n from waitlist_interest group by vertical) w)
  );
end $$;

-- ── Restaurant: can customers order right now, and if not, why? ────────────────
-- Mirrors restaurant_accepting() reason by reason, so the app can say exactly what to fix.
create or replace function public.restaurant_readiness(p_restaurant uuid) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare r restaurants; riders_added int; riders_joined int;
begin
  if not (is_staff_of(p_restaurant) or is_admin()) then raise exception 'forbidden'; end if;
  select * into r from restaurants where id = p_restaurant;
  if not found then raise exception 'not_found'; end if;
  select count(*), count(*) filter (where joined_at is not null)
    into riders_added, riders_joined
    from riders where restaurant_id = p_restaurant and revoked_at is null;
  return jsonb_build_object(
    'accepting', restaurant_accepting(p_restaurant),
    'approved', r.status = 'approved',
    'paused', r.is_paused,
    'busy', r.is_busy,
    'open_now', is_open_at(r.hours, r.holidays),
    'riders_added', riders_added,
    'riders_joined', riders_joined
  );
end $$;
revoke all on function public.restaurant_readiness(uuid) from public, anon;
grant execute on function public.restaurant_readiness(uuid) to authenticated;
