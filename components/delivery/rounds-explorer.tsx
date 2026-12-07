'use client';

import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { DayList } from './day-list';
import { PostcodeForm } from './postcode-form';
import { RoundsMap } from './rounds-map';
import { TownTable } from './town-table';
import { townDays } from './rounds-style';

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

      <TownsDisclosure note="Not listed? Check your postcode.">
        <TownTable day={day} onTown={setTown} />
      </TownsDisclosure>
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
      <TownsDisclosure note={pin?.days.length ? 'Your days are ringed.' : 'Not listed? Check your postcode.'}>
        <TownTable day={day} onTown={setTown} mine={pin?.days} />
      </TownsDisclosure>
    </>
  );
}

/**
 * "Find your town", folded away under the map until someone opens it
 * (7 Dec 2026, Alex). A native <details>, so it works without JavaScript and
 * the browser's find-in-page opens it.
 */
function TownsDisclosure({ note, children }: { note: string; children: ReactNode }) {
  const count = townDays.filter((t) => t.days.length).length;
  return (
    <details className="group mt-12 rounded-lg border border-line bg-ground">
      <summary className="flex min-h-16 cursor-pointer list-none items-center gap-4 px-5 py-4 hover:bg-ground-subtle [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1">
          <span className="block text-xl font-bold">Find your town</span>
          <span className="block text-sm text-ink-muted">
            All {count} towns and villages on our rounds, with the days the van comes. {note}
          </span>
        </span>
        <span className="shrink-0 text-sm font-semibold text-accent group-open:hidden">Show all towns</span>
        <span className="hidden shrink-0 text-sm font-semibold text-accent group-open:inline">Hide</span>
        <ChevronDown aria-hidden="true" className="size-5 shrink-0 text-accent transition-transform group-open:rotate-180 motion-reduce:transition-none" />
      </summary>
      <div className="border-t border-line px-5 pt-2 pb-5">{children}</div>
    </details>
  );
}
