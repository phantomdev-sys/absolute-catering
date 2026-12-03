'use client';

import { useEffect, useRef, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import { store, mapTowns, deliveryRounds, roundRadiusMiles } from '@/content/delivery';
import { roundAreas } from '@/lib/delivery-geo';
import { cn } from '@/lib/cn';
import { RadiusMap } from '@/components/delivery/radius-map';

/**
 * The delivery area on a real map: the store, the van's rounds drawn as true
 * circles on the ground (15 miles around each round's towns, merged into one
 * outline), a day picker that highlights one round, and the customer's
 * postcode dropped as a pin. 3 Dec 2026: replaced the single 30-mile circle.
 *
 * Decided 26 Oct 2026 (Alex): MapLibre with OpenFreeMap tiles rather than
 * Google Maps. No API key, no billing, no cookies (so no consent banner), and
 * styled in the brand colours. The OpenStreetMap data licence requires a
 * visible credit; it sits as a small line under the legend (26 Oct 2026),
 * not over the map.
 *
 * The SVG ring (RadiusMap) renders first and stays if the map can't load
 * (no WebGL, tiles blocked, JavaScript off), so the page never shows a hole.
 */

export type Pin = { lat: number; lng: number; label: string; days: number[] };

// "Liberty": OpenFreeMap's full-colour style (fields, water, roads), chosen
// 27 Oct 2026 over the grey "positron" for a warmer, more local feel.
const STYLE = 'https://tiles.openfreemap.org/styles/liberty';
// Map paint needs literal colours, so read the theme tokens at runtime.
const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const EMPTY: GeoJSON.FeatureCollection = { type: 'FeatureCollection', features: [] };

/** Every [lng, lat] in a polygon or multipolygon, for fitting the view. */
function coordsOf(f: GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>): number[][] {
  return f.geometry.type === 'Polygon' ? f.geometry.coordinates.flat() : f.geometry.coordinates.flat(2);
}

const dayName = (d: number) => deliveryRounds.find((r) => r.weekday === d)?.day ?? '';

function markerEl(colour: string, size: number) {
  const el = document.createElement('div');
  el.style.cssText = `width:${size}px;height:${size}px;border-radius:9999px;background:${colour};border:3px solid ${token('--color-ground')};box-shadow:0 1px 4px rgba(0,0,0,.35)`;
  return el;
}

export function DeliveryAreaMap({ pin, className }: { pin?: Pin; className?: string }) {
  // 0 = every round; otherwise the weekday whose round is highlighted.
  const [day, setDay] = useState<number>(0);
  const box = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLElement>(null);
  // MapLibre is a large download, so it's only fetched once the map is about
  // to scroll into view (matters on the homepage, where it sits mid-page).
  const [near, setNear] = useState(false);

  useEffect(() => {
    const el = frame.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setNear(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: '400px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const live = useRef<{ map: import('maplibre-gl').Map; bounds: import('maplibre-gl').LngLatBounds } | null>(null);

  // The map is built in a hidden box the size of the SVG; once it's shown at
  // full height, resize and refit so the rounds fill the frame.
  useEffect(() => {
    if (!ready || !live.current) return;
    live.current.map.resize();
    live.current.map.fitBounds(live.current.bounds, { padding: 28, animate: false });
  }, [ready]);

  useEffect(() => {
    if (!near) return;
    let map: import('maplibre-gl').Map | undefined;
    let cancelled = false;

    (async () => {
      try {
        const maplibre = await import('maplibre-gl');
        if (cancelled || !box.current) return;
        // Served from public/ (scripts/copy-maplibre-worker.mjs); MapLibre's own
        // relative worker URL doesn't survive bundling.
        maplibre.setWorkerUrl(`/vendor/maplibre/maplibre-gl-worker-${maplibre.getVersion()}.mjs`);
        const area = roundAreas().all as GeoJSON.Feature<GeoJSON.Polygon | GeoJSON.MultiPolygon>;
        const ring = coordsOf(area) as [number, number][];
        const BRAND = token('--color-brand');
        const ACCENT = token('--color-accent');
        const INK = token('--color-ink');
        const TEAL = token('--color-teal');
        const bounds = new maplibre.LngLatBounds(ring[0], ring[0]);
        for (const c of ring) bounds.extend(c);
        if (pin) bounds.extend([pin.lng, pin.lat]);

        map = new maplibre.Map({
          container: box.current,
          style: STYLE,
          bounds,
          fitBoundsOptions: { padding: 28 },
          cooperativeGestures: true,
          // Credit is shown in our own caption below the map (see figcaption),
          // so it can't sit over the map or the legend.
          attributionControl: false,
          dragRotate: false,
          pitchWithRotate: false,
        });
        map.touchZoomRotate.disableRotation();
        map.addControl(new maplibre.NavigationControl({ showCompass: false }), 'top-right');

        map.on('error', (e) => {
          // A missing tile is fine; a style that never loads is not.
          if (!map?.isStyleLoaded()) {
            console.warn('[delivery-map]', e.error?.message);
            setFailed(true);
          }
        });

        map.on('load', () => {
          if (!map) return;
          map.addSource('area', { type: 'geojson', data: area });
          map.addLayer({ id: 'area-fill', type: 'fill', source: 'area', paint: { 'fill-color': TEAL, 'fill-opacity': 0.16 } });
          map.addLayer({
            id: 'area-edge',
            type: 'line',
            source: 'area',
            paint: { 'line-color': ACCENT, 'line-width': 2.5, 'line-dasharray': [3, 2] },
          });
          // The chosen day's round, drawn over the whole area.
          map.addSource('day', { type: 'geojson', data: EMPTY });
          map.addLayer({ id: 'day-fill', type: 'fill', source: 'day', paint: { 'fill-color': ACCENT, 'fill-opacity': 0.22 } });
          map.addLayer({ id: 'day-edge', type: 'line', source: 'day', paint: { 'line-color': ACCENT, 'line-width': 3 } });

          // Our own town labels (content/delivery.ts): at the zoom that fits the
          // whole area the base map only names a few big towns. The base
          // map's village and hamlet labels are hidden so they can't double up.
          for (const id of ['label_village', 'label_other']) {
            if (map.getLayer(id)) map.setLayoutProperty(id, 'visibility', 'none');
          }
          // Base town/city labels stay for places outside our list (Belfast,
          // Letterkenny…) but skip ones we label ourselves, so none doubles up.
          const ours = [...mapTowns.map((t) => t.name), 'Derry/Londonderry', 'Londonderry', 'Derry'];
          for (const id of ['label_town', 'label_city']) {
            const f = map.getLayer(id) ? map.getFilter(id) : undefined;
            if (f) map.setFilter(id, ['all', f, ['!', ['in', ['get', 'name'], ['literal', ours]]]] as import('maplibre-gl').FilterSpecification);
          }
          const rank = { village: 1, town: 2, city: 3 } as const;
          map.addSource('towns', {
            type: 'geojson',
            data: {
              type: 'FeatureCollection',
              features: mapTowns
                .filter((t) => t.name !== 'Omagh')
                .map((t) => ({
                  type: 'Feature',
                  properties: { name: t.name, kind: t.kind, rank: rank[t.kind] },
                  geometry: { type: 'Point', coordinates: [t.lng, t.lat] },
                })),
            },
          });
          map.addLayer({
            id: 'town-dots',
            type: 'circle',
            source: 'towns',
            paint: {
              'circle-radius': ['match', ['get', 'kind'], 'village', 2.5, 3.5],
              'circle-color': INK,
              'circle-stroke-color': token('--color-ground'),
              'circle-stroke-width': 1,
            },
          });
          map.addLayer({
            id: 'town-labels',
            type: 'symbol',
            source: 'towns',
            layout: {
              'text-field': ['get', 'name'],
              'text-font': ['match', ['get', 'kind'], 'village', ['literal', ['Noto Sans Regular']], ['literal', ['Noto Sans Bold']]],
              'text-size': ['match', ['get', 'kind'], 'village', 11.5, 'town', 13, 14],
              'text-variable-anchor': ['top', 'bottom', 'right', 'left'],
              'text-radial-offset': 0.55,
              'text-justify': 'auto',
              'symbol-sort-key': ['-', 0, ['get', 'rank']],
            },
            paint: {
              'text-color': INK,
              'text-halo-color': token('--color-ground'),
              'text-halo-width': 1.6,
            },
          });
          map.addSource('store', {
            type: 'geojson',
            data: { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [store.lng, store.lat] } },
          });
          map.addLayer({
            id: 'store-label',
            type: 'symbol',
            source: 'store',
            layout: {
              'text-field': 'Omagh · our store',
              'text-font': ['Noto Sans Bold'],
              'text-size': 14,
              'text-anchor': 'left',
              'text-offset': [1.1, 0],
              'text-allow-overlap': true,
            },
            paint: { 'text-color': BRAND, 'text-halo-color': token('--color-ground'), 'text-halo-width': 2 },
          });

          new maplibre.Marker({ element: markerEl(BRAND, 22) })
            .setLngLat([store.lng, store.lat])
            .setPopup(new maplibre.Popup({ offset: 14, closeButton: false }).setText('Absolute Catering Supplies · our store'))
            .addTo(map);

          if (pin) {
            new maplibre.Marker({ color: pin.days.length ? ACCENT : INK })
              .setLngLat([pin.lng, pin.lat])
              .setPopup(
                new maplibre.Popup({ offset: 28, closeButton: false }).setText(
                  `${pin.label}: ${pin.days.length ? `we deliver here on ${pin.days.map(dayName).join(', ')}` : 'click & collect'}`,
                ),
              )
              .addTo(map)
              .togglePopup();
          }
          live.current = { map, bounds };
          setReady(true);
        });
      } catch (err) {
        console.warn('[delivery-map]', err);
        setFailed(true);
      }
    })();

    return () => {
      cancelled = true;
      live.current = null;
      map?.remove();
    };
  }, [pin, near]);

  // Highlight the chosen day's round without rebuilding the map.
  useEffect(() => {
    const map = live.current?.map;
    const src = map?.getSource('day') as import('maplibre-gl').GeoJSONSource | undefined;
    if (!src) return;
    const f = day ? roundAreas().byDay.get(day as never) : undefined;
    src.setData(f ? (f as GeoJSON.Feature) : EMPTY);
  }, [day, ready]);

  const summary = pin
    ? `Map of our delivery rounds around Omagh, with ${pin.label} marked ${pin.days.length ? `inside them (delivery on ${pin.days.map(dayName).join(', ')})` : 'outside them'}.`
    : `Map of our delivery rounds: ${roundRadiusMiles} miles around the towns on each weekday's round.`;

  const chip = (on: boolean) =>
    cn(
      'min-h-11 rounded-full border px-4 text-sm font-semibold',
      on ? 'border-accent bg-accent text-accent-ink' : 'border-line-strong bg-ground hover:border-ink',
    );

  return (
    <figure ref={frame} className={className ? `relative ${className}` : 'relative'}>
      <div role="group" aria-label="Show a day’s delivery round" className="mb-3 flex flex-wrap gap-2">
        <button type="button" aria-pressed={day === 0} onClick={() => setDay(0)} className={chip(day === 0)}>
          All days
        </button>
        {deliveryRounds.map((r) => (
          <button
            key={r.weekday}
            type="button"
            aria-pressed={day === r.weekday}
            onClick={() => setDay(r.weekday)}
            className={chip(day === r.weekday)}
          >
            {r.day.slice(0, 3)}
            {pin?.days.includes(r.weekday) && <span className="sr-only"> (your delivery day)</span>}
            {pin?.days.includes(r.weekday) && <span aria-hidden="true"> ✓</span>}
          </button>
        ))}
      </div>
      {day !== 0 && (
        <p className="mb-3 text-sm">
          <strong>{dayName(day)}:</strong> within {roundRadiusMiles} miles of{' '}
          {deliveryRounds.find((r) => r.weekday === day)!.towns.map((t) => t.name).join(', ')}
        </p>
      )}
      {/* The SVG version sits underneath until the real map has drawn. */}
      {ready && <p className="sr-only">{summary}</p>}
      {!ready && <RadiusMap pin={pin} day={day} />}
      {!failed && (
        // No role="img" here: MapLibre puts a focusable canvas inside, and an
        // image can't contain a control (axe nested-interactive, register #70).
        // The description is read from the sr-only line below instead.
        // MapLibre gets its own inner div: it adds classes to its container
        // (position: relative among them), and React rewriting className on
        // `ready` would strip them and shift the canvas over the day buttons.
        <div
          inert={!ready}
          className={
            ready
              ? 'h-[26rem] w-full overflow-hidden rounded-md border border-line md:h-[32rem]'
              : 'pointer-events-none absolute inset-0 opacity-0'
          }
        >
          <div ref={box} className="size-full" />
        </div>
      )}
      {ready && (
        <figcaption className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-ink-muted">
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="inline-block size-3.5 rounded-full border-2 border-white bg-brand shadow" />
            Our store, Gortrush, Omagh
          </span>
          <span className="inline-flex items-center gap-2">
            <span aria-hidden="true" className="inline-block h-3 w-5 rounded-sm border-2 border-dashed border-accent bg-teal-soft" />
            Our delivery rounds
          </span>
          {pin && (
            <span className="inline-flex items-center gap-2">
              <span aria-hidden="true" className={`inline-block size-3.5 rounded-full ${pin.days.length ? 'bg-accent' : 'bg-ink'}`} />
              {pin.label}
            </span>
          )}
          <span className="w-full text-xs">
            Map{' '}
            <a href="https://openfreemap.org" className="underline underline-offset-2" rel="noopener" target="_blank">
              OpenFreeMap
            </a>{' '}
            ©{' '}
            <a href="https://www.openmaptiles.org/" className="underline underline-offset-2" rel="noopener" target="_blank">
              OpenMapTiles
            </a>
            , data ©{' '}
            <a href="https://www.openstreetmap.org/copyright" className="underline underline-offset-2" rel="noopener" target="_blank">
              OpenStreetMap contributors
            </a>
          </span>
        </figcaption>
      )}
    </figure>
  );
}
