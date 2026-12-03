import union from '@turf/union';
import { featureCollection, polygon } from '@turf/helpers';
import type { Feature, MultiPolygon, Polygon } from 'geojson';
import { deliveryRounds, roundRadiusMiles, type Weekday } from '@/content/delivery';

/**
 * Map shapes for the delivery rounds: each round is the union of a circle
 * around each of its towns, and the whole area is the union of every round,
 * so overlapping circles draw as one outline rather than a pile of rings.
 */

const KM = roundRadiusMiles * 1.609344;

/** A geodesic circle as a closed [lng, lat] ring (accurate at any latitude). */
export function circleRing(lat: number, lng: number, km: number, steps = 96): [number, number][] {
  const R = 6371.0088;
  const d = km / R;
  const φ1 = (lat * Math.PI) / 180;
  const λ1 = (lng * Math.PI) / 180;
  const ring: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const θ = (i / steps) * 2 * Math.PI;
    const φ2 = Math.asin(Math.sin(φ1) * Math.cos(d) + Math.cos(φ1) * Math.sin(d) * Math.cos(θ));
    const λ2 = λ1 + Math.atan2(Math.sin(θ) * Math.sin(d) * Math.cos(φ1), Math.cos(d) - Math.sin(φ1) * Math.sin(φ2));
    ring.push([(λ2 * 180) / Math.PI, (φ2 * 180) / Math.PI]);
  }
  ring[ring.length - 1] = ring[0]!;
  return ring;
}

type Area = Feature<Polygon | MultiPolygon>;

function merge(points: { lat: number; lng: number }[]): Area {
  const circles = points.map((p) => polygon([circleRing(p.lat, p.lng, KM)]));
  if (circles.length === 1) return circles[0]!;
  return union(featureCollection(circles)) ?? circles[0]!;
}

let cache: { byDay: Map<Weekday, Area>; all: Area } | null = null;

export function roundAreas() {
  if (cache) return cache;
  const byDay = new Map<Weekday, Area>(deliveryRounds.map((r) => [r.weekday, merge(r.towns)]));
  // Every distinct town once, so the overall outline is one shape.
  const seen = new Map<string, { lat: number; lng: number }>();
  for (const r of deliveryRounds) for (const t of r.towns) seen.set(t.name, t);
  cache = { byDay, all: merge([...seen.values()]) };
  return cache;
}
