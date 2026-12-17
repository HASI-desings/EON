-- The customer / rider app tells us its platform on every launch (session user-agents are unreliable:
-- Google sign-in runs in a web view, so a phone can look like a Mac browser).
create or replace function public.report_app_platform(p_platform text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or p_platform not in ('android', 'ios') then return; end if;
  update profiles set app_platform = p_platform where id = auth.uid() and app_platform is distinct from p_platform;
end $$;
revoke all on function public.report_app_platform(text) from public, anon;
grant execute on function public.report_app_platform(text) to authenticated;
