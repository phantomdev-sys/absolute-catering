import shapes from '@/content/delivery-map.json';
import { deliveryRounds } from '@/content/delivery';

/**
 * Shared look for every drawing of the delivery rounds (live map, outline
 * fallback, mini maps, legend), so they always agree.
 *
 * All days: an area is shaded by how many days a week the van comes, light to
 * dark teal. One day picked: that day's round in purple, the rest pale.
 */
export const roundShapes = shapes;
// Theme tokens (app/globals.css). SVG and CSS use them as var(); the live
// map's paint needs literal colours, so it reads them with resolveColours().
export const daysColour = ['var(--color-map-land)', 'var(--color-round-1)', 'var(--color-round-2)', 'var(--color-round-3)', 'var(--color-round-4)'] as const;
export const pickedColour = 'var(--color-round-picked)';
export const mutedColour = 'var(--color-round-muted)';
export const landColour = 'var(--color-map-land)';
export const waterColour = 'var(--color-map-water)';
export const coastColour = 'var(--color-map-coast)';
export const edgeColour = 'var(--color-round-4)';
export const borderColour = 'var(--color-map-border)';

/** var(--x) → its current value, for MapLibre paint properties. */
export function resolve(colour: string): string {
  const m = /^var\((--[\w-]+)\)$/.exec(colour);
  return m ? getComputedStyle(document.documentElement).getPropertyValue(m[1]!).trim() : colour;
}

export function patchFill(days: number[], day: number): string {
  if (day) return days.includes(day) ? pickedColour : mutedColour;
  return daysColour[Math.min(days.length, daysColour.length - 1)]!;
}

export const dayName = (d: number) => deliveryRounds.find((r) => r.weekday === d)?.day ?? '';
export const dayShort = (d: number) => dayName(d).slice(0, 3);

/** "Monday: within 15 miles of Omagh, Ballygawley, Augher and Clogher." */
export function roundSentence(d: number): string {
  const r = deliveryRounds.find((x) => x.weekday === d);
  if (!r) return '';
  const t = r.towns.map((x) => x.name);
  const list = t.length <= 1 ? t[0] : `${t.slice(0, -1).join(', ')} and ${t.at(-1)}`;
  return `${r.day}: within ${shapes.radiusMiles} miles of ${list}.`;
}

/** Where a point falls on the outline drawings, in % of their width and height. */
export function outlinePoint(lat: number, lng: number): { x: number; y: number } {
  const { k, tx, ty } = shapes.projection;
  const x = tx + k * ((lng * Math.PI) / 180);
  const y = ty - k * Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360));
  return { x: (x / shapes.width) * 100, y: (y / shapes.height) * 100 };
}
