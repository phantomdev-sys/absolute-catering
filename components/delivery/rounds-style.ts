import shapes from '@/content/delivery-map.json';
import { deliveryRounds, mapTowns } from '@/content/delivery';
import { deliveryDaysFor } from '@/lib/delivery';

/**
 * Shared look and data for every drawing of the delivery rounds (live map,
 * drawn fallback, day list, town table), so they always agree.
 *
 * 7 Dec 2026 (Alex, canvas "new direction"): one strong colour per weekday;
 * towns on a round are stops whose marker is split into the colours of their
 * days, like a transit map.
 */
export const roundShapes = shapes;

// Written out in full: Tailwind only emits theme variables it finds in the source.
const DAY_VAR = ['', 'var(--color-day-mon)', 'var(--color-day-tue)', 'var(--color-day-wed)', 'var(--color-day-thu)', 'var(--color-day-fri)'] as const;
/** var(--color-day-mon) … for SVG and CSS. */
export const dayColour = (d: number) => DAY_VAR[d] ?? DAY_VAR[1];
/** Text colour on a day-coloured tag. */
export const dayInk = (d: number) => (d === 4 ? 'var(--color-ink)' : 'var(--color-day-ink)');

/** A town marker: one colour, or a pie split into its days' colours. */
export function dayPie(days: number[], colour: (d: number) => string = dayColour): string {
  if (days.length === 0) return 'var(--color-line-strong)';
  if (days.length === 1) return colour(days[0]!);
  const seg = 360 / days.length;
  return `conic-gradient(${days.map((d, i) => `${colour(d)} ${i * seg}deg ${(i + 1) * seg}deg`).join(', ')})`;
}

/** var(--x) → its current value, for MapLibre paint properties. */
export function resolve(colour: string): string {
  const m = /^var\((--[\w-]+)\)$/.exec(colour);
  return m ? getComputedStyle(document.documentElement).getPropertyValue(m[1]!).trim() : colour;
}

export const dayName = (d: number) => deliveryRounds.find((r) => r.weekday === d)?.day ?? '';
export const dayShort = (d: number) => dayName(d).slice(0, 3);
export const weekdays = deliveryRounds.map((r) => r.weekday as number);

/** "Mon, Thu & Fri" */
export function shortList(days: number[]): string {
  const n = days.map(dayShort);
  return n.length <= 1 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} & ${n.at(-1)}`;
}

/** Towns across the border: on the map for reference, never delivered to. */
export const outsideNi = new Set(['Lifford', 'Ballybofey']);
const hubNames = new Set(deliveryRounds.flatMap((r) => r.towns.map((t) => t.name)));

/** Every labelled town with the days the van comes (none across the border). */
export const townDays = mapTowns.map((t) => ({
  ...t,
  label: t.name.replace('~', '/'),
  hub: hubNames.has(t.name),
  days: outsideNi.has(t.name) ? [] : (deliveryDaysFor(t) as number[]),
}));

/** Reference towns shown as small grey dots so people can find their way. */
export const referenceTowns = new Set(['Strabane', 'Dungannon', 'Irvinestown', 'Lisnaskea', 'Derry~Londonderry', 'Armagh', 'Fivemiletown', 'Coalisland']);

/** Where a point falls on the drawn map, in % of its width and height. */
export function drawnPoint(lat: number, lng: number): { x: number; y: number } {
  const { k, tx, ty } = shapes.projection;
  const x = tx + k * ((lng * Math.PI) / 180);
  const y = ty - k * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  return { x: (x / shapes.width) * 100, y: (y / shapes.height) * 100 };
}

/** Towns whose name sits left of the marker, so close neighbours don't overprint. */
export const labelLeft = new Set(['Drumquin', 'Clogher', 'Irvinestown']);
