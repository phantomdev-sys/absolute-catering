'use client';

import { useState, type ReactNode } from 'react';
import { DayList } from './day-list';
import { PostcodeForm } from './postcode-form';
import { RoundsMap } from './rounds-map';
import { TownTable } from './town-table';

/**
 * Homepage "where we deliver" (7 Dec 2026 design): the five rounds listed
 * beside the map, and every town's days in a table underneath. The exact
 * answer is still the postcode check.
 */
export function RoundsExplorer({ eyebrow, heading, body }: { eyebrow: string; heading: string; body: string }) {
  const [day, setDay] = useState(0);
  const [town, setTown] = useState<string | null>(null);

  return (
    <>
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,21rem)_minmax(0,1fr)] lg:gap-12">
        <div className="flex min-w-0 flex-col gap-6">
          <div>
            <p className="text-sm font-bold uppercase tracking-[0.14em] text-brand">{eyebrow}</p>
            <h2 id="area-heading" className="mt-2 font-display text-4xl md:text-5xl">
              {heading}
            </h2>
            <p className="mt-3 text-lg text-ink-muted">{body}</p>
          </div>
          <DayList day={day} onDay={setDay} />
          <div className="rounded-md border border-line bg-ground-subtle p-5">
            <PostcodeForm id="area-postcode" label="Check your exact postcode" />
          </div>
        </div>
        <RoundsMap day={day} onDay={setDay} town={town} onTown={setTown} />
      </div>

      <section aria-labelledby="towns-heading" className="mt-14">
        <h3 id="towns-heading" className="text-2xl font-bold">Find your town</h3>
        <p className="mt-1 text-ink-muted">Every town and village on our rounds, and the days the van comes. Not listed? Check your postcode.</p>
        <div className="mt-5">
          <TownTable day={day} onTown={setTown} />
        </div>
      </section>
    </>
  );
}

/**
 * The delivery page: its own copy and postcode result on the left (children),
 * the map with day buttons on the right, every town's days underneath.
 */
export function RoundsPage({
  pin,
  children,
}: {
  pin?: { lat: number; lng: number; label: string; days: number[] };
  children: ReactNode;
}) {
  const [day, setDay] = useState(0);
  const [town, setTown] = useState<string | null>(null);
  return (
    <>
      <div className="mt-6 grid items-start gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] [&>*]:min-w-0">
        <div>{children}</div>
        <div className="lg:sticky lg:top-6">
          <RoundsMap day={day} onDay={setDay} town={town} onTown={setTown} pin={pin} chips />
        </div>
      </div>
      <section aria-labelledby="towns-heading" className="mt-14">
        <h2 id="towns-heading" className="text-2xl font-bold">Find your town</h2>
        <p className="mt-1 text-ink-muted">Every town and village on our rounds, and the days the van comes.{pin?.days.length ? ' Your days are ringed.' : ''}</p>
        <div className="mt-5">
          <TownTable day={day} onTown={setTown} mine={pin?.days} />
        </div>
      </section>
    </>
  );
}
