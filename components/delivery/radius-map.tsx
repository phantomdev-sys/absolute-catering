import { store, districts, deliveryRounds, roundRadiusMiles } from '@/content/delivery';
import { deliveryDaysFor } from '@/lib/delivery';

/**
 * The delivery rounds as a plain SVG, drawn from real coordinates: a circle
 * of `roundRadiusMiles` around every town on a round, merged into one shape,
 * the main town in each nearby postcode district, and the store. Pass a `day`
 * to highlight that day's round and a `pin` to drop the customer's postcode.
 *
 * It shows while the real map loads and stays if the map can't (no WebGL,
 * tiles blocked, JavaScript off). Projection is a local equirectangular one
 * (longitude scaled by cos(latitude)), accurate to well under a mile here.
 */

const W = 540;
const H = 420;
const PAD = 14;
const MILES_PER_DEG_LAT = 69.0;
const MILES_PER_DEG_LNG = 69.17 * Math.cos((store.lat * Math.PI) / 180);

// Miles east/north of the store.
const toMiles = (lat: number, lng: number) => ({
  x: (lng - store.lng) * MILES_PER_DEG_LNG,
  y: (lat - store.lat) * MILES_PER_DEG_LAT,
});

// Fit every round's circles into the drawing.
const hubs = [...new Map(deliveryRounds.flatMap((r) => r.towns).map((t) => [t.name, t])).values()];
const ext = hubs.reduce(
  (b, t) => {
    const m = toMiles(t.lat, t.lng);
    return {
      minX: Math.min(b.minX, m.x - roundRadiusMiles),
      maxX: Math.max(b.maxX, m.x + roundRadiusMiles),
      minY: Math.min(b.minY, m.y - roundRadiusMiles),
      maxY: Math.max(b.maxY, m.y + roundRadiusMiles),
    };
  },
  { minX: Infinity, maxX: -Infinity, minY: Infinity, maxY: -Infinity },
);
const PX_PER_MILE = Math.min((W - 2 * PAD) / (ext.maxX - ext.minX), (H - 2 * PAD) / (ext.maxY - ext.minY));
const OX = (W - (ext.maxX - ext.minX) * PX_PER_MILE) / 2 - ext.minX * PX_PER_MILE;
const OY = (H - (ext.maxY - ext.minY) * PX_PER_MILE) / 2 + ext.maxY * PX_PER_MILE;
const R = roundRadiusMiles * PX_PER_MILE;

function project(lat: number, lng: number) {
  const m = toMiles(lat, lng);
  return { x: OX + m.x * PX_PER_MILE, y: OY - m.y * PX_PER_MILE };
}

// Label side per town, chosen by hand so neighbours don't collide.
// Towns hidden on phones, where the labels are scaled up and these collide.
const MINOR = new Set(['BT94', 'BT75', 'BT93', 'BT69', 'BT92']);

const LABEL: Record<string, 'left' | 'right' | 'above' | 'below'> = {
  BT82: 'left',
  BT81: 'left',
  BT74: 'left',
  BT80: 'right',
  BT70: 'right',
  BT69: 'right',
  BT94: 'above',
  BT93: 'left',
  BT92: 'right',
  BT75: 'right',
  BT48: 'left',
  BT45: 'right',
  BT49: 'right',
  BT61: 'right',
};

type Pin = { lat: number; lng: number; label: string; days: number[] };

