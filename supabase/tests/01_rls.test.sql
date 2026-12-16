begin;
select plan(7);

select is((select count(*)::int from public.slots), 132, 'seeds 132 slots');
select is((select min(starts_at) from public.slots), '2026-12-17 10:00+09'::timestamptz, 'first slot 12/17 10:00 KST');
select is((select id from public.slots order by starts_at desc limit 1), '2026-12-27T21', 'last slot id');

set local role anon;
select lives_ok('select id, is_booked from public.slots', 'anon can read slot status');
select throws_ok('select * from public.volunteers', '42501', null, 'anon cannot read volunteers');
select throws_ok('select * from public.bookings', '42501', null, 'anon cannot read bookings');
select throws_ok('select * from public.booking_events', '42501', null, 'anon cannot read booking events');

select * from finish();
rollback;
