'use client';

import { useEffect, useRef, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import { store } from '@/content/delivery';
import { deliveryDaysFor } from '@/lib/delivery';
import { cn } from '@/lib/cn';
import { RoundsDrawn } from './rounds-drawn';
import { dayColour, dayInk, dayName, dayPie, dayShort, drawnPoint, labelLeft, referenceTowns, resolve, roundShapes, shortList, townDays, weekdays } from './rounds-style';

/**
 * The delivery rounds on a real map (MapLibre + OpenFreeMap's coloured
 * "liberty" style), 7 Dec 2026 design (Alex, canvas "new direction"):
 *
 * - the delivery area hatched inside a dashed edge, Northern Ireland only;
 *   the Republic greyed out ("no delivery");
 * - round towns as stops, each marker split into the colours of its days;
 * - pick a day: that day's area outlined and tinted in its colour, its towns
 *   enlarged, the rest faded;
 * - point anywhere (or tap on a phone) for that spot's days; hover a town
 *   for its days.
 *
 * Shapes come from scripts/build-delivery-map.ts. The drawn version
 * (RoundsDrawn) shows until the live map is ready, and stays if it can't load.
 */

type Pin = { lat: number; lng: number; label: string; days: number[] };
type Tip = { x: number; y: number; unit: '%' | 'px'; flip: boolean; title: string; days: number[]; outside?: boolean; ring?: boolean } | null;
type Geo = {
  outline: GeoJSON.Feature;
  days: Record<string, GeoJSON.Feature>;
  dryNi: GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>;
  roi: GeoJSON.Feature;
};

// 7 Dec 2026 (Alex): a coloured map (fields, woods, water, roads), not the grey one.
const STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

/** Is [lng, lat] inside a (multi)polygon? Ray casting, holes respected. */
function inside(pt: [number, number], f: GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>): boolean {
  const polys = f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates;
  const inRing = (ring: GeoJSON.Position[]) => {
    let c = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi = 0, yi = 0] = ring[i]!;
      const [xj = 0, yj = 0] = ring[j]!;
      if (yi > pt[1] !== yj > pt[1] && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) c = !c;
    }
    return c;
  };
  return polys.some((rings) => inRing(rings[0]!) && !rings.slice(1).some(inRing));
}

/** A small diagonal hatch, drawn once for the delivery area's fill pattern. */
function hatchImage(ink: string): ImageData {
  const size = 8;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  g.strokeStyle = ink;
  g.globalAlpha = 0.11;
  g.lineWidth = 1.1;
  g.beginPath();
  g.moveTo(0, size);
  g.lineTo(size, 0);
  g.moveTo(-size / 2, size / 2);
  g.lineTo(size / 2, -size / 2);
  g.moveTo(size / 2, size * 1.5);
  g.lineTo(size * 1.5, size / 2);
  g.stroke();
  return g.getImageData(0, 0, size, size);
}

