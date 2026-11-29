-- Run after test checkout is finished and before configuring live Razorpay keys.
-- This removes only bookings tagged by Scenora when a rzp_test_ key created their order.
begin;

create temporary table scenora_test_bookings on commit drop as
select distinct booking_id
from public.payment_events
where event_type = 'test_order_created'
  and payload->>'test_mode' = 'true'
  and booking_id is not null;

update public.pass_types p
set sold = greatest(0, p.sold - coalesce((
      select sum(b.quantity)
      from public.bookings b
      join scenora_test_bookings t on t.booking_id = b.id
      where b.pass_type_id = p.id and b.status = 'paid'
    ), 0)),
    reserved = greatest(0, p.reserved - coalesce((
      select sum(b.quantity)
      from public.bookings b
      join scenora_test_bookings t on t.booking_id = b.id
      where b.pass_type_id = p.id and b.status in ('creating','pending')
    ), 0))
where exists (
  select 1 from public.bookings b join scenora_test_bookings t on t.booking_id = b.id
  where b.pass_type_id = p.id
);

delete from public.payment_events
where booking_id in (select booking_id from scenora_test_bookings);

delete from public.bookings
where id in (select booking_id from scenora_test_bookings);

-- Leave the event closed. Set the real capacities and re-open sales only after test cleanup.
update public.events set sales_enabled = false, title = 'The Last Light: New Year’s Eve' where id = 'year-end';

commit;
