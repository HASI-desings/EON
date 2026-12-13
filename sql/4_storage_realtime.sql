-- ════════════════════════════════════════════════════════════════════
-- EON · 4 · Storage bucket + policies, Realtime publication
-- ════════════════════════════════════════════════════════════════════
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- Paths:  restaurants/<restaurant_id>/...  (staff)  ·  reviews/<user_id>/...  ·  avatars/<user_id>/...
--         banners/...  dishes/...  (admin)
create policy "media upload" on storage.objects for insert to authenticated with check (
  bucket_id = 'media' and (
    ((storage.foldername(name))[1] = 'restaurants' and public.is_staff_of(((storage.foldername(name))[2])::uuid))
    or ((storage.foldername(name))[1] in ('reviews', 'avatars') and (storage.foldername(name))[2] = auth.uid()::text)
    or public.is_admin()));
create policy "media update" on storage.objects for update to authenticated using (
  bucket_id = 'media' and (
    ((storage.foldername(name))[1] = 'restaurants' and public.is_staff_of(((storage.foldername(name))[2])::uuid))
    or ((storage.foldername(name))[1] in ('reviews', 'avatars') and (storage.foldername(name))[2] = auth.uid()::text)
    or public.is_admin()));
create policy "media delete" on storage.objects for delete to authenticated using (
  bucket_id = 'media' and (
    ((storage.foldername(name))[1] = 'restaurants' and public.is_staff_of(((storage.foldername(name))[2])::uuid))
    or public.is_admin()));

-- Realtime: per-order, per-restaurant and per-rider channels are postgres_changes
-- subscriptions filtered by id / restaurant_id / rider_id (RLS still applies).
alter publication supabase_realtime add table
  public.orders, public.order_events, public.rider_locations, public.order_messages,
  public.notifications, public.riders, public.menu_items, public.restaurants;
alter table public.orders replica identity full;
alter table public.riders replica identity full;
