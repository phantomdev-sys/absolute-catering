import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { aisleTiles } from '@/content/images';
import { cn } from '@/lib/cn';

type Aisle = { slug: string; name: string; blurb: string };

/** Where each aisle sits in the four-column grid on large screens. */
const SPAN: Record<string, string> = {
  fresh: 'lg:col-span-2 lg:row-span-2',
  household: 'lg:col-span-2',
  seasonal: 'lg:col-span-2',
};

/**
 * "Shop by aisle" as photo tiles (7 Dec 2026, Alex): each aisle's name on a
 * photo of it, the whole tile a link. Photos from content/images.ts.
 */
export function AisleTiles({ aisles, counts }: { aisles: Aisle[]; counts: Record<string, number> }) {
  return (
    <ul className="grid auto-rows-[13rem] grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:auto-rows-[15rem] lg:grid-cols-4">
      {aisles.map((a, i) => {
        const tile = aisleTiles[a.slug];
        const count = counts[a.slug] ?? 0;
        return (
          <li key={a.slug} className={cn('min-w-0', SPAN[a.slug], a.slug === 'fresh' && 'sm:col-span-2 sm:row-span-2')}>
            <Link
              href={`/shop/${a.slug}`}
              className="group relative flex size-full flex-col justify-end overflow-hidden rounded-lg bg-ink text-ink-inverse focus-visible:outline-offset-4"
            >
              {tile && 'photo' in tile ? (
                <Image
                  src={tile.photo.src}
                  alt=""
                  fill
                  sizes={a.slug === 'fresh' ? '(min-width: 1024px) 50vw, 100vw' : '(min-width: 1024px) 25vw, (min-width: 640px) 50vw, 100vw'}
                  priority={i === 0}
                  className={cn(
                    'object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none',
                    'className' in tile && tile.className,
                  )}
                />
              ) : tile ? (
                <span aria-hidden="true" className="absolute inset-0 grid grid-cols-3 gap-px bg-ink">
                  {tile.packs.map((slug) => (
                    <span key={slug} className="relative overflow-hidden bg-ground">
                      <Image
                        src={`/images/packshots/${slug}-front.webp`}
                        alt=""
                        fill
                        sizes="(min-width: 1024px) 9vw, 33vw"
                        className="object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none"
                      />
                    </span>
                  ))}
                </span>
              ) : null}
              {/* Shade only the bottom, behind the name, so the photo stays bright (7 Dec 2026, Alex). */}
              <span aria-hidden="true" className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-ink/85 via-ink/30 to-transparent" />
              <span className="relative flex items-end justify-between gap-3 p-5">
                <span className="min-w-0">
                  <span className={cn('block font-display leading-none', a.slug === 'fresh' ? 'text-4xl lg:text-5xl' : 'text-3xl')}>{a.name}</span>
                  <span className="mt-2 block text-sm text-ink-inverse/85">
                    {count > 0 ? `${count} ${count === 1 ? 'product' : 'products'}` : a.blurb}
                    {a.slug === 'fresh' && <span className="hidden sm:inline"> · {a.blurb}</span>}
                  </span>
                </span>
                <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent text-accent-ink transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none" aria-hidden="true">
                  <ArrowRight className="size-5" />
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
