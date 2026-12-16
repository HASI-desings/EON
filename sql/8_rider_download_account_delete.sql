-- ── Rider app download password ──────────────────────────────────────
-- The admin sets one password; the public download site sends it to the `rider-download`
-- edge function, which checks it here and only then hands out the rider APK link.
-- Only a bcrypt hash is stored, in a table nobody can read through the API.
create table if not exists public.private_settings (
  key        text primary key,
  value      text not null,
  updated_at timestamptz not null default now()
);
alter table public.private_settings enable row level security; -- no policies: API roles see nothing

-- Failed attempts, per caller fingerprint (IP), for brute-force protection.
create table if not exists public.download_attempts (
  id  bigint generated always as identity primary key,
  who text not null,
  ok  boolean not null,
  at  timestamptz not null default now()
);
create index if not exists download_attempts_who_at on public.download_attempts (who, at desc);
alter table public.download_attempts enable row level security;

create or replace function public.set_rider_download_password(p_password text) returns timestamptz
language plpgsql security definer set search_path = public, extensions as $$
declare t timestamptz := now();
begin
  if not is_admin() then raise exception 'not_allowed'; end if;
  if p_password is null or length(p_password) < 6 then raise exception 'password_too_short'; end if;
  if length(p_password) > 72 then raise exception 'password_too_long'; end if;
  insert into private_settings (key, value, updated_at)
  values ('rider_download_password', crypt(p_password, gen_salt('bf', 10)), t)
  on conflict (key) do update set value = excluded.value, updated_at = t;
  insert into audit_log (actor_id, action, entity, details)
  values (auth.uid(), 'rider_download_password_set', 'app_settings', '{}'::jsonb);
  return t;
end $$;

create or replace function public.clear_rider_download_password() returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not_allowed'; end if;
  delete from private_settings where key = 'rider_download_password';
  insert into audit_log (actor_id, action, entity, details)
  values (auth.uid(), 'rider_download_password_cleared', 'app_settings', '{}'::jsonb);
end $$;

-- For the admin screen: is a password set, and since when (never the hash).
create or replace function public.rider_download_password_status() returns jsonb
language plpgsql stable security definer set search_path = public as $$
begin
  if not is_admin() then raise exception 'not_allowed'; end if;
  return coalesce((select jsonb_build_object('set', true, 'updated_at', updated_at)
                   from private_settings where key = 'rider_download_password'),
                  jsonb_build_object('set', false));
end $$;

-- Called only by the edge function (service role). Returns
--   { ok: true } | { ok: false, reason: 'wrong'|'locked'|'not_configured', retry_after?: seconds, left?: n }
-- 5 wrong tries in 15 minutes locks that caller for 15 minutes.
create or replace function public.check_rider_download_password(p_password text, p_who text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare h text; fails int; oldest timestamptz;
begin
  select count(*), min(at) into fails, oldest from download_attempts
   where who = p_who and not ok and at > now() - interval '15 minutes';
  if fails >= 5 then
    return jsonb_build_object('ok', false, 'reason', 'locked',
      'retry_after', greatest(1, ceil(extract(epoch from (oldest + interval '15 minutes' - now())))::int));
  end if;
  select value into h from private_settings where key = 'rider_download_password';
  if h is null then return jsonb_build_object('ok', false, 'reason', 'not_configured'); end if;
  if crypt(coalesce(p_password, ''), h) = h then
    insert into download_attempts (who, ok) values (p_who, true);
    delete from download_attempts where at < now() - interval '2 days';
    return jsonb_build_object('ok', true);
  end if;
  insert into download_attempts (who, ok) values (p_who, false);
  return jsonb_build_object('ok', false, 'reason', 'wrong', 'left', greatest(0, 4 - fails));
end $$;

revoke all on function public.check_rider_download_password(text, text) from public, anon, authenticated;
grant execute on function public.check_rider_download_password(text, text) to service_role;
revoke all on function public.set_rider_download_password(text) from public, anon;
revoke all on function public.clear_rider_download_password() from public, anon;
revoke all on function public.rider_download_password_status() from public, anon;
grant execute on function public.set_rider_download_password(text), public.clear_rider_download_password(),
  public.rider_download_password_status() to authenticated;

-- ── Customer account deletion (App Store guideline 5.1.1(v)) ───────────
-- No orders: the account is deleted outright. With past orders (kept for the restaurant's
-- records) the person is anonymised, their sign-in is removed and the phone number is freed.
create or replace function public.delete_my_account() returns text
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'not_authenticated'; end if;
  if exists (select 1 from profiles where id = me and role <> 'customer') then raise exception 'not_a_customer'; end if;
  if exists (select 1 from orders where customer_id = me
             and status not in ('delivered', 'rejected', 'cancelled')) then
    raise exception 'active_order';
  end if;
  if not exists (select 1 from orders where customer_id = me) then
    delete from auth.users where id = me;           -- cascades to profile, addresses, favorites…
    return 'deleted';
  end if;
  delete from addresses where user_id = me;
  delete from favorites where user_id = me;
  delete from notifications where user_id = me;
  update profiles set full_name = 'Deleted user', phone = null, avatar_url = null,
                      expo_push_token = null, credit_balance = 0 where id = me;
  delete from auth.identities where user_id = me;
  delete from auth.sessions where user_id = me;
  update auth.users set phone = null, email = null, phone_confirmed_at = null,
                        banned_until = 'infinity', raw_user_meta_data = '{}'::jsonb where id = me;
  return 'anonymised';
end $$;
revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