export function RoundsMap({
  day,
  town,
  onTown,
  onDay,
  pin,
  chips = false,
  className,
}: {
  /** 0 = every round. */
  day: number;
  /** A town highlighted from outside (the town table). */
  town: string | null;
  onTown: (name: string | null) => void;
  onDay: (day: number) => void;
  pin?: Pin;
  /** Show Mon–Fri buttons above the map (the delivery page has no day list beside it). */
  chips?: boolean;
  className?: string;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const live = useRef<{ map: import('maplibre-gl').Map; geo: Geo; markers: Map<string, HTMLElement> } | null>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [spot, setSpot] = useState<Tip>(null);
  // Places a lng/lat on the live map; replaced on every move so cards follow.
  const [projector, setProjector] = useState<{ project: (ll: [number, number]) => { x: number; y: number }; width: number } | null>(null);
  const townRef = useRef(onTown);
  useEffect(() => {
    townRef.current = onTown;
  }, [onTown]);

  // MapLibre is a large download: fetch it only as the map nears the screen.
  useEffect(() => {
    const el = frame.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && (setNear(true), io.disconnect()), { rootMargin: '400px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!near) return;
    let map: import('maplibre-gl').Map | undefined;
    let cancelled = false;
    (async () => {
      try {
        const [maplibre, geo] = await Promise.all([
          import('maplibre-gl'),
          fetch('/maps/delivery-rounds.json').then((r) => {
            if (!r.ok) throw new Error(`rounds ${r.status}`);
            return r.json() as Promise<Geo>;
          }),
        ]);
        if (cancelled || !box.current) return;
        maplibre.setWorkerUrl(`/vendor/maplibre/maplibre-gl-worker-${maplibre.getVersion()}.mjs`);
        const INK = resolve('var(--color-ink)');
        const bounds = new maplibre.LngLatBounds();
        const walk = (c: unknown): void => {
          if (Array.isArray(c) && typeof c[0] === 'number') bounds.extend(c as [number, number]);
          else if (Array.isArray(c)) c.forEach(walk);
        };
        walk((geo.outline.geometry as GeoJSON.Polygon).coordinates);
        if (pin) bounds.extend([pin.lng, pin.lat]);

        map = new maplibre.Map({
          container: box.current,
          style: STYLE,
          bounds,
          fitBoundsOptions: { padding: 24 },
          cooperativeGestures: true,
          attributionControl: false,
          dragRotate: false,
          pitchWithRotate: false,
        });
        map.touchZoomRotate.disableRotation();
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');
        map.on('error', (e) => {
          if (!map?.isStyleLoaded()) {
            console.warn('[rounds-map]', e.error?.message);
            setFailed(true);
          }
        });

        map.on('load', () => {
          if (!map) return;
          const layers = map.getStyle().layers ?? [];
          // Our own town labels replace the base map's smaller places.
          for (const l of layers) {
            if (l.type === 'symbol' && /place|label/.test(l.id) && !/country|continent/.test(l.id)) map.setLayoutProperty(l.id, 'visibility', 'none');
          }
          const firstLabel = layers.find((l) => l.type === 'symbol')?.id;
          map.addImage('rounds-hatch', hatchImage(INK), { pixelRatio: 1 });

          map.addSource('roi', { type: 'geojson', data: geo.roi });
          map.addLayer({ id: 'roi', type: 'fill', source: 'roi', paint: { 'fill-color': resolve('var(--color-map-outside)'), 'fill-opacity': 0.95 } }, firstLabel);
          map.addSource('area', { type: 'geojson', data: geo.outline });
          map.addLayer({ id: 'area-hatch', type: 'fill', source: 'area', paint: { 'fill-pattern': 'rounds-hatch' } }, firstLabel);
          map.addSource('day', { type: 'geojson', data: EMPTY });
          map.addLayer({ id: 'day-fill', type: 'fill', source: 'day', paint: { 'fill-color': INK, 'fill-opacity': 0.13 } }, firstLabel);
          map.addLayer({ id: 'day-edge', type: 'line', source: 'day', paint: { 'line-color': INK, 'line-width': 2.5 }, layout: { 'line-join': 'round' } }, firstLabel);
          map.addLayer({ id: 'area-edge', type: 'line', source: 'area', paint: { 'line-color': INK, 'line-width': 1.4, 'line-dasharray': [3, 2.5], 'line-opacity': 0.8 } }, firstLabel);

          // Round towns as stops, reference towns as grey dots. Real DOM
          // markers so the colours are the theme's and hover is simple.
          const markers = new Map<string, HTMLElement>();
          for (const t of townDays) {
            if (!t.hub && !referenceTowns.has(t.name)) continue;
            const el = document.createElement('div');
            const left = labelLeft.has(t.name);
            el.className = 'rounds-stop' + (t.hub ? '' : ' rounds-stop--ref') + (left ? ' rounds-stop--left' : '');
            el.innerHTML = `<span class="rounds-stop__dot"></span><span class="rounds-stop__label"></span>`;
            (el.querySelector('.rounds-stop__label') as HTMLElement).textContent = t.label;
            if (t.hub) {
              (el.querySelector('.rounds-stop__dot') as HTMLElement).style.background = dayPie(t.days, (d) => resolve(dayColour(d)));
              el.addEventListener('mouseenter', () => townRef.current(t.name));
              el.addEventListener('mouseleave', () => townRef.current(null));
              el.addEventListener('click', (e) => {
                e.stopPropagation();
                townRef.current(t.name);
              });
            }
            new maplibre.Marker({ element: el, anchor: left ? 'right' : 'left', offset: [left ? 9 : -9, 0] }).setLngLat([t.lng, t.lat]).addTo(map);
            markers.set(t.name, el);
          }
          const storeEl = document.createElement('div');
          storeEl.className = 'rounds-store';
          storeEl.innerHTML = `<svg viewBox="0 0 26 34" width="26" height="34" aria-hidden="true"><path d="M13 33s11-11.5 11-20A11 11 0 0 0 2 13c0 8.5 11 20 11 20z" fill="${INK}" stroke="#fff" stroke-width="2"/><circle cx="13" cy="13" r="4" fill="#fff"/></svg><span>Our store</span>`;
          new maplibre.Marker({ element: storeEl, anchor: 'bottom' }).setLngLat([store.lng, store.lat]).addTo(map);
          if (pin) new maplibre.Marker({ color: INK }).setLngLat([pin.lng, pin.lat]).addTo(map);

          // Point anywhere: that spot's days.
          const at = (e: import('maplibre-gl').MapMouseEvent) => {
            const p: [number, number] = [e.lngLat.lng, e.lngLat.lat];
            const ni = inside(p, geo.dryNi);
            setSpot({ x: e.point.x, y: e.point.y, unit: 'px', flip: e.point.x > map!.getCanvas().clientWidth * 0.62, title: ni ? 'Around here' : 'Outside Northern Ireland', days: ni ? deliveryDaysFor({ lat: p[1], lng: p[0] }) : [], outside: !ni, ring: true });
          };
          map.on('mousemove', at);
          map.on('click', at);
          map.getCanvas().addEventListener('mouseleave', () => setSpot(null));

          live.current = { map, geo, markers };
          const place = () => {
            const m = map!;
            setProjector({ project: (ll) => m.project(ll), width: m.getCanvas().clientWidth });
          };
          map.on('move', place);
          map.on('resize', place);
          place();
          setReady(true);
        });
      } catch (err) {
        console.warn('[rounds-map]', err);
        setFailed(true);
      }
    })();
    return () => {
      cancelled = true;
      live.current = null;
      map?.remove();
    };
    // Built once per pin; the day and town are applied by the effect below.
  }, [pin, near]);

  // Day and town: tint the day's area, fade towns not on it, enlarge the rest.
  useEffect(() => {
    const l = live.current;
    if (!ready || !l) return;
    const src = l.map.getSource('day') as import('maplibre-gl').GeoJSONSource | undefined;
    src?.setData(day ? l.geo.days[String(day)]! : EMPTY);
    if (day) {
      const c = resolve(dayColour(day));
      l.map.setPaintProperty('day-fill', 'fill-color', c);
      l.map.setPaintProperty('day-edge', 'line-color', c);
    }
    l.map.setPaintProperty('area-edge', 'line-opacity', day ? 0.35 : 0.8);
    for (const t of townDays) {
      const el = l.markers.get(t.name);
      if (!el || !t.hub) continue;
      const on = !day || t.days.includes(day);
      el.classList.toggle('is-faint', !on);
      el.classList.toggle('is-big', (!!day && on) || town === t.name);
    }
  }, [day, town, ready]);

  // A hovered town's card sits on the town: placed on the live map once it's
  // ready (re-placed as the map moves), else on the drawn map.
  const t = town ? townDays.find((x) => x.name === town) : undefined;
  let townTip: Tip = null;
  if (t && projector) {
    const p = projector.project([t.lng, t.lat]);
    townTip = { x: p.x, y: p.y, unit: 'px', flip: p.x > projector.width * 0.62, title: t.label, days: t.days };
  } else if (t) {
    const p = roundShapes.towns.find((x) => x.name === t.name);
    townTip = p ? { x: p.x, y: p.y, unit: '%', flip: p.x > 62, title: t.label, days: t.days } : null;
  }
  const tip = townTip ?? spot;
  const flip = !!tip?.flip;
  const pinPoint = pin ? drawnPoint(pin.lat, pin.lng) : null;

  return (
    <div className={cn('min-w-0', className)}>
      {chips && (
        <div role="group" aria-label="Show one day's round" className="mb-3 flex flex-wrap gap-2">
          <button
            type="button"
            aria-pressed={day === 0}
            onClick={() => onDay(0)}
            className={cn('min-h-10 rounded-full border px-4 text-[0.9375rem] font-semibold', day === 0 ? 'border-ink bg-ink text-ink-inverse' : 'border-line-strong bg-ground hover:border-ink')}
          >
            Every round
          </button>
          {weekdays.map((d) => (
            <button
              key={d}
              type="button"
              aria-pressed={day === d}
              onClick={() => onDay(day === d ? 0 : d)}
              className="min-h-10 rounded-full border-2 px-4 text-[0.9375rem] font-semibold transition-colors"
              style={day === d ? { background: dayColour(d), borderColor: dayColour(d), color: dayInk(d) } : { borderColor: dayColour(d) }}
            >
              {dayShort(d)}
              {pin?.days.includes(d) && <span className="sr-only"> (your delivery day)</span>}
            </button>
          ))}
        </div>
      )}

      <figure ref={frame} className="m-0 overflow-hidden rounded-lg border border-line bg-ground">
        <p className="sr-only">
          {pin
            ? `Map of our delivery rounds. ${pin.label} ${pin.days.length ? `gets the van on ${pin.days.map(dayName).join(', ')}` : 'is outside them'}.`
            : 'Map of our five delivery rounds around Omagh. The town table below lists every town and its days.'}
        </p>
        <div className="relative">
          {!ready && <RoundsDrawn day={day} town={town} onTown={onTown} pin={pinPoint} />}
          {!failed && (
            // MapLibre gets its own inner div (it adds classes React must not
            // overwrite). No role="img": the canvas is focusable (register #70).
            <div inert={!ready} className={ready ? 'relative aspect-[720/560] w-full' : 'pointer-events-none absolute inset-0 opacity-0'}>
              <div ref={box} className="size-full" />
              <span className="pointer-events-none absolute bottom-3 left-3 rounded-xs bg-ground/80 px-1.5 py-0.5 text-xs italic text-ink-muted">Republic of Ireland · no delivery</span>
            </div>
          )}
          {tip && (
            <>
              {tip.ring && (
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute z-10 size-7 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-ink shadow-[0_0_0_3px_rgb(255_255_255/0.85)]"
                  style={{ left: `${tip.x}${tip.unit}`, top: `${tip.y}${tip.unit}` }}
                />
              )}
              <div
                className="pointer-events-none absolute z-20 min-w-56 rounded-md bg-ground p-3.5 shadow-[0_10px_30px_-8px_rgb(30_22_34/0.35),0_0_0_1px_rgb(30_22_34/0.06)]"
                style={{ left: `${tip.x}${tip.unit}`, top: `${tip.y}${tip.unit}`, transform: flip ? 'translate(calc(-100% - 18px), -50%)' : 'translate(18px, -50%)' }}
              >
                <p className="text-base font-bold">{tip.title}</p>
                <p className="mt-2 flex gap-1" aria-hidden="true">
                  {weekdays.map((d) => {
                    const on = tip.days.includes(d);
                    return (
                      <span
                        key={d}
                        className={cn('grid h-6 w-9 place-items-center rounded-sm text-xs font-bold', !on && 'text-ink-muted/60 shadow-[inset_0_0_0_1px_var(--color-line)]')}
                        style={on ? { background: dayColour(d), color: dayInk(d) } : undefined}
                      >
                        {dayShort(d)}
                      </span>
                    );
                  })}
                </p>
                <p className="mt-2 text-sm text-ink-muted">
                  {tip.outside
                    ? 'We deliver in Northern Ireland only. Order online and collect from the store.'
                    : tip.days.length
                      ? `Van comes ${shortList(tip.days)} · 10am–4pm`
                      : 'Outside our rounds. Order online and collect from the store.'}
                </p>
              </div>
            </>
          )}
        </div>
        <figcaption className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-line px-4 py-3 text-[0.8125rem] text-ink-muted">
          <span className="inline-flex items-center gap-2">
            <svg width="26" height="10" aria-hidden="true">
              <line x1="0" y1="5" x2="26" y2="5" stroke="var(--color-ink)" strokeWidth="1.5" strokeDasharray="4 3" />
            </svg>
            Edge of our delivery area
          </span>
          <span className="inline-flex items-center gap-2">
            <i aria-hidden="true" className="inline-block size-3.5 rounded-full" style={{ background: dayPie([1, 4, 5]) }} />
            Town colours show the days the van comes
          </span>
          <span className="sm:ml-auto">Point anywhere on the map to see its days</span>
          {ready && (
            <span className="w-full text-xs">
              Map <a href="https://openfreemap.org" className="underline underline-offset-2" rel="noopener" target="_blank">OpenFreeMap</a> ©{' '}
              <a href="https://www.openmaptiles.org/" className="underline underline-offset-2" rel="noopener" target="_blank">OpenMapTiles</a>, data ©{' '}
              <a href="https://www.openstreetmap.org/copyright" className="underline underline-offset-2" rel="noopener" target="_blank">OpenStreetMap contributors</a>
            </span>
          )}
        </figcaption>
      </figure>
    </div>
  );
}
