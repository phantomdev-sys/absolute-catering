'use client';

import { deliveryRounds } from '@/content/delivery';
import { cn } from '@/lib/cn';
import { dayColour, dayInk } from './rounds-style';

/** The five rounds as a list beside the map: pick one to show it. */
export function DayList({ day, onDay, mine = [] }: { day: number; onDay: (d: number) => void; mine?: number[] }) {
  return (
    <div>
      <button
        type="button"
        aria-pressed={day === 0}
        onClick={() => onDay(0)}
        className={cn('inline-flex min-h-11 items-center gap-2 text-[0.9375rem] font-semibold', day === 0 ? 'text-ink' : 'text-ink-muted hover:text-ink')}
      >
        <span aria-hidden="true" className={cn('size-2 rounded-full', day === 0 ? 'bg-ink' : 'bg-line-strong')} />
        Show every round
      </button>
      <ul className="border-t border-line">
        {deliveryRounds.map((r) => {
          const on = day === r.weekday;
          return (
            <li key={r.weekday} className="border-b border-line">
              <button
                type="button"
                aria-pressed={on}
                onClick={() => onDay(on ? 0 : r.weekday)}
                className={cn(
                  'grid w-full grid-cols-[3.25rem_minmax(0,1fr)] gap-x-3.5 py-3 pr-2 text-left transition-[opacity,background-color] duration-300 hover:bg-ground-subtle',
                  on && 'bg-ground-subtle',
                  day !== 0 && !on && 'opacity-45',
                )}
              >
                <span
                  className="row-span-2 grid h-9 place-items-center self-center rounded-sm text-sm font-bold tracking-[0.04em]"
                  style={{ background: dayColour(r.weekday), color: dayInk(r.weekday) }}
                  aria-hidden="true"
                >
                  {r.day.slice(0, 3).toUpperCase()}
                </span>
                <span className="text-[1.0625rem] font-bold">
                  {r.day}
                  {mine.includes(r.weekday) && <span className="ml-2 text-xs font-semibold text-brand">Your day</span>}
                </span>
                <span className="text-sm text-ink-muted">{r.towns.map((t) => t.name).join(', ')}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
