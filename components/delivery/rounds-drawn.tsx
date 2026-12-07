import { cn } from '@/lib/cn';
import { dayColour, dayPie, labelLeft, referenceTowns, roundShapes as s, townDays } from './rounds-style';

/**
 * The rounds drawn over a plain outline of Northern Ireland, the loughs and
 * the border (Natural Earth): shows while the live map loads and stays if it
 * can't (no WebGL, tiles blocked). Same marks as the live map: the delivery
 * area hatched inside a dashed edge, the chosen day's area in its colour, and
 * the round towns as stops in their days' colours.
 */
export function RoundsDrawn({
  day,
  town,
  onTown,
  pin,
}: {
  day: number;
  town: string | null;
  onTown: (name: string | null) => void;
  pin?: { x: number; y: number } | null;
}) {
  const dayPath = day ? (s.days as Record<string, string>)[String(day)] : '';
  const pos = (name: string) => s.towns.find((t) => t.name === name);
  return (
    <div className="relative aspect-[720/560] w-full" style={{ background: 'var(--color-map-water)' }}>
      <svg viewBox={`0 0 ${s.width} ${s.height}`} preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <pattern id="rounds-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="7" stroke="var(--color-ink)" strokeWidth="1.1" strokeOpacity="0.09" />
          </pattern>
        </defs>
        <path d={s.roi} fill="var(--color-map-outside)" stroke="var(--color-map-coast)" strokeWidth={0.8} />
        <path d={s.ni} fill="var(--color-map-land)" stroke="var(--color-map-coast)" strokeWidth={0.8} />
        <path d={s.outline} fill="url(#rounds-hatch)" />
        {dayPath && <path d={dayPath} fill={dayColour(day)} fillOpacity={0.13} stroke={dayColour(day)} strokeWidth={2.5} strokeLinejoin="round" />}
        <path d={s.lakes} fill="var(--color-map-water)" stroke="var(--color-map-coast)" strokeWidth={0.8} />
        <path d={s.border} fill="none" stroke="var(--color-map-border)" strokeWidth={1} strokeDasharray="5 4" />
        <path d={s.outline} fill="none" stroke="var(--color-ink)" strokeWidth={1.4} strokeDasharray="5 4" strokeOpacity={day ? 0.35 : 0.8} />
      </svg>
      <span className="pointer-events-none absolute bottom-[3%] left-[3%] text-xs italic text-ink-muted">Republic of Ireland · no delivery</span>

      {townDays
        .filter((t) => referenceTowns.has(t.name))
        .map((t) => {
          const p = pos(t.name);
          return p ? (
            <span key={t.name} className="pointer-events-none absolute -translate-y-1/2 whitespace-nowrap text-xs font-medium text-ink-muted [text-shadow:0_0_2px_#fff,0_0_3px_#fff,0_0_5px_#fff]" style={{ left: `${p.x}%`, top: `${p.y}%`, ...(labelLeft.has(t.name) ? { transform: 'translate(calc(-100% + 3px), -50%)' } : { marginLeft: -3 }) }}>
              {!labelLeft.has(t.name) && <i aria-hidden="true" className="mr-1.5 inline-block size-[7px] rounded-full bg-ink-muted align-[1px]" />}
              {t.label}
              {labelLeft.has(t.name) && <i aria-hidden="true" className="ml-1.5 inline-block size-[7px] rounded-full bg-ink-muted align-[1px]" />}
            </span>
          ) : null;
        })}

      {townDays
        .filter((t) => t.hub)
        .map((t) => {
          const p = pos(t.name);
          if (!p) return null;
          const on = !day || t.days.includes(day);
          return (
            <span key={t.name}>
              <span
                aria-hidden="true"
                onMouseEnter={() => onTown(t.name)}
                onMouseLeave={() => onTown(null)}
                className={cn(
                  'absolute size-[18px] -translate-x-1/2 -translate-y-1/2 cursor-pointer rounded-full border-[3px] border-white shadow-[0_1px_3px_rgb(0_0_0/0.35)] transition-[opacity,scale] duration-300',
                  !on && 'opacity-25',
                  ((day && on) || town === t.name) && 'scale-125',
                )}
                style={{ left: `${p.x}%`, top: `${p.y}%`, background: dayPie(t.days) }}
              />
              <span
                className={cn('pointer-events-none absolute -translate-y-1/2 whitespace-nowrap text-[0.84rem] font-semibold text-ink transition-opacity duration-300 [text-shadow:0_0_2px_#fff,0_0_3px_#fff,0_0_5px_#fff]', !on && 'opacity-30')}
                style={{ left: `${p.x}%`, top: `${p.y}%`, ...(labelLeft.has(t.name) ? { transform: 'translate(calc(-100% - 14px), -50%)' } : { marginLeft: 14 }) }}
              >
                {t.label}
              </span>
            </span>
          );
        })}

      <StorePin x={s.store[0] ?? 0} y={s.store[1] ?? 0} />
      {pin && <span aria-hidden="true" className="absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-ink shadow" style={{ left: `${pin.x}%`, top: `${pin.y}%` }} />}
    </div>
  );
}

function StorePin({ x, y }: { x: number; y: number }) {
  return (
    <>
      <svg viewBox="0 0 26 34" aria-hidden="true" className="pointer-events-none absolute h-[34px] w-[26px] -translate-x-1/2 -translate-y-full" style={{ left: `${x}%`, top: `${y}%` }}>
        <path d="M13 33s11-11.5 11-20A11 11 0 0 0 2 13c0 8.5 11 20 11 20z" fill="var(--color-ink)" stroke="var(--color-ground)" strokeWidth="2" />
        <circle cx="13" cy="13" r="4" fill="var(--color-ground)" />
      </svg>
      <span className="pointer-events-none absolute whitespace-nowrap text-sm font-bold text-brand [text-shadow:0_0_2px_#fff,0_0_3px_#fff,0_0_5px_#fff]" style={{ left: `${x}%`, top: `${y}%`, transform: 'translate(14px, -170%)' }}>
        Our store
      </span>
    </>
  );
}
