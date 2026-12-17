-- Customers sign in with Google only. After the first sign-in they complete their profile:
-- name + Pakistani mobile number (+ optional photo). Phone is stored as 92XXXXXXXXXX and must be unique.

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public as $$
declare r user_role := coalesce(nullif(new.raw_app_meta_data ->> 'role', '')::user_role, 'customer');
begin
  insert into profiles (id, role, full_name, phone, avatar_url)
  values (new.id, r,
    nullif(left(coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', ''), 60), ''),
    case when r = 'customer' then nullif(new.raw_user_meta_data ->> 'phone', '') end,
    nullif(coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture', ''), ''))
  on conflict (id) do nothing;
  return new;
end $$;

create or replace function public.complete_profile(p_name text, p_phone text, p_avatar text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); d text := regexp_replace(coalesce(p_phone, ''), '\D', '', 'g'); n text := btrim(coalesce(p_name, ''));
begin
  if uid is null then raise exception 'not_authenticated'; end if;
  if char_length(n) < 2 or char_length(n) > 60 then raise exception 'invalid_name'; end if;
  d := regexp_replace(d, '^(0092|92|0)', '');
  if d !~ '^3\d{9}$' then raise exception 'invalid_phone'; end if;
  d := '92' || d;
  if exists (select 1 from profiles where phone = d and id <> uid) then raise exception 'phone_taken'; end if;
  if p_avatar is not null and p_avatar <> '' and p_avatar !~ '^https://' then raise exception 'invalid_avatar'; end if;
  update profiles set full_name = n, phone = d,
    avatar_url = case when p_avatar is null then avatar_url when p_avatar = '' then null else p_avatar end
  where id = uid;
  return (select jsonb_build_object('full_name', full_name, 'phone', phone, 'avatar_url', avatar_url) from profiles where id = uid);
end $$;
revoke all on function public.complete_profile(text, text, text) from public, anon;
grant execute on function public.complete_profile(text, text, text) to authenticated;
