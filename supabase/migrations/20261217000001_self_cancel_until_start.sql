-- Volunteers may cancel their own hours any time before the hour starts (was: 24 hours before).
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
    where s.id = any(v_ids) and s.starts_at <= p_now;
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
