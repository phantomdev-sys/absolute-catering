import { borderColour, coastColour, edgeColour, landColour, patchFill, roundShapes as s, waterColour } from './rounds-style';

/**
 * The rounds drawn as a plain SVG over an outline of the land, loughs and
 * border (Natural Earth). Shows while the live map loads and stays if it
 * can't (no WebGL, tiles blocked). Hovering or tapping an area reports its
 * days, the same as on the live map.
 */
const LABELS = new Set(['Strabane', 'Dungannon', 'Derry~Londonderry', 'Armagh', 'Irvinestown', 'Lisnaskea']);

export function RoundsOutline({
  day,
  active,
  onArea,
  pin,
}: {
  day: number;
  active: number | null;
  onArea?: (index: number | null) => void;
  pin?: { x: number; y: number; label: string } | null;
}) {
  const towns = s.towns.filter((t) => t.hub || LABELS.has(t.name));
  return (
    <div className="relative aspect-[720/560] w-full overflow-hidden rounded-md" style={{ background: waterColour }} onMouseLeave={() => onArea?.(null)}>
      <svg viewBox={`0 0 ${s.width} ${s.height}`} className="absolute inset-0 size-full" aria-hidden="true">
        <path d={s.land} fill={landColour} stroke={coastColour} strokeWidth={1} />
        {s.patches.map((p, i) => (
          <path
            key={p.days.join('')}
            d={p.d}
            fill={patchFill(p.days, day)}
            stroke={active === i ? 'var(--color-ink)' : 'var(--color-ground)'}
            strokeWidth={active === i ? 2.5 : 1}
            className="cursor-pointer transition-[fill] duration-300"
            onMouseEnter={() => onArea?.(i)}
            onClick={() => onArea?.(i)}
          />
        ))}
        <path d={s.outline} fill="none" stroke={edgeColour} strokeWidth={2} pointerEvents="none" />
        <path d={s.lakes} fill={waterColour} stroke={coastColour} strokeWidth={0.8} pointerEvents="none" />
        <path d={s.border} fill="none" stroke={borderColour} strokeWidth={1} strokeDasharray="4 3" pointerEvents="none" />
      </svg>
      {towns.map((t) => (
        <span
          key={t.name}
          className="pointer-events-none absolute -translate-y-1/2 whitespace-nowrap text-xs font-semibold text-ink [text-shadow:0_0_3px_#fff,0_0_3px_#fff,0_0_6px_#fff]"
          style={{ left: `${t.x}%`, top: `${t.y}%`, marginLeft: -3 }}
        >
          <i aria-hidden="true" className="mr-1 inline-block size-1.5 rounded-full bg-ink align-[1px] shadow-[0_0_0_2px_#fff]" />
          {t.name.replace('~', '/')}
        </span>
      ))}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-white bg-brand shadow"
        style={{ left: `${s.store[0]}%`, top: `${s.store[1]}%` }}
      />
      {pin && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 rotate-45 rounded-t-full rounded-bl-full border-2 border-white bg-ink shadow"
          style={{ left: `${pin.x}%`, top: `${pin.y}%` }}
        />
      )}
    </div>
  );
}

/** A small map of one day's round, for "the week at a glance". */
export function DayMini({ day }: { day: number }) {
  const [sx = 0, sy = 0] = s.store;
  const cx = (sx / 100) * s.width;
  const cy = (sy / 100) * s.height;
  return (
    <svg viewBox="100 55 590 480" className="block h-auto w-full rounded-sm" style={{ background: waterColour }} aria-hidden="true">
      <path d={s.land} fill={landColour} stroke={coastColour} strokeWidth={2} />
      <path d={s.outline} fill="none" stroke="var(--color-round-2)" strokeWidth={3} strokeDasharray="6 5" />
      <path d={(s.days as Record<string, string>)[String(day)]} fill="var(--color-brand)" fillOpacity={0.85} />
      <circle cx={cx} cy={cy} r={9} fill="var(--color-ground)" />
      <circle cx={cx} cy={cy} r={5.5} fill="var(--color-ink)" />
    </svg>
  );
}
