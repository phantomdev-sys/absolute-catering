-- Delivery slots for the van's rounds (Ciaran's list, 3 Dec 2026).
--
-- The van runs one round each weekday, Monday to Friday, 10:00–16:00. Which
-- addresses a round reaches is code (content/delivery.ts, 15 miles around each
-- round's towns); the days and times are data, here. Checkout only offers an
-- address the days its rounds run, and re-checks the day on the server.
--
-- Capacity 12 per day is an assumption (the old demo times allowed 2 × 6);
-- the order cut-off stays 12 hours before the slot (22:00 the night before).
-- Collection times are still the demo ones until the shop confirms them.

-- The demo delivery times (Mon–Sat, 10–12 and 14–16) stop. Kept, not deleted.
update public.slot_templates set active = false where type = 'delivery' and is_demo;

insert into public.slot_templates (type, weekday, starts, ends, capacity, cut_off_hours, is_demo)
select 'delivery', d, '10:00', '16:00', 12, 12, false
  from generate_series(1, 5) d;

-- Already-generated future delivery slots from the demo times close, unless
-- someone has booked one (staff honour those). generate_slots() then adds the
-- new ones on the next checkout visit.
update public.slots s
   set closed = true
 where s.type = 'delivery'
   and not s.closed
   and s.starts_at > now()
   and s.booked = 0
   and not exists (
     select 1 from public.slot_templates t
      where t.active and t.type = 'delivery'
        and t.weekday = extract(dow from s.starts_at at time zone 'Europe/London')
        and t.starts = (s.starts_at at time zone 'Europe/London')::time
        and t.ends = (s.ends_at at time zone 'Europe/London')::time
   );
