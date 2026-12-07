'use client';

import { useEffect, useRef, useState } from 'react';
import 'maplibre-gl/dist/maplibre-gl.css';
import { deliveryRounds, mapTowns, store } from '@/content/delivery';
import { cn } from '@/lib/cn';
import { DaySwitch } from './day-switch';
import { DayMini, RoundsOutline } from './rounds-outline';
import {
  coastColour,
  dayName,
  dayShort,
  daysColour,
  edgeColour,
  landColour,
  mutedColour,
  outlinePoint,
  pickedColour,
  resolve,
  roundSentence,
  roundShapes,
} from './rounds-style';

/**
 * The delivery rounds on a real map (MapLibre + OpenFreeMap tiles, decided
 * 26 Oct 2026): the area split into patches by which days the van comes,
 * shaded by how many; hover or tap a patch for its days; pick a day to see one
 * round. Under it, the week at a glance: one small map per weekday.
 *
 * 3 Dec 2026 (Alex, from the canvas mock-up): replaces the 30-mile circle.
 * Shapes come from scripts/build-delivery-map.ts. The SVG outline
 * (RoundsOutline) shows until the live map has drawn, and stays if it can't.
 */

export type RoundsFocus = { label: string; days: number[] } | null;
type Pin = { lat: number; lng: number; label: string; days: number[] };
type Tip = { x: number; y: number; days: number[]; flip: boolean } | null;

const STYLE = 'https://tiles.openfreemap.org/styles/liberty';
const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const parseDays = (v: unknown): number[] => (Array.isArray(v) ? v : typeof v === 'string' ? JSON.parse(v) : []);
const list = (days: number[]) => {
  const n = days.map(dayShort);
  return n.length <= 1 ? (n[0] ?? '') : `${n.slice(0, -1).join(', ')} & ${n.at(-1)}`;
};

function fillExpression(day: number) {
  return day
    ? ['case', ['in', day, ['get', 'days']], resolve(pickedColour), resolve(mutedColour)]
    : ['match', ['get', 'count'], 1, resolve(daysColour[1]), 2, resolve(daysColour[2]), 3, resolve(daysColour[3]), resolve(daysColour[4])];
}

