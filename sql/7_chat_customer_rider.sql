-- Chat is only between a customer and the rider carrying their order.
-- Restaurants no longer read or write order chats; admins can still read for complaints.
drop policy if exists "chat read" on public.order_messages;
drop policy if exists "chat write" on public.order_messages;

create policy "chat read" on public.order_messages for select using (
  thread = 'rider' and exists (
    select 1 from public.orders o
    where o.id = order_messages.order_id
      and (o.customer_id = auth.uid() or o.rider_id = public.current_rider_id() or public.is_admin())
  )
);

create policy "chat write" on public.order_messages for insert with check (
  sender_id = auth.uid() and thread = 'rider' and exists (
    select 1 from public.orders o
    where o.id = order_messages.order_id and o.rider_id is not null
      and o.status not in ('delivered', 'rejected', 'cancelled')
      and ((sender_role = 'customer' and o.customer_id = auth.uid())
        or (sender_role = 'rider' and o.rider_id = public.current_rider_id()))
  )
);
