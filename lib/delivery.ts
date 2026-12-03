import { store, deliveryRounds, roundRadiusMiles, type Weekday } from '@/content/delivery';

/**
 * Delivery eligibility by day: which of the van's rounds (content/delivery.ts)
 * reach a postcode.
 *
 * checkPostcode runs on the server. The browser only uses the days to decide
 * which slots to show; at checkout the server re-checks the address AND the
 * slot's day, so a hand-edited request can't book a day the van doesn't come.
 * The pure helpers below are shared with the checkout form.
 */

export type DeliveryCheck =
  | { kind: 'empty' }
  | { kind: 'invalid'; input: string }
  | { kind: 'not-found'; postcode: string }
  | { kind: 'unavailable'; postcode: string }
  | {
      kind: 'ok';
      postcode: string;
      lat: number;
      lng: number;
      /** Straight-line miles from the store (for information only). */
      miles: number;
      /** Days the van comes to this postcode, Monday first. Empty = collect only. */
      days: Weekday[];
      delivers: boolean;
      district: string | null;
    };

// The UK format, loosely: outward code + inward code. postcodes.io is the
// authority; this only stops obvious nonsense being sent to it.
const UK_POSTCODE = /^[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}$/;

export function normalisePostcode(raw: string): string {
  const compact = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return compact.length > 3 ? `${compact.slice(0, -3)} ${compact.slice(-3)}` : compact;
}

export function milesBetween(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * 3958.8 * Math.asin(Math.sqrt(h));
}

/** The weekdays whose round reaches this point (within the radius of any of its towns). */
export function deliveryDaysFor(p: { lat: number; lng: number }): Weekday[] {
  return deliveryRounds
    .filter((r) => r.towns.some((t) => milesBetween(t, p) <= roundRadiusMiles))
    .map((r) => r.weekday);
}

const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "Monday", "Monday and Thursday", "Monday, Thursday and Friday". */
export function dayList(days: readonly number[], plural = false): string {
  const names = days.map((d) => DAY_NAMES[d] + (plural ? 's' : ''));
  return names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
}

const ukDow = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/London', weekday: 'short' });
const DOW: Record<string, Weekday> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

/** Day of the week a timestamp falls on in UK time (0 = Sunday). */
export function ukWeekday(iso: string): Weekday {
  return DOW[ukDow.format(new Date(iso))] ?? 0;
}

export async function checkPostcode(raw: string | undefined): Promise<DeliveryCheck> {
  if (!raw || !raw.trim()) return { kind: 'empty' };
  const postcode = normalisePostcode(raw);
  if (!UK_POSTCODE.test(postcode)) return { kind: 'invalid', input: raw.trim().slice(0, 12) };

  try {
    const res = await fetch(`https://api.postcodes.io/postcodes/${encodeURIComponent(postcode)}`, {
      // Postcodes don't move; a day's cache keeps us well inside the API's limits.
      next: { revalidate: 86_400 },
      signal: AbortSignal.timeout(4000),
    });
    if (res.status === 404) return { kind: 'not-found', postcode };
    if (!res.ok) return { kind: 'unavailable', postcode };
    const body = (await res.json()) as {
      result: { latitude: number | null; longitude: number | null; admin_district: string | null };
    };
    const { latitude, longitude, admin_district } = body.result;
    // Some valid postcodes (PO boxes, new builds) have no coordinates yet.
    if (latitude == null || longitude == null) return { kind: 'unavailable', postcode };
    const miles = milesBetween(store, { lat: latitude, lng: longitude });
    const days = deliveryDaysFor({ lat: latitude, lng: longitude });
    return {
      kind: 'ok',
      postcode,
      lat: latitude,
      lng: longitude,
      miles: Math.round(miles * 10) / 10,
      days,
      delivers: days.length > 0,
      district: admin_district,
    };
  } catch {
    return { kind: 'unavailable', postcode };
  }
}
