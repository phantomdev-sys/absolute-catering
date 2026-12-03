'use client';

import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import { deliveryRounds } from '@/content/delivery';
import { cn } from '@/lib/cn';

/**
 * "All days / Mon … Fri": a segmented control whose white pill glides to the
 * chosen day. After affectUI's Segmented Control on 21st.dev, cut down to what
 * this needs: a radiogroup with arrow-key, Home and End support, and a pill
 * measured from the chosen button so it fits any label width.
 */
export function DaySwitch({ value, onChange, mine = [] }: { value: number; onChange: (day: number) => void; mine?: number[] }) {
  const options = [{ v: 0, label: 'All days' }, ...deliveryRounds.map((r) => ({ v: r.weekday as number, label: r.day.slice(0, 3) }))];
  const track = useRef<HTMLDivElement>(null);
  const [pill, setPill] = useState<{ x: number; w: number } | null>(null);

  useLayoutEffect(() => {
    const place = () => {
      const btn = track.current?.querySelector<HTMLElement>('[aria-checked="true"]');
      if (btn) setPill({ x: btn.offsetLeft, w: btn.offsetWidth });
    };
    place();
    const ro = new ResizeObserver(place);
    if (track.current) ro.observe(track.current);
    return () => ro.disconnect();
  }, [value]);

  const onKey = (e: KeyboardEvent) => {
    const i = options.findIndex((o) => o.v === value);
    const to =
      e.key === 'ArrowRight' || e.key === 'ArrowDown' ? (i + 1) % options.length
      : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? (i - 1 + options.length) % options.length
      : e.key === 'Home' ? 0
      : e.key === 'End' ? options.length - 1
      : -1;
    if (to < 0) return;
    e.preventDefault();
    onChange(options[to]!.v);
    requestAnimationFrame(() => track.current?.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
  };

  return (
    <div className="max-w-full overflow-x-auto rounded-xl border border-line bg-ground-subtle p-1 [scrollbar-width:none]">
      <div ref={track} role="radiogroup" aria-label="Show one day's delivery round" onKeyDown={onKey} className="relative flex w-max">
        {pill && (
          <span
            aria-hidden="true"
            className="absolute inset-y-0 rounded-lg bg-ground shadow-[0_0_0_0.5px_rgb(0_0_0/0.08),0_1px_2px_rgb(0_0_0/0.1),0_2px_8px_-2px_rgb(0_0_0/0.08)] transition-[transform,width] duration-[380ms] ease-[cubic-bezier(.22,1,.36,1)] motion-reduce:transition-none"
            style={{ width: pill.w, transform: `translateX(${pill.x}px)` }}
          />
        )}
        {options.map((o) => {
          const on = o.v === value;
          return (
            <button
              key={o.v}
              type="button"
              role="radio"
              aria-checked={on}
              tabIndex={on ? 0 : -1}
              onClick={() => onChange(o.v)}
              className={cn(
                'relative z-10 min-h-10 rounded-lg px-3.5 text-[0.9375rem] transition-colors focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-focus',
                on ? 'font-bold text-ink' : 'font-medium text-ink-muted hover:text-ink',
              )}
            >
              {o.label}
              {o.v !== 0 && mine.includes(o.v) && (
                <>
                  <span aria-hidden="true" className="ml-1 inline-block size-1.5 -translate-y-0.5 rounded-full bg-brand" />
                  <span className="sr-only"> (your delivery day)</span>
                </>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