export function RoundsMap({
  pin,
  day: dayProp,
  onDay,
  onFocus,
  mine = [],
  glance = true,
  className,
}: {
  pin?: Pin;
  /** Show "the week at a glance" under the map (the homepage puts it full width instead). */
  glance?: boolean;
  /** Controlled day (0 = every round); leave out to let the map keep its own. */
  day?: number;
  onDay?: (day: number) => void;
  onFocus?: (focus: RoundsFocus) => void;
  /** Days to mark as the customer's own on the day switch. */
  mine?: number[];
  className?: string;
}) {
  const [ownDay, setOwnDay] = useState(0);
  const day = dayProp ?? ownDay;
  const setDay = (d: number) => (onDay ? onDay(d) : setOwnDay(d));

  const frame = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const live = useRef<{ map: import('maplibre-gl').Map; bounds: import('maplibre-gl').LngLatBounds } | null>(null);
  const [near, setNear] = useState(false);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [tip, setTip] = useState<Tip>(null);
  const [outlineActive, setOutlineActive] = useState<number | null>(null);
  const focusRef = useRef(onFocus);
  useEffect(() => {
    focusRef.current = onFocus;
  }, [onFocus]);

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
    if (!ready || !live.current) return;
    live.current.map.resize();
    live.current.map.fitBounds(live.current.bounds, { padding: 16, animate: false });
  }, [ready]);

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
            return r.json();
          }),
        ]);
        if (cancelled || !box.current) return;
        maplibre.setWorkerUrl(`/vendor/maplibre/maplibre-gl-worker-${maplibre.getVersion()}.mjs`);
        const INK = token('--color-ink');
        const BRAND = token('--color-brand');
        const GROUND = token('--color-ground');
        const bounds = new maplibre.LngLatBounds();
        const walk = (c: unknown): void => {
          if (Array.isArray(c) && typeof c[0] === 'number') bounds.extend(c as [number, number]);
          else if (Array.isArray(c)) c.forEach(walk);
        };
        walk(geo.outline.geometry.coordinates);
        if (pin) bounds.extend([pin.lng, pin.lat]);

        map = new maplibre.Map({
          container: box.current,
          style: STYLE,
          bounds,
          fitBoundsOptions: { padding: 16 },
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
          const style = map.getStyle();
          // Quieter base map, so the rounds read first: fields and woods faded,
          // the base map's own village labels off (ours replace them).
          for (const l of style.layers ?? []) {
            if (l.type === 'fill' && /landcover|landuse|park|wood|grass|farm|forest/.test(l.id)) map.setPaintProperty(l.id, 'fill-opacity', 0.25);
            if (['label_village', 'label_other'].includes(l.id)) map.setLayoutProperty(l.id, 'visibility', 'none');
          }
          const ours = [...mapTowns.map((t) => t.name), 'Derry/Londonderry', 'Londonderry', 'Derry'];
          for (const id of ['label_town', 'label_city']) {
            const f = map.getLayer(id) ? map.getFilter(id) : undefined;
            if (f) map.setFilter(id, ['all', f, ['!', ['in', ['get', 'name'], ['literal', ours]]]] as import('maplibre-gl').FilterSpecification);
          }
          const firstLabel = style.layers?.find((l) => l.type === 'symbol')?.id;

          map.addSource('patches', { type: 'geojson', data: geo.patches });
          map.addLayer(
            {
              id: 'patch-fill',
              type: 'fill',
              source: 'patches',
              paint: {
                'fill-color': fillExpression(day) as never,
                'fill-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 0.88, 0.66],
              },
            },
            firstLabel,
          );
          map.addLayer({ id: 'patch-edge', type: 'line', source: 'patches', paint: { 'line-color': GROUND, 'line-width': 1 } }, firstLabel);
          map.addSource('outline', { type: 'geojson', data: geo.outline });
          map.addLayer({ id: 'outline', type: 'line', source: 'outline', paint: { 'line-color': resolve(edgeColour), 'line-width': 2 } }, firstLabel);
          map.addLayer({
            id: 'patch-hover',
            type: 'line',
            source: 'patches',
            paint: { 'line-color': INK, 'line-width': 2.5, 'line-opacity': ['case', ['boolean', ['feature-state', 'hover'], false], 1, 0] },
          });

          const rank = { village: 1, town: 2, city: 3 } as const;
          map.addSource('towns', {
            type: 'geojson',
            data: {
              type: 'FeatureCollection',
              features: mapTowns
                .filter((t) => t.name !== 'Omagh')
                .map((t) => ({ type: 'Feature', properties: { name: t.name, kind: t.kind, rank: rank[t.kind] }, geometry: { type: 'Point', coordinates: [t.lng, t.lat] } })),
            },
          });
          map.addLayer({
            id: 'town-dots',
            type: 'circle',
            source: 'towns',
            paint: { 'circle-radius': ['match', ['get', 'kind'], 'village', 2.5, 3.5], 'circle-color': INK, 'circle-stroke-color': GROUND, 'circle-stroke-width': 1 },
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
            paint: { 'text-color': INK, 'text-halo-color': GROUND, 'text-halo-width': 1.6 },
          });
          map.addSource('store', { type: 'geojson', data: { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [store.lng, store.lat] } } });
          map.addLayer({
            id: 'store-label',
            type: 'symbol',
            source: 'store',
            layout: { 'text-field': 'Omagh · our store', 'text-font': ['Noto Sans Bold'], 'text-size': 14, 'text-anchor': 'left', 'text-offset': [1.1, 0], 'text-allow-overlap': true },
            paint: { 'text-color': BRAND, 'text-halo-color': GROUND, 'text-halo-width': 2 },
          });
          const dot = document.createElement('div');
          dot.style.cssText = `width:22px;height:22px;border-radius:9999px;background:${BRAND};border:3px solid ${GROUND};box-shadow:0 1px 4px rgba(0,0,0,.35)`;
          new maplibre.Marker({ element: dot }).setLngLat([store.lng, store.lat]).addTo(map);
          if (pin) new maplibre.Marker({ color: pin.days.length ? token('--color-accent') : INK }).setLngLat([pin.lng, pin.lat]).addTo(map);

          // Hover (and tap, on a phone): outline the patch and say its days.
          let hovered: string | number | undefined;
          const setHover = (id?: string | number) => {
            if (hovered !== undefined) map?.setFeatureState({ source: 'patches', id: hovered }, { hover: false });
            hovered = id;
            if (id !== undefined) map?.setFeatureState({ source: 'patches', id }, { hover: true });
          };
          const show = (e: import('maplibre-gl').MapLayerMouseEvent) => {
            const f = e.features?.[0];
            if (!f) return;
            const days = parseDays(f.properties?.days);
            setHover(f.id);
            setTip({ x: e.point.x, y: e.point.y, days, flip: e.point.x > map!.getCanvas().clientWidth * 0.6 });
            focusRef.current?.({ label: 'This area', days });
          };
          map.on('mousemove', 'patch-fill', (e) => {
            map!.getCanvas().style.cursor = 'pointer';
            show(e);
          });
          map.on('click', 'patch-fill', show);
          map.on('mouseleave', 'patch-fill', () => {
            map!.getCanvas().style.cursor = '';
            setHover(undefined);
            setTip(null);
            focusRef.current?.(null);
          });

          live.current = { map, bounds };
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
    // The map is built once per pin; the day is applied by the effect below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin, near]);

  useEffect(() => {
    const map = live.current?.map;
    if (ready && map?.getLayer('patch-fill')) map.setPaintProperty('patch-fill', 'fill-color', fillExpression(day) as never);
  }, [day, ready]);

  const pinPoint = pin ? { ...outlinePoint(pin.lat, pin.lng), label: pin.label } : null;
  const outlineDays = outlineActive !== null ? roundShapes.patches[outlineActive]?.days : undefined;
  const summary = pin
    ? `Map of our delivery rounds. ${pin.label} is ${pin.days.length ? `on them: delivery on ${pin.days.map(dayName).join(', ')}` : 'outside them'}.`
    : 'Map of our delivery rounds around Omagh. Darker areas get the van on more days each week.';

  return (
    <div className={cn('min-w-0', className)}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <DaySwitch value={day} onChange={setDay} mine={mine} />
        <p className="max-w-xs text-sm text-ink-muted" aria-live="polite">
          {day ? roundSentence(day) : 'Darker areas get the van on more days. Pick a day to see one round.'}
        </p>
      </div>

      <figure ref={frame} className="relative m-0">
        <p className="sr-only">{summary}</p>
        {!ready && (
          <RoundsOutline
            day={day}
            active={outlineActive}
            pin={pinPoint}
            onArea={(i) => {
              setOutlineActive(i);
              const p = i !== null ? roundShapes.patches[i] : undefined;
              onFocus?.(p ? { label: 'This area', days: p.days } : null);
            }}
          />
        )}
        {!ready && outlineDays && outlineActive !== null && (
          <Tooltip x={`${roundShapes.patches[outlineActive]!.x}%`} y={`${roundShapes.patches[outlineActive]!.y}%`} days={outlineDays} flip={roundShapes.patches[outlineActive]!.x > 60} />
        )}
        {!failed && (
          // MapLibre gets its own inner div: it adds classes to its container
          // that React must not overwrite. No role="img": the canvas inside is
          // focusable (register #70).
          <div
            inert={!ready}
            className={ready ? 'relative aspect-[720/560] w-full overflow-hidden rounded-md border border-line' : 'pointer-events-none absolute inset-0 opacity-0'}
          >
            <div ref={box} className="size-full" />
            {ready && tip && <Tooltip x={`${tip.x}px`} y={`${tip.y}px`} days={tip.days} flip={tip.flip} />}
          </div>
        )}
        <figcaption className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-ink-muted">
          <span className="font-semibold text-ink">Delivery days each week</span>
          {[1, 2, 3, 4].map((n) => (
            <span key={n} className="inline-flex items-center gap-1.5">
              <i aria-hidden="true" className="inline-block size-3 rounded-full" style={{ background: daysColour[n] }} />
              {n} {n === 1 ? 'day' : 'days'}
            </span>
          ))}
          <span className="inline-flex items-center gap-1.5">
            <i aria-hidden="true" className="inline-block size-3 rounded-full" style={{ background: landColour, boxShadow: `inset 0 0 0 1px ${coastColour}` }} />
            Outside: click &amp; collect
          </span>
          {ready && (
            <span className="w-full text-xs">
              Map{' '}
              <a href="https://openfreemap.org" className="underline underline-offset-2" rel="noopener" target="_blank">OpenFreeMap</a> ©{' '}
              <a href="https://www.openmaptiles.org/" className="underline underline-offset-2" rel="noopener" target="_blank">OpenMapTiles</a>, data ©{' '}
              <a href="https://www.openstreetmap.org/copyright" className="underline underline-offset-2" rel="noopener" target="_blank">OpenStreetMap contributors</a>
            </span>
          )}
        </figcaption>
      </figure>

      {glance && <WeekGlance day={day} onDay={setDay} mine={mine} className="mt-8" />}
    </div>
  );
}

