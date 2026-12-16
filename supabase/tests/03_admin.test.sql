begin;
-- isolate from whatever data the database already holds (rolled back at the end)
delete from public.booking_events; delete from public.bookings; update public.slots set is_booked = false;
delete from public.admin_invites; delete from public.admin_sessions; delete from public.admins;
insert into public.admins (username, pw_hash, must_change_credentials) values ('admin', extensions.crypt('admin', extensions.gen_salt('bf')), true);
select plan(21);

create temp table t (k text primary key, v text);
grant all on t to anon;

-- first login with seeded admin/admin
insert into t select 'tok', public.admin_login('admin', 'admin')->>'token';
select is(length((select v from t where k = 'tok')), 64, 'login returns 64-hex token');
select is(public.admin_login('admin', 'admin')->>'must_change', 'true', 'must change on first login');
select throws_ok(format('select * from public.admin_roster(%L)', (select v from t where k = 'tok')), '28000', 'must_change_credentials', 'roster blocked until change');
select is(public.admin_me((select v from t where k = 'tok'))->>'username', 'admin', 'me works while must_change');

select is(public.admin_change_credentials((select v from t where k = 'tok'), 'ad', 'christmas2026')->>'error', 'invalid', 'short username rejected');
select is(public.admin_change_credentials((select v from t where k = 'tok'), 'organizer', 'short')->>'error', 'invalid', 'short password rejected');
insert into t select 'other', public.admin_login('admin', 'admin')->>'token';
select is(public.admin_change_credentials((select v from t where k = 'tok'), 'organizer', 'christmas2026')->>'ok', 'true', 'credentials changed');
select throws_ok(format('select public.admin_me(%L)', (select v from t where k = 'other')), '28000', 'unauthorized', 'other sessions revoked on credential change');
select is(public.admin_me((select v from t where k = 'tok'))->>'username', 'organizer', 'caller session survives');
select is((select count(*)::int from public.admin_roster((select v from t where k = 'tok'))), 132, 'roster lists all slots');
select is(public.admin_login('admin', 'admin')->>'error', 'invalid', 'old credentials gone');

-- lockout
select public.admin_login('organizer', 'wrong') from generate_series(1, 5);
select is(public.admin_login('organizer', 'christmas2026')->>'error', 'locked', 'locked after 5 failures');
update public.admins set locked_until = null, failed_attempts = 0 where username = 'organizer';

-- invites
insert into t select 'inv', public.admin_create_invite((select v from t where k = 'tok'));
select ok(public.admin_redeem_invite((select v from t where k = 'inv'), 'helper', 'helperpass1') ? 'token', 'invite redeemed');
select is(public.admin_redeem_invite((select v from t where k = 'inv'), 'helper2', 'helperpass1')->>'error', 'invite_invalid', 'invite single-use');
select is(public.admin_login('helper', 'helperpass1')->>'must_change', 'false', 'invited admin can log in');

insert into t select 'old', public.admin_create_invite((select v from t where k = 'tok'));
update public.admin_invites set expires_at = now() - interval '1 minute' where used_at is null;
select is(public.admin_redeem_invite((select v from t where k = 'old'), 'late', 'helperpass1')->>'error', 'invite_invalid', 'expired invite rejected');

-- assign / cancel through admin
select is(public.admin_assign((select v from t where k = 'tok'), 'seoul', '신촌 와드', '배정자', '01055556666', '{2026-12-25T10}')->>'ok', 'true', 'admin assigns');
select is(public.admin_cancel((select v from t where k = 'tok'), '{2026-12-25T10}')->>'ok', 'true', 'admin cancels');
select is((select actor from public.admin_recent_cancellations((select v from t where k = 'tok')) limit 1), 'admin', 'recent cancellations show actor');

select throws_ok($$select * from public.admin_roster('garbage')$$, '28000', 'unauthorized', 'bad token rejected');

set local role anon;
select throws_ok('select * from public.admins', '42501', null, 'anon cannot read admins');

select * from finish();
rollback;
