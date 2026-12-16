-- Admin accounts (custom auth: Supabase Auth cannot hold admin/admin), sessions, invites.

create table public.admins (
  id uuid primary key default gen_random_uuid(),
  username text not null unique,
  pw_hash text not null,
  must_change_credentials boolean not null default false,
  failed_attempts int not null default 0,
  locked_until timestamptz,
  created_at timestamptz not null default now()
);

create table public.admin_sessions (
  token_hash text primary key,
  admin_id uuid not null references public.admins(id) on delete cascade,
  expires_at timestamptz not null
);

create table public.admin_invites (
  token_hash text primary key,
  created_by uuid references public.admins(id) on delete set null,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null,
  used_at timestamptz,
  used_by uuid references public.admins(id) on delete set null
);

alter table public.admins enable row level security;
alter table public.admin_sessions enable row level security;
alter table public.admin_invites enable row level security;
revoke all on public.admins, public.admin_sessions, public.admin_invites from anon, authenticated;

insert into public.admins (username, pw_hash, must_change_credentials)
values ('admin', extensions.crypt('admin', extensions.gen_salt('bf')), true);

create or replace function public.santa_sha(p text)
returns text language sql immutable set search_path = '' as $$
  select encode(extensions.digest(p, 'sha256'), 'hex')
$$;

