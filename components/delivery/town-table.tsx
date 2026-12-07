'use client';

import { cn } from '@/lib/cn';
import { dayColour, dayInk, dayName, dayShort, townDays, weekdays } from './rounds-style';

/**
 * "Find your town": every town and village on the rounds, A–Z, with a dot in
 * the day's colour for each day the van comes. The quickest answer to "when
 * do you come to me?". Hovering a row points the map at that town.
 */
export function TownTable({ day, onTown, mine = [] }: { day: number; onTown: (name: string | null) => void; mine?: number[] }) {
  const towns = townDays.filter((t) => t.days.length).sort((a, b) => a.label.localeCompare(b.label));
  const per = Math.ceil(towns.length / 3);
  const cols = [0, 1, 2].map((c) => towns.slice(c * per, (c + 1) * per));

  return (
    <div className="grid gap-x-10 md:grid-cols-2 lg:grid-cols-3">
      {cols.map((col, ci) => (
        <table key={ci} className={cn('w-full table-fixed border-collapse text-[0.9375rem]', ci > 0 && 'max-md:mt-6')}>
          <caption className="sr-only">Delivery days by town{cols.length > 1 ? `, part ${ci + 1} of ${cols.length}` : ''}</caption>
          <thead>
            <tr className="border-b border-ink text-xs font-bold tracking-[0.06em] text-ink-muted">
              <th scope="col" className="py-1.5 text-left">TOWN</th>
              {weekdays.map((d) => (
                <th key={d} scope="col" className="w-9 py-1.5">
                  <abbr
                    title={dayName(d)}
                    className="block rounded-xs py-0.5 no-underline transition-colors"
                    style={day === d ? { background: dayColour(d), color: dayInk(d) } : undefined}
                  >
                    {dayShort(d).toUpperCase()}
                  </abbr>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {col.map((t) => (
              <tr key={t.name} className="border-b border-line transition-colors hover:bg-ground-subtle" onMouseEnter={() => onTown(t.hub ? t.name : null)} onMouseLeave={() => onTown(null)}>
                <th scope="row" className="truncate py-[7px] pl-1 text-left font-normal">
                  {t.label}
                </th>
                {weekdays.map((d) => {
                  const on = t.days.includes(d);
                  return (
                    <td key={d} className="text-center">
                      {on ? (
                        <span
                          className="inline-block size-3.5 rounded-full align-middle transition-opacity"
                          style={{ background: dayColour(d), opacity: day && day !== d ? 0.25 : 1, boxShadow: mine.includes(d) ? '0 0 0 2px var(--color-ground), 0 0 0 3.5px currentColor' : undefined }}
                        >
                          <span className="sr-only">{dayName(d)}</span>
                        </span>
                      ) : (
                        <span aria-hidden="true" className="inline-block h-0.5 w-2 rounded-full bg-line-strong/40 align-middle" />
                      )}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      ))}
    </div>
  );
}