/** "The week at a glance": one small map per weekday; click one to show that round. */
export function WeekGlance({ day, onDay, mine = [], className }: { day: number; onDay: (d: number) => void; mine?: number[]; className?: string }) {
  return (
    <div className={className}>
      <h3 className="text-lg font-bold">The week at a glance</h3>
      <p className="mt-1 text-sm text-ink-muted">Each card is one day&rsquo;s round: the towns the van visits, and the area around them it covers. Pick one to see it on the map.</p>
      <ul className="mt-4 grid grid-cols-1 gap-4 min-[480px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
        {deliveryRounds.map((r) => {
          const on = day === r.weekday;
          const yours = mine.includes(r.weekday);
          return (
            <li key={r.weekday}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onDay(on ? 0 : r.weekday)}
                className={cn(
                  'flex size-full flex-col gap-2 rounded-md border bg-ground p-2.5 text-left transition-[border-color,box-shadow,transform] hover:-translate-y-0.5 hover:border-line-strong motion-reduce:hover:translate-y-0',
                  on ? 'border-brand shadow-[0_0_0_2px_var(--color-brand)]' : 'border-line',
                  yours && 'bg-round-mine',
                )}
              >
                <DayMini day={r.weekday} />
                <span className="flex items-baseline justify-between gap-2 px-0.5">
                  <span className="font-display text-2xl leading-none">{r.day}</span>
                  <span className="text-xs text-ink-muted">10am–4pm</span>
                </span>
                {yours && <span className="px-0.5 text-xs font-semibold text-brand">Your delivery day</span>}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Tooltip({ x, y, days, flip }: { x: string; y: string; days: number[]; flip: boolean }) {
  return (
    <div
      className="pointer-events-none absolute z-20 min-w-52 rounded-md bg-ink p-3 text-ink-inverse shadow-lg"
      style={{ left: x, top: y, transform: flip ? 'translate(calc(-100% - 14px), -50%)' : 'translate(14px, -50%)' }}
    >
      <p className="text-xs opacity-75">Van comes on</p>
      <p className="mt-1.5 flex gap-1" aria-hidden="true">
        {deliveryRounds.map((r) => (
          <span
            key={r.weekday}
            className={cn('grid h-6 w-8 place-items-center rounded-sm text-xs font-bold', days.includes(r.weekday) ? 'bg-teal text-ink' : 'bg-white/10 text-white/50')}
          >
            {dayShort(r.weekday)}
          </span>
        ))}
      </p>
      <p className="mt-1.5 text-sm">{list(days)}, 10am–4pm</p>
    </div>
  );
}
