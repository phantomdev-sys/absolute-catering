import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Gift, MapPin, Phone } from 'lucide-react';
import { site } from '@/content/site';
import { home } from '@/content/home';
import { heroImage } from '@/content/images';
import { currentSeason } from '@/content/seasonal-heroes';
import { aisles } from '@/content/taxonomy';
import { aisleCounts, getOwnBrand, getProducts, primaryPlacement } from '@/lib/catalogue';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { RoundsExplorer } from '@/components/delivery/rounds-explorer';
import { PostcodeForm } from '@/components/delivery/postcode-form';
import { ProductGrid } from '@/components/shop/product-grid';
import { ProductCard } from '@/components/shop/product-card';
import { ProductCarousel } from '@/components/shop/product-carousel';

// The hero changes by season (content/seasonal-heroes.ts), so re-render hourly.
export const revalidate = 3600;

export default async function HomePage() {
  const [counts, ownBrand, products] = await Promise.all([aisleCounts(), getOwnBrand(), getProducts()]);
  const season = currentSeason();
  const hero = { ...home.hero, ...season };
  const image = season?.image ?? heroImage;
  // Only products that are actually listed, so a hidden or renamed line never leaves a dead chip.
  const listed = new Set(products.map((p) => p.slug));
  const favourites = (season?.favourites?.items ?? []).filter((f) => listed.has(f.slug));
  // The carousel: the season's own list in its order, else the Fresh aisle.
  const bySlug = new Map(products.map((p) => [p.slug, p]));
  const shelf = season?.carousel
    ? {
        ...season.carousel,
        products: season.carousel.slugs.flatMap((s) => bySlug.get(s) ?? []),
      }
    : {
        ...home.shelf,
        products: products.filter((p) => primaryPlacement(p)?.aisle.slug === 'fresh').slice(0, 12),
      };

  return (
    <>
      {/* Hero: appetite first, the delivery promise straight after. */}
      <section aria-labelledby="hero-heading" data-season={season?.key} className="hero relative border-b border-line bg-ground">
        <div className="relative aspect-[16/9] w-full lg:absolute lg:inset-y-0 lg:right-0 lg:aspect-auto lg:w-1/2">
          {season?.sticker && (
            // The shop's own price-sticker starburst (red edge, yellow face), not a stock graphic.
            <svg viewBox="0 0 100 100" className="hero-sticker absolute left-4 top-4 z-10 size-32 -rotate-6 lg:-left-16 lg:top-10 lg:size-36" role="img" aria-label={season.sticker}>
              <polygon points="50.0,0.0 56.1,7.4 64.1,2.0 67.9,10.9 77.0,7.9 78.2,17.5 87.8,17.3 86.2,26.8 95.5,29.2 91.3,37.9 99.5,42.9 93.0,50.0 99.5,57.1 91.3,62.1 95.5,70.8 86.2,73.2 87.8,82.7 78.2,82.5 77.0,92.1 67.9,89.1 64.1,98.0 56.1,92.6 50.0,100.0 43.9,92.6 35.9,98.0 32.1,89.1 23.0,92.1 21.8,82.5 12.2,82.7 13.8,73.2 4.5,70.8 8.7,62.1 0.5,57.1 7.0,50.0 0.5,42.9 8.7,37.9 4.5,29.2 13.8,26.8 12.2,17.3 21.8,17.5 23.0,7.9 32.1,10.9 35.9,2.0 43.9,7.4" className="fill-sticker-edge" />
              <polygon points="50.0,0.0 56.1,7.4 64.1,2.0 67.9,10.9 77.0,7.9 78.2,17.5 87.8,17.3 86.2,26.8 95.5,29.2 91.3,37.9 99.5,42.9 93.0,50.0 99.5,57.1 91.3,62.1 95.5,70.8 86.2,73.2 87.8,82.7 78.2,82.5 77.0,92.1 67.9,89.1 64.1,98.0 56.1,92.6 50.0,100.0 43.9,92.6 35.9,98.0 32.1,89.1 23.0,92.1 21.8,82.5 12.2,82.7 13.8,73.2 4.5,70.8 8.7,62.1 0.5,57.1 7.0,50.0 0.5,42.9 8.7,37.9 4.5,29.2 13.8,26.8 12.2,17.3 21.8,17.5 23.0,7.9 32.1,10.9 35.9,2.0 43.9,7.4" transform="translate(50 50) scale(0.86) translate(-50 -50)" className="fill-sticker-face" />
              <foreignObject x="18" y="26" width="64" height="48">
                <p className="flex h-full items-center justify-center text-center font-display text-[12px] leading-tight text-ink">{season.sticker}</p>
              </foreignObject>
            </svg>
          )}
          <Image
            src={image.src}
            alt={image.alt}
            fill
            priority
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="object-cover"
          />
        </div>
        <Container width="wide" className="relative lg:grid lg:min-h-[36rem] lg:grid-cols-2 lg:items-center">
          <div className="hero-copy py-10 md:py-14 lg:pr-12">
            <p
              className={
                season
                  ? 'hero-eyebrow flex items-center gap-2 font-bold'
                  : 'text-sm font-bold uppercase tracking-[0.14em] text-brand'
              }
            >
              {season && <Gift aria-hidden="true" className="size-4" />}
              {hero.eyebrow}
            </p>
            <Heading level={1} size="xl" id="hero-heading" className="mt-3 max-w-[18ch]">
              {hero.heading}
            </Heading>
            <p className="hero-body mt-5 max-w-[52ch] text-lg text-ink-muted">{hero.body}</p>

            {favourites.length > 0 && (
              <nav aria-labelledby="hero-favourites" className="hero-favourites mt-6">
                <h2 id="hero-favourites" className="text-sm font-semibold">
                  {season?.favourites?.heading}
                </h2>
                <ul className="mt-2 flex flex-wrap gap-2">
                  {favourites.map((f) => (
                    <li key={f.slug}>
                      <Link
                        href={`/product/${f.slug}`}
                        className="inline-flex min-h-10 items-center rounded-full border border-line-strong bg-ground px-3 text-sm font-medium hover:border-brand hover:text-brand"
                      >
                        {f.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            )}

            <div className="hero-card mt-8 max-w-md rounded-md border border-line bg-ground-subtle p-5">
              <PostcodeForm id="hero-postcode" size="lg" label={hero.formLabel} />
              <p className="mt-3 text-sm text-ink-muted">{hero.formNote}</p>
            </div>
          </div>
        </Container>
      </section>


      {/* A shelf to browse straight away: the season's range, else the chiller. */}
      {shelf.products.length > 0 && (
        <section aria-labelledby="shelf-heading" className="border-b border-line py-section">
          <Container width="wide">
            <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
              <div>
                <p className={season ? 'text-sm font-bold uppercase tracking-[0.14em] text-festive' : 'text-sm font-bold uppercase tracking-[0.14em] text-brand'}>
                  {shelf.eyebrow}
                </p>
                <Heading level={2} size="lg" id="shelf-heading" className="mt-2">
                  {shelf.heading}
                </Heading>
              </div>
              <Link href={shelf.link.href} className="inline-flex min-h-11 items-center gap-1 font-semibold text-accent hover:underline">
                {shelf.link.label} <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </div>
            <div className="mt-6">
              <ProductCarousel label={shelf.heading}>
                {shelf.products.map((p) => (
                  <ProductCard key={p.slug} product={p} />
                ))}
              </ProductCarousel>
            </div>
          </Container>
        </section>
      )}

      {/* The signature: where the van goes, day by day. */}
      <section aria-labelledby="area-heading" className="border-b border-line bg-ground-subtle py-section">
        <Container width="wide">
          <RoundsExplorer eyebrow={home.area.eyebrow} heading={home.area.heading} body={home.area.body} />
        </Container>
      </section>

      {/* Aisle index — a ruled list, not a wall of identical cards. */}
      <section aria-labelledby="aisles-heading" className="py-section">
        <Container width="wide">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <Heading level={2} size="lg" id="aisles-heading">
              {home.aisles.heading}
            </Heading>
            <Link href="/shop" className="inline-flex min-h-11 items-center gap-1 font-semibold text-accent hover:underline">
              {home.aisles.link} <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>

          <ul className="mt-8 grid border-t-2 border-ink md:grid-cols-2 md:gap-x-12">
            {aisles.map((a) => (
              <li key={a.slug} className="border-b border-line py-5">
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="font-display text-2xl font-semibold">
                    <Link href={`/shop/${a.slug}`} className="hover:underline hover:underline-offset-4">
                      {a.name}
                    </Link>
                  </h3>
                  <span className="shrink-0 text-sm tabular-nums text-ink-muted">
                    {counts[a.slug]} {counts[a.slug] === 1 ? 'product' : 'products'}
                  </span>
                </div>
                <p className="mt-1 text-ink-muted">{a.blurb}</p>
                {a.shelves.length > 0 && (
                  <ul className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm font-medium">
                    {a.shelves
                      .filter((s) => (counts[`${a.slug}/${s.slug}`] ?? 0) > 0)
                      .map((s) => (
                        <li key={s.slug}>
                          <Link href={`/shop/${a.slug}/${s.slug}`} className="inline-flex min-h-8 items-center text-accent hover:underline">
                            {s.name}
                          </Link>
                        </li>
                      ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </Container>
      </section>

      {/* Own brand */}
      <section aria-labelledby="own-heading" className="bg-ground-subtle py-section">
        <Container width="wide">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div className="max-w-2xl">
              <p className="text-sm font-bold uppercase tracking-[0.14em] text-brand">{home.ownBrand.eyebrow}</p>
              <Heading level={2} size="lg" id="own-heading" className="mt-2">
                {home.ownBrand.heading}
              </Heading>
              <p className="mt-3 text-ink-muted">{home.ownBrand.body}</p>
            </div>
            <Link href="/absolute-range" className="inline-flex min-h-11 items-center gap-1 font-semibold text-accent hover:underline">
              {home.ownBrand.link(ownBrand.length)} <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
          {/* 3 Dec 2026 (Alex, canvas mock-up): a full grid of the range, two rows of four. */}
          <div className="mt-8">
            <ProductGrid products={ownBrand.slice(0, 8)} variant="four" />
          </div>
        </Container>
      </section>

      {/* How it works — a numbered sequence, because it is one. */}
      <section aria-labelledby="how-heading" className="py-section">
        <Container width="wide">
          <Heading level={2} size="lg" id="how-heading">
            {home.how.heading}
          </Heading>
          <ol className="mt-8 grid gap-px border border-line bg-line md:grid-cols-3">
            {home.how.steps.map((step, i) => (
              <li key={step.title} className="bg-ground p-6">
                <span className="font-display text-4xl font-semibold text-brand tabular-nums" aria-hidden="true">
                  {String(i + 1).padStart(2, '0')}
                </span>
                <h3 className="mt-3 text-lg font-semibold">{step.title}</h3>
                <p className="mt-1 text-ink-muted">{step.body}</p>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-ink-muted">
            {home.how.paymentNote}{' '}
            <Link href="/payments" className="font-semibold text-accent underline underline-offset-4">
              How payment works
            </Link>
          </p>
        </Container>
      </section>

      {/* The real shop. */}
      <section aria-labelledby="visit-heading" className="border-t border-line bg-ground-subtle py-section">
        <Container width="wide" className="grid items-center gap-10 md:grid-cols-2">
          <Image
            src="/images/store/delivery-van.webp"
            alt={home.visit.vanAlt}
            width={828}
            height={628}
            sizes="(min-width: 768px) 45vw, 100vw"
            className="h-auto w-full rounded-md"
          />
          <div>
            <Heading level={2} size="lg" id="visit-heading">
              {home.visit.heading}
            </Heading>
            <p className="mt-3 text-lg text-ink-muted">{home.visit.body}</p>
            <address className="mt-6 space-y-2 not-italic">
              <p className="flex items-start gap-2">
                <MapPin aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand" />
                <span>{site.contact.address}</span>
              </p>
              <p className="flex items-center gap-2">
                <Phone aria-hidden="true" className="size-5 shrink-0 text-brand" />
                <a href={`tel:${site.contact.phone.replace(/\s/g, '')}`} className="font-semibold text-accent hover:underline">
                  {site.contact.phone}
                </a>
              </p>
            </address>
            <Link
              href={home.visit.mapsUrl}
              className="mt-6 inline-flex min-h-11 items-center gap-1 font-semibold text-accent hover:underline"
            >
              {home.visit.mapsLabel} <ArrowRight aria-hidden="true" className="size-4" />
            </Link>
          </div>
        </Container>
      </section>
    </>
  );
}
