-- Volunteer-facing RPCs. Internal santa_* functions take p_now so time rules are testable.

create or replace function public.santa_phone_digits(p_phone text)
returns text language sql immutable set search_path = '' as $$
  select case
    when btrim(p_phone) ~ '^\+82' then '0' || regexp_replace(regexp_replace(btrim(p_phone), '^\+82\s*0?', ''), '\D', '', 'g')
    when btrim(p_phone) like '+%' then '+' || regexp_replace(p_phone, '\D', '', 'g')
    else regexp_replace(p_phone, '\D', '', 'g')
  end
$$;

create or replace function public.santa_norm(p text)
returns text language sql immutable set search_path = '' as $$
  select lower(regexp_replace(btrim(coalesce(p, '')), '\s+', ' ', 'g'))
$$;

create or replace function public.santa_identity_key(p_stake text, p_ward text, p_name text, p_phone text)
returns text language sql immutable set search_path = '' as $$
  select public.santa_norm(p_stake) || '|' || public.santa_norm(p_ward) || '|' || public.santa_norm(p_name) || '|' || public.santa_phone_digits(p_phone)
$$;

create or replace function public.santa_valid_identity(p_stake text, p_ward text, p_name text, p_phone text)
returns boolean language sql immutable set search_path = '' as $$
  select public.santa_norm(p_stake) <> '' and public.santa_norm(p_ward) <> '' and public.santa_norm(p_name) <> ''
     and length(p_stake) <= 64 and length(p_ward) <= 64 and length(p_name) <= 64
     and (public.santa_phone_digits(p_phone) ~ '^010\d{8}$' or public.santa_phone_digits(p_phone) ~ '^\+\d{8,15}$')
$$;

create or replace function public.santa_find_volunteer(p_stake text, p_ward text, p_name text, p_phone text)
returns uuid language sql stable security definer set search_path = '' as $$
  select id from public.volunteers where identity_key = public.santa_identity_key(p_stake, p_ward, p_name, p_phone)
$$;

create or replace function public.santa_upsert_volunteer(p_stake text, p_ward text, p_name text, p_phone text)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  insert into public.volunteers (identity_key, stake_id, ward_name, name, phone)
  values (public.santa_identity_key(p_stake, p_ward, p_name, p_phone), btrim(p_stake),
          regexp_replace(btrim(p_ward), '\s+', ' ', 'g'), regexp_replace(btrim(p_name), '\s+', ' ', 'g'),
          public.santa_phone_digits(p_phone))
  on conflict (identity_key) do nothing
  returning id into v_id;
  if v_id is null then
    v_id := public.santa_find_volunteer(p_stake, p_ward, p_name, p_phone);
  end if;
  return v_id;
end $$;

-- All-or-nothing booking. Locks requested slots in id order (deadlock-free).
create or replace function public.santa_book(p_volunteer uuid, p_slot_ids text[], p_actor text, p_now timestamptz)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_ids text[] := (select array_agg(distinct x order by x) from unnest(p_slot_ids) x);
  v_conflicts text[];
begin
  perform 1 from public.slots where id = any(v_ids) order by id for update;

  select array_agg(x order by x) into v_conflicts
  from unnest(v_ids) x
  left join public.slots s on s.id = x
  where s.id is null or s.is_booked or s.starts_at <= p_now;

  if v_conflicts is not null then
    return jsonb_build_object('ok', false, 'conflicts', to_jsonb(v_conflicts));
  end if;

  insert into public.bookings (slot_id, volunteer_id) select x, p_volunteer from unnest(v_ids) x;
  update public.slots set is_booked = true where id = any(v_ids);
  insert into public.booking_events (slot_id, volunteer_id, kind, actor) select x, p_volunteer, 'book', p_actor from unnest(v_ids) x;
  return jsonb_build_object('ok', true, 'booked', to_jsonb(v_ids));
end $$;

create or replace function public.santa_cancel(p_volunteer uuid, p_slot_ids text[], p_actor text, p_now timestamptz)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_ids text[] := (select array_agg(distinct x order by x) from unnest(p_slot_ids) x);
  v_bad text[];
begin
  perform 1 from public.slots where id = any(v_ids) order by id for update;

  if p_actor = 'self' then
    select array_agg(x order by x) into v_bad from unnest(v_ids) x
    where not exists (select 1 from public.bookings b where b.slot_id = x and b.volunteer_id = p_volunteer);
    if v_bad is not null then
      return jsonb_build_object('ok', false, 'error', 'not_owner', 'slots', to_jsonb(v_bad));
    end if;
    select array_agg(s.id order by s.id) into v_bad from public.slots s
    where s.id = any(v_ids) and s.starts_at - p_now < interval '24 hours';
    if v_bad is not null then
      return jsonb_build_object('ok', false, 'error', 'too_late', 'slots', to_jsonb(v_bad));
    end if;
  end if;

  insert into public.booking_events (slot_id, volunteer_id, kind, actor)
  select b.slot_id, b.volunteer_id, 'cancel', p_actor from public.bookings b where b.slot_id = any(v_ids);
  delete from public.bookings where slot_id = any(v_ids);
  update public.slots set is_booked = false where id = any(v_ids);
  return jsonb_build_object('ok', true, 'cancelled', to_jsonb(coalesce(v_ids, '{}')));
end $$;

-- Public wrappers -----------------------------------------------------------

create or replace function public.book_slots(p_stake text, p_ward text, p_name text, p_phone text, p_slot_ids text[])
returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not public.santa_valid_identity(p_stake, p_ward, p_name, p_phone)
     or coalesce(array_length(p_slot_ids, 1), 0) not between 1 and 132 then
    return jsonb_build_object('ok', false, 'error', 'invalid');
  end if;
  return public.santa_book(public.santa_upsert_volunteer(p_stake, p_ward, p_name, p_phone), p_slot_ids, 'self', now());
end $$;

create or replace function public.cancel_slots(p_stake text, p_ward text, p_name text, p_phone text, p_slot_ids text[])
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_id uuid := public.santa_find_volunteer(p_stake, p_ward, p_name, p_phone);
begin
  if v_id is null or coalesce(array_length(p_slot_ids, 1), 0) = 0 then
    return jsonb_build_object('ok', false, 'error', 'not_owner', 'slots', to_jsonb(coalesce(p_slot_ids, '{}')));
  end if;
  return public.santa_cancel(v_id, p_slot_ids, 'self', now());
end $$;

create or replace function public.my_slots(p_stake text, p_ward text, p_name text, p_phone text)
returns text[] language sql stable security definer set search_path = '' as $$
  select coalesce(array_agg(b.slot_id order by b.slot_id), '{}')
  from public.bookings b
  where b.volunteer_id = public.santa_find_volunteer(p_stake, p_ward, p_name, p_phone)
$$;

-- Grants: only the three wrappers are callable from the browser.
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.book_slots(text, text, text, text, text[]) to anon, authenticated;
grant execute on function public.cancel_slots(text, text, text, text, text[]) to anon, authenticated;
grant execute on function public.my_slots(text, text, text, text) to anon, authenticated;