create or replace function public.santa_new_session(p_admin uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare v_token text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  delete from public.admin_sessions where expires_at < now();
  insert into public.admin_sessions values (public.santa_sha(v_token), p_admin, now() + interval '12 hours');
  return v_token;
end $$;

-- Resolves a session token; raises 28000 'unauthorized' or 'must_change_credentials'.
create or replace function public.santa_admin(p_token text, p_allow_must_change boolean default false)
returns public.admins language plpgsql security definer set search_path = '' as $$
declare v public.admins;
begin
  select a.* into v from public.admin_sessions s join public.admins a on a.id = s.admin_id
  where s.token_hash = public.santa_sha(coalesce(p_token, '')) and s.expires_at > now();
  if v.id is null then raise exception 'unauthorized' using errcode = '28000'; end if;
  if v.must_change_credentials and not p_allow_must_change then
    raise exception 'must_change_credentials' using errcode = '28000';
  end if;
  return v;
end $$;

create or replace function public.santa_valid_creds(p_username text, p_password text)
returns boolean language sql immutable set search_path = '' as $$
  select coalesce(p_username ~ '^[A-Za-z0-9._-]{3,32}$', false) and coalesce(length(p_password) between 8 and 128, false)
$$;

create or replace function public.admin_login(p_username text, p_password text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v public.admins;
begin
  select * into v from public.admins where username = p_username for update;
  if v.id is null then return jsonb_build_object('error', 'invalid'); end if;
  if v.locked_until is not null and v.locked_until > now() then return jsonb_build_object('error', 'locked'); end if;
  if v.pw_hash <> extensions.crypt(coalesce(p_password, ''), v.pw_hash) then
    update public.admins set failed_attempts = failed_attempts + 1,
      locked_until = case when failed_attempts + 1 >= 5 then now() + interval '10 minutes' else locked_until end
    where id = v.id;
    return jsonb_build_object('error', 'invalid');
  end if;
  update public.admins set failed_attempts = 0, locked_until = null where id = v.id;
  return jsonb_build_object('token', public.santa_new_session(v.id), 'must_change', v.must_change_credentials);
end $$;

create or replace function public.admin_me(p_token text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v public.admins := public.santa_admin(p_token, true);
begin
  return jsonb_build_object('username', v.username, 'must_change', v.must_change_credentials);
end $$;

create or replace function public.admin_change_credentials(p_token text, p_username text, p_password text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v public.admins := public.santa_admin(p_token, true);
begin
  if not public.santa_valid_creds(p_username, p_password) then return jsonb_build_object('error', 'invalid'); end if;
  if exists (select 1 from public.admins where username = p_username and id <> v.id) then
    return jsonb_build_object('error', 'username_taken');
  end if;
  update public.admins set username = p_username, pw_hash = extensions.crypt(p_password, extensions.gen_salt('bf')),
    must_change_credentials = false where id = v.id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.admin_logout(p_token text)
returns void language sql security definer set search_path = '' as $$
  delete from public.admin_sessions where token_hash = public.santa_sha(coalesce(p_token, ''))
$$;

create or replace function public.admin_roster(p_token text)
returns table (slot_id text, starts_at timestamptz, stake_id text, ward_name text, name text, phone text, booked_at timestamptz)
language plpgsql security definer set search_path = '' as $$
begin
  perform public.santa_admin(p_token);
  return query
    select s.id, s.starts_at, v.stake_id, v.ward_name, v.name, v.phone, b.created_at
    from public.slots s
    left join public.bookings b on b.slot_id = s.id
    left join public.volunteers v on v.id = b.volunteer_id
    order by s.starts_at;
end $$;

create or replace function public.admin_recent_cancellations(p_token text, p_limit int default 50)
returns table (slot_id text, at timestamptz, actor text, stake_id text, ward_name text, name text, phone text)
language plpgsql security definer set search_path = '' as $$
begin
  perform public.santa_admin(p_token);
  return query
    select e.slot_id, e.at, e.actor, v.stake_id, v.ward_name, v.name, v.phone
    from public.booking_events e join public.volunteers v on v.id = e.volunteer_id
    where e.kind = 'cancel'
    order by e.at desc, e.id desc
    limit least(greatest(p_limit, 1), 500);
end $$;

create or replace function public.admin_assign(p_token text, p_stake text, p_ward text, p_name text, p_phone text, p_slot_ids text[])
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.santa_admin(p_token);
  if not public.santa_valid_identity(p_stake, p_ward, p_name, p_phone)
     or coalesce(array_length(p_slot_ids, 1), 0) not between 1 and 132 then
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;
  return public.santa_book(public.santa_upsert_volunteer(p_stake, p_ward, p_name, p_phone), p_slot_ids, 'admin', now());
end $$;

create or replace function public.admin_cancel(p_token text, p_slot_ids text[])
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform public.santa_admin(p_token);
  return public.santa_cancel(null, p_slot_ids, 'admin', now());
end $$;

create or replace function public.admin_create_invite(p_token text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v public.admins := public.santa_admin(p_token);
  v_token text := encode(extensions.gen_random_bytes(32), 'hex');
begin
  insert into public.admin_invites (token_hash, created_by, expires_at)
  values (public.santa_sha(v_token), v.id, now() + interval '72 hours');
  return v_token;
end $$;

-- Single use is enforced by the conditional UPDATE: only one caller can flip used_at.
create or replace function public.admin_redeem_invite(p_invite text, p_username text, p_password text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_hash text; v_admin uuid;
begin
  if not public.santa_valid_creds(p_username, p_password) then return jsonb_build_object('error', 'invalid'); end if;
  if exists (select 1 from public.admins where username = p_username) then return jsonb_build_object('error', 'username_taken'); end if;

  update public.admin_invites set used_at = now()
  where token_hash = public.santa_sha(coalesce(p_invite, '')) and used_at is null and expires_at > now()
  returning token_hash into v_hash;
  if v_hash is null then return jsonb_build_object('error', 'invite_invalid'); end if;

  insert into public.admins (username, pw_hash) values (p_username, extensions.crypt(p_password, extensions.gen_salt('bf')))
  returning id into v_admin;
  update public.admin_invites set used_by = v_admin where token_hash = v_hash;
  return jsonb_build_object('token', public.santa_new_session(v_admin), 'must_change', false);
end $$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.book_slots(text, text, text, text, text[]) to anon, authenticated;
grant execute on function public.cancel_slots(text, text, text, text, text[]) to anon, authenticated;
grant execute on function public.my_slots(text, text, text, text) to anon, authenticated;
grant execute on function
  public.admin_login(text, text), public.admin_me(text), public.admin_change_credentials(text, text, text),
  public.admin_logout(text), public.admin_roster(text), public.admin_recent_cancellations(text, int),
  public.admin_assign(text, text, text, text, text, text[]), public.admin_cancel(text, text[]),
  public.admin_create_invite(text), public.admin_redeem_invite(text, text, text)
to anon, authenticated;
