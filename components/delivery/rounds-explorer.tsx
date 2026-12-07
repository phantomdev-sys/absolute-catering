'use client';

import { useState } from 'react';
import { deliveryRounds, mapTowns } from '@/content/delivery';
import { deliveryDaysFor } from '@/lib/delivery';
import { cn } from '@/lib/cn';
import { PostcodeForm } from './postcode-form';
import { RoundsMap, WeekGlance, type RoundsFocus } from './rounds-map';
import { dayName, dayShort } from './rounds-style';

/**
 * Homepage "where we deliver": pick a town or point at the map, and the week
 * strip lights up the days the van comes. The exact answer is still the
 * postcode check, which this links to.
 */
const QUICK = ['Omagh', 'Enniskillen', 'Cookstown', 'Magherafelt', 'Strabane', 'Dungannon', 'Castlederg', 'Fintona', 'Irvinestown', 'Fivemiletown'];

export function RoundsExplorer({ eyebrow, heading, body }: { eyebrow: string; heading: string; body: string }) {
  const [day, setDay] = useState(0);
  const [town, setTown] = useState<string | null>(null);
  const [hover, setHover] = useState<RoundsFocus>(null);

  const picked = town ? mapTowns.find((t) => t.name === town) : undefined;
  const focus: RoundsFocus = hover ?? (picked ? { label: picked.name.replace('~', '/'), days: deliveryDaysFor(picked) } : null);
  const days = focus?.days ?? [];
  const names = days.map(dayShort);
  const listed = names.length <= 1 ? (names[0] ?? '') : `${names.slice(0, -1).join(', ')} & ${names.at(-1)}`;

  return (
    <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-6">
        <div>
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-brand">{eyebrow}</p>
          <h2 id="area-heading" className="mt-2 font-display text-4xl md:text-5xl">
            {heading}
          </h2>
          <p className="mt-3 text-lg text-ink-muted">{body}</p>
        </div>

        <div>
          <h3 className="text-sm font-semibold">Pick your town</h3>
          <ul className="mt-2 flex flex-wrap gap-2">
            {QUICK.map((n) => {
              const on = town === n && !hover;
              return (
                <li key={n}>
                  <button
                    type="button"
                    aria-pressed={on}
                    onClick={() => setTown(town === n ? null : n)}
                    className={cn(
                      'min-h-10 rounded-full border px-3.5 text-[0.9375rem] font-medium transition-colors',
                      on ? 'border-ink bg-ink text-ink-inverse' : 'border-line-strong bg-ground hover:border-ink',
                    )}
                  >
                    {n}
                  </button>
                </li>
              );
            })}
          </ul>
        </div>

        <div className="rounded-md border border-line bg-ground p-5" aria-live="polite">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-ink-muted">Your delivery days</p>
          <p className="mt-1 text-xl font-bold">{focus ? focus.label : 'Pick a town or point at the map'}</p>
          <ol className="mt-4 grid grid-cols-5 gap-2">
            {deliveryRounds.map((r) => {
              const on = days.includes(r.weekday);
              return (
                <li
                  key={r.weekday}
                  className={cn(
                    'rounded-sm border px-1 py-2.5 text-center transition-[background-color,color,transform] duration-300',
                    on ? '-translate-y-0.5 border-accent bg-accent text-accent-ink' : 'border-dashed border-line-strong text-ink-muted',
                    day === r.weekday && 'shadow-[0_0_0_3px_var(--color-brand)]',
                  )}
                >
                  <span className="block font-display text-2xl leading-none" aria-hidden="true">
                    {dayShort(r.weekday)}
                  </span>
                  <span className="sr-only">{dayName(r.weekday)}</span>
                  <span className="mt-1 block text-xs">{on ? 'Van comes' : focus ? 'No' : ''}</span>
                </li>
              );
            })}
          </ol>
          <p className="mt-4 text-ink-muted">
            {!focus
              ? 'Your delivery days light up here.'
              : days.length
                ? `We deliver on ${listed}, 10am to 4pm. Order by 10pm the night before.`
                : 'Outside our van rounds. Order online and collect from the store at Gortrush.'}
          </p>
        </div>

        <div className="rounded-md border border-line bg-ground-subtle p-5">
          <PostcodeForm id="area-postcode" label="Check your exact postcode" />
        </div>
      </div>

      <RoundsMap day={day} onDay={setDay} onFocus={setHover} mine={days} glance={false} />
      <WeekGlance day={day} onDay={setDay} mine={days} className="lg:col-span-2" />
    </div>
  );
}
