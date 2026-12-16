-- Santa volunteer signup: public slot status + private volunteer data.

create table public.slots (
  id text primary key,                       -- 'YYYY-MM-DDTHH' (KST)
  starts_at timestamptz not null unique,
  is_booked boolean not null default false
);

insert into public.slots (id, starts_at)
select to_char(d, 'YYYY-MM-DD') || 'T' || lpad(h::text, 2, '0'),
       (to_char(d, 'YYYY-MM-DD') || ' ' || lpad(h::text, 2, '0') || ':00:00+09')::timestamptz
from generate_series('2026-12-17'::date, '2026-12-27'::date, interval '1 day') as d
cross join generate_series(10, 21) as h;

create table public.volunteers (
  id uuid primary key default gen_random_uuid(),
  identity_key text not null unique,
  stake_id text not null,
  ward_name text not null,
  name text not null,
  phone text not null,
  created_at timestamptz not null default now()
);

create table public.bookings (
  slot_id text primary key references public.slots(id),   -- one volunteer per slot, enforced here
  volunteer_id uuid not null references public.volunteers(id),
  created_at timestamptz not null default now()
);
create index bookings_volunteer_idx on public.bookings (volunteer_id);

create table public.booking_events (
  id bigserial primary key,
  slot_id text not null references public.slots(id),
  volunteer_id uuid not null references public.volunteers(id),
  kind text not null check (kind in ('book', 'cancel')),
  actor text not null check (actor in ('self', 'admin')),
  at timestamptz not null default now()
);
create index booking_events_at_idx on public.booking_events (at desc);

alter table public.slots enable row level security;
alter table public.volunteers enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_events enable row level security;

revoke all on public.slots, public.volunteers, public.bookings, public.booking_events from anon, authenticated;
grant select (id, starts_at, is_booked) on public.slots to anon, authenticated;
create policy slots_public_read on public.slots for select to anon, authenticated using (true);

alter publication supabase_realtime add table public.slots;
