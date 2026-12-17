begin;
-- isolate from whatever data the database already holds (rolled back at the end)
delete from public.booking_events; delete from public.bookings; update public.slots set is_booked = false;
select plan(19);

-- identity normalization matches the client's phoneDigits rules
select is(public.santa_identity_key('seoul-south', '강남1 와드', ' 김철수 ', '+82 10-1234-5678'),
          public.santa_identity_key('seoul-south', '강남1 와드', '김철수', '010 1234 5678'), 'same person across phone formats');
select is(public.santa_identity_key('seoul-military', 'Osan Military Branch', 'John  Doe', '+1 (555) 123-4567'),
          'seoul-military|osan military branch|john doe|+15551234567', 'international key');
select isnt(public.santa_identity_key('seoul-south', '강남1 와드', '김철수', '01011112222'),
            public.santa_identity_key('seoul-south', '강남1 와드', '김철수', '01033334444'), 'homonyms differ by phone');

insert into public.volunteers (id, identity_key, stake_id, ward_name, name, phone) values
  ('00000000-0000-0000-0000-00000000000a', 'a', 'seoul-south', '강남1 와드', 'A', '01000000001'),
  ('00000000-0000-0000-0000-00000000000b', 'b', 'seoul-south', '강남2 와드', 'B', '01000000002');

-- booking
select is(public.santa_book('00000000-0000-0000-0000-00000000000a', '{2026-12-19T12,2026-12-19T13}', 'self', '2026-12-16 12:00+09')->>'ok',
          'true', 'A books 12–14');
select is((select count(*)::int from public.slots where id in ('2026-12-19T12','2026-12-19T13') and is_booked), 2, 'slots flagged booked');

select is(public.santa_book('00000000-0000-0000-0000-00000000000b', '{2026-12-19T13,2026-12-19T14}', 'self', '2026-12-16 12:00+09'),
          '{"ok": false, "conflicts": ["2026-12-19T13"]}'::jsonb, 'B overlapping → conflict list');
select is((select is_booked from public.slots where id = '2026-12-19T14'), false, 'nothing written on conflict');

select is(public.santa_book('00000000-0000-0000-0000-00000000000b', '{2026-12-20T10}', 'self', '2026-12-20 10:00+09'),
          '{"ok": false, "conflicts": ["2026-12-20T10"]}'::jsonb, 'started slot is a conflict');
select is(public.santa_book('00000000-0000-0000-0000-00000000000b', '{2026-13-40T99}', 'self', '2026-12-16 12:00+09'),
          '{"ok": false, "conflicts": ["2026-13-40T99"]}'::jsonb, 'unknown slot is a conflict');
select is((select count(*)::int from public.booking_events where kind = 'book'), 2, 'book events logged');

-- cancellation
select is(public.santa_cancel('00000000-0000-0000-0000-00000000000b', '{2026-12-19T12}', 'self', '2026-12-16 12:00+09'),
          '{"ok": false, "error": "not_owner", "slots": ["2026-12-19T12"]}'::jsonb, 'cannot cancel others');
select is(public.santa_cancel('00000000-0000-0000-0000-00000000000a', '{2026-12-19T12}', 'self', '2026-12-19 12:00+09'),
          '{"ok": false, "error": "too_late", "slots": ["2026-12-19T12"]}'::jsonb, 'self cancel of a started hour refused');
select is(public.santa_cancel('00000000-0000-0000-0000-00000000000a', '{2026-12-19T12}', 'self', '2026-12-19 11:59+09')->>'ok',
          'true', 'self cancel right before start ok');
select is((select is_booked from public.slots where id = '2026-12-19T12'), false, 'slot freed');
select is((select count(*)::int from public.booking_events where kind = 'cancel' and actor = 'self'), 1, 'cancel logged');
select is(public.santa_cancel('00000000-0000-0000-0000-00000000000a', '{2026-12-19T13}', 'admin', '2026-12-19 13:30+09')->>'ok',
          'true', 'admin can cancel a started hour');

-- public wrappers
select is(public.my_slots('seoul-south', '강남1 와드', '없는사람', '01099998888'), '{}'::text[], 'unknown identity → empty');
select is(public.book_slots('seoul-south', '강남1 와드', '', '01012345678', '{2026-12-26T20}')->>'error', 'invalid', 'empty name rejected');

set local role anon;
select throws_ok($$select public.santa_book('00000000-0000-0000-0000-00000000000a', '{2026-12-21T10}', 'self', now())$$,
                 '42501', null, 'anon cannot call internal function');

select * from finish();
rollback;