export function RadiusMap({ pin, day = 0, className }: { pin?: Pin; day?: number; className?: string }) {
  // Towns that would sit on or past the edge of the drawing are left off.
  const shown = districts.filter((d) => {
    if (!LABEL[d.outcode]) return false;
    const p = project(d.lat, d.lng);
    return p.x > 40 && p.x < W - 40 && p.y > 24 && p.y < H - 24;
  });
  const round = deliveryRounds.find((r) => r.weekday === day);
  const pinPoint = pin ? project(pin.lat, pin.lng) : null;
  // A far-away postcode would fall off the drawing; clamp it to the edge and
  // say so in its label rather than pretending it's nearby.
  const pinOffMap =
    pinPoint && (pinPoint.x < 12 || pinPoint.x > W - 12 || pinPoint.y < 12 || pinPoint.y > H - 12);
  const pinDraw = pinPoint
    ? { x: Math.min(W - 12, Math.max(12, pinPoint.x)), y: Math.min(H - 12, Math.max(12, pinPoint.y)) }
    : null;
  const circles = hubs.map((t) => ({ name: t.name, ...project(t.lat, t.lng) }));

  const summary = pin
    ? `Map of our delivery rounds around Omagh. ${pin.label} is ${pin.days.length ? 'inside them' : 'outside them'}.`
    : `Map of our delivery rounds: ${roundRadiusMiles} miles around the towns on each weekday's round.`;

  return (
    <figure className={className}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={summary} className="h-auto w-full">
        {/* Delivery area: every circle stroked, then filled over, so only the outer edge shows. */}
        <g fill="none" stroke="var(--color-accent)" strokeWidth={4} strokeDasharray="6 6">
          {circles.map((c) => (
            <circle key={c.name} cx={c.x} cy={c.y} r={R} />
          ))}
        </g>
        <g fill="var(--color-teal-soft)">
          {circles.map((c) => (
            <circle key={c.name} cx={c.x} cy={c.y} r={R} />
          ))}
        </g>
        {/* The chosen day's round */}
        {round && (
          // Opacity on the group, not each circle, so overlaps don't darken.
          <g fill="var(--color-accent)" opacity={0.22}>
            {round.towns.map((t) => {
              const p = project(t.lat, t.lng);
              return <circle key={t.name} cx={p.x} cy={p.y} r={R} />;
            })}
          </g>
        )}

        {/* Towns */}
        {shown.map((d) => {
          const p = project(d.lat, d.lng);
          const inside = round ? deliveryDaysFor(d).includes(round.weekday) : deliveryDaysFor(d).length > 0;
          const side = LABEL[d.outcode];
          const t =
            side === 'left'
              ? { x: p.x - 8, y: p.y + 4, anchor: 'end' as const }
              : side === 'right'
                ? { x: p.x + 8, y: p.y + 4, anchor: 'start' as const }
                : side === 'above'
                  ? { x: p.x, y: p.y - 9, anchor: 'middle' as const }
                  : { x: p.x, y: p.y + 16, anchor: 'middle' as const };
          return (
            <g key={d.outcode} className={MINOR.has(d.outcode) ? 'map-minor' : undefined}>
              <circle
                cx={p.x}
                cy={p.y}
                r={4}
                fill={inside ? 'var(--color-brand)' : 'var(--color-ground)'}
                stroke={inside ? 'var(--color-brand)' : 'var(--color-line-strong)'}
                strokeWidth={1.5}
              />
              <text
                x={t.x}
                y={t.y}
                textAnchor={t.anchor}
                className="map-label"
                fontWeight={inside ? 600 : 400}
                fill={inside ? 'var(--color-ink)' : 'var(--color-ink-muted)'}
              >
                {d.town}
              </text>
            </g>
          );
        })}

        {/* The store */}
        {(() => {
          const s = project(store.lat, store.lng);
          return (
            <>
              <circle cx={s.x} cy={s.y} r={9} fill="var(--color-brand)" stroke="var(--color-ground)" strokeWidth={3} />
              <text x={s.x} y={s.y + 28} textAnchor="middle" className="map-label-lg" fontWeight={700} fill="var(--color-brand)">
                Omagh · our store
              </text>
            </>
          );
        })()}

        {/* The customer's postcode */}
        {pinDraw && pin && (
          <g>
            <path
              d={`M${pinDraw.x} ${pinDraw.y} l-9 -16 a10 10 0 1 1 18 0 z`}
              fill={pin.days.length ? 'var(--color-accent)' : 'var(--color-ink)'}
              stroke="var(--color-ground)"
              strokeWidth={2}
            />
            <circle cx={pinDraw.x} cy={pinDraw.y - 19} r={3.5} fill="var(--color-ground)" />
            <text
              x={pinDraw.x}
              y={pinDraw.y - 34}
              // Near an edge the label grows inwards so it is never clipped.
              textAnchor={pinDraw.x > W - 70 ? 'end' : pinDraw.x < 70 ? 'start' : 'middle'}
              className="map-label-lg"
              fontWeight={700}
              fill="var(--color-ink)"
              stroke="var(--color-ground)"
              strokeWidth={4}
              paintOrder="stroke"
            >
              {pin.label}
              {pinOffMap ? ' (off map)' : ''}
            </text>
          </g>
        )}
      </svg>
      <figcaption className="mt-2 text-xs text-ink-muted">
        Each round covers {roundRadiusMiles} miles in a straight line around its towns, measured to the centre of each postcode district.
      </figcaption>
    </figure>
  );
}
