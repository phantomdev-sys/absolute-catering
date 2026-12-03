'use client';

import { Children, useRef, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

/**
 * A sideways shelf of product tiles: a native scroller with snap points
 * (swipe on a phone, trackpad or the arrow buttons on a desktop, arrow keys
 * once it has focus). Pattern from 21st.dev's snap carousels, built on plain
 * CSS scroll snapping so it works before JavaScript loads.
 */
export function ProductCarousel({ label, children }: { label: string; children: ReactNode }) {
  const track = useRef<HTMLUListElement>(null);
  const step = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const tile = el.querySelector('li');
    const by = tile ? (tile.getBoundingClientRect().width + 16) * Math.max(1, Math.floor(el.clientWidth / (tile.getBoundingClientRect().width + 16))) : el.clientWidth;
    el.scrollBy({ left: dir * by, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  };

  return (
    <div className="relative">
      <div className="mb-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => step(-1)}
          aria-label="Scroll back"
          className="grid size-11 place-items-center rounded-full border border-line-strong bg-ground hover:border-ink hover:bg-ground-subtle"
        >
          <ChevronLeft aria-hidden="true" className="size-5" />
        </button>
        <button
          type="button"
          onClick={() => step(1)}
          aria-label="Scroll on"
          className="grid size-11 place-items-center rounded-full border border-line-strong bg-ground hover:border-ink hover:bg-ground-subtle"
        >
          <ChevronRight aria-hidden="true" className="size-5" />
        </button>
      </div>
      <ul
        ref={track}
        aria-label={label}
        tabIndex={0}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') step(1);
          if (e.key === 'ArrowLeft') step(-1);
        }}
        className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-1 px-1 pb-4 [scrollbar-width:thin] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        {Children.map(children, (child) => (
          <li className="w-[68%] shrink-0 snap-start rounded-md shadow-[0_0_0_1px_var(--color-line)] transition-shadow hover:shadow-[0_0_0_1px_var(--color-line-strong),0_10px_24px_-14px_rgb(30_22_34/0.35)] sm:w-[40%] md:w-[30%] lg:w-[23%] xl:w-[18.5%]">
            {child}
          </li>
        ))}
      </ul>
    </div>
  );
}
