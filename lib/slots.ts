import 'server-only';
import { adminClient } from '@/lib/supabase/admin';

export type Slot = {
  id: string;
  type: 'delivery' | 'collection';
  startsAt: string;
  endsAt: string;
  left: number;
};

/**
 * Bookable slots for the next few days. Tops up the slot table from the
 * templates first (cheap and idempotent), then counts live holds so "x left"
 * reflects people part-way through checkout too.
 */
export type DemoSlots = { delivery: boolean; collection: boolean };

export async function bookableSlots(): Promise<{ slots: Slot[]; demo: DemoSlots }> {
  const admin = adminClient();
  if (!admin) return { slots: [], demo: { delivery: false, collection: false } };
  await admin.rpc('generate_slots');

  const nowIso = new Date().toISOString();
  const [{ data: slots }, { data: holds }, { data: demoTemplates }] = await Promise.all([
    admin
      .from('slots')
      .select('id, type, starts_at, ends_at, capacity, booked, cut_off_at')
      .eq('closed', false)
      .gt('cut_off_at', nowIso)
      .order('starts_at'),
    admin.from('slot_holds').select('slot_id').gt('expires_at', nowIso),
    admin.from('slot_templates').select('type').eq('is_demo', true).eq('active', true),
  ]);

  const held = new Map<string, number>();
  for (const h of holds ?? []) held.set(h.slot_id, (held.get(h.slot_id) ?? 0) + 1);

  return {
    // Per type: delivery times are confirmed (3 Dec 2026), collection times aren't yet.
    demo: {
      delivery: (demoTemplates ?? []).some((t) => t.type === 'delivery'),
      collection: (demoTemplates ?? []).some((t) => t.type === 'collection'),
    },
    slots: (slots ?? []).map((s) => ({
      id: s.id,
      type: s.type,
      startsAt: s.starts_at,
      endsAt: s.ends_at,
      left: Math.max(0, s.capacity - s.booked - (held.get(s.id) ?? 0)),
    })),
  };
}
