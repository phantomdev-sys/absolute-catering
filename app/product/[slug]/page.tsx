import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { Snowflake, Thermometer, Package, Truck } from 'lucide-react';
import { getAllProducts, getProduct, hasConfirmedPrice, isNotStocked, isOnShelves, primaryPlacement, replacementPath, relatedProducts, type Storage } from '@/lib/catalogue';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Breadcrumbs, type Crumb } from '@/components/shop/breadcrumbs';
import { ProductImage, packshotFor } from '@/components/shop/product-image';
import { Price } from '@/components/shop/price';
import { OwnBrandBadge } from '@/components/shop/own-brand-badge';
import { AllergenLabel } from '@/components/shop/allergen-label';
import { ProductGrid } from '@/components/shop/product-grid';
import { AddToBasket } from '@/components/basket/add-to-basket';
import { FavouriteButton } from '@/components/favourites/favourite-button';

type Params = { params: Promise<{ slug: string }> };

// Same URL shape as WooCommerce, so existing links and search rankings carry over.
export async function generateStaticParams() {
  return (await getAllProducts()).map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const product = await getProduct((await params).slug);
  if (!product) return {};
  return {
    title: product.name,
    description:
      product.description ??
      `${product.name} from Absolute Catering Supplies, Omagh. Delivered on our van rounds or click & collect.`,
    alternates: { canonical: `/product/${product.slug}` },
    // No longer sold: the page stays up for old links, but search engines can drop it.
    ...(isNotStocked(product) || !isOnShelves(product) ? { robots: { index: false } } : {}),
  };
}

const STORAGE: Record<Storage, { label: string; icon: typeof Snowflake }> = {
  frozen: { label: 'Frozen', icon: Snowflake },
  chilled: { label: 'Keep refrigerated', icon: Thermometer },
  ambient: { label: 'Store in a cool, dry place', icon: Package },
};

export default async function ProductPage({ params }: Params) {
  const { slug } = await params;
  const moved = replacementPath(slug);
  if (moved) permanentRedirect(moved);
  const product = await getProduct(slug);
  if (!product) notFound();

  const home = primaryPlacement(product);
  const related = await relatedProducts(product, 5);
  const { back, extra = [] } = packshotFor(product.slug);
  const crumbs: Crumb[] = [{ href: '/', label: 'Home' }];
  if (home) {
    crumbs.push({ href: `/shop/${home.aisle.slug}`, label: home.aisle.name });
    if (home.shelf) crumbs.push({ href: `/shop/${home.aisle.slug}/${home.shelf.slug}`, label: home.shelf.name });
  } else if (product.ownBrand) {
    crumbs.push({ href: '/absolute-range', label: 'Absolute Range' });
  }
  crumbs.push({ label: product.name });
  const storage = product.storage ? STORAGE[product.storage] : null;
  // Hidden products (no confirmed price or no photo yet) can't be added from a direct link either.
  const canBuy = product.status === 'live' && product.pricePence != null && isOnShelves(product);

  return (
    <>
      <Container width="wide" className="py-8 md:py-10">
        <Breadcrumbs items={crumbs} />

        <div className="mt-6 grid gap-10 lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
          <div className="space-y-4">
            <ProductImage
              product={product}
              priority
              sizes="(min-width: 1024px) 40vw, 100vw"
              className="rounded-md border border-line"
            />
            {back && (
              <figure className="relative aspect-square overflow-hidden rounded-md border border-line">
                <Image src={back} alt={`Back of pack: ${product.name}`} fill sizes="40vw" className="object-contain p-3" />
              </figure>
            )}
            {extra.length > 0 && (
              <div className="grid grid-cols-3 gap-3">
                {extra.map((src, i) => (
                  <figure key={src} className="relative aspect-square overflow-hidden rounded-md border border-line">
                    <Image src={src} alt={`${product.name}, photo ${i + 2}`} fill sizes="13vw" className="object-contain p-2" />
                  </figure>
                ))}
              </div>
            )}
          </div>

          <div>
            {product.ownBrand && <OwnBrandBadge />}
            <Heading level={1} size="lg" className="mt-2">
              {product.name}
            </Heading>
            {product.packSize && <p className="mt-2 text-lg text-ink-muted">{product.packSize}</p>}
            {product.description && <p className="mt-4 max-w-prose text-[0.9375rem] leading-relaxed">{product.description}</p>}

            <div className="mt-6 border-y border-line py-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                {/* Never show demo mode's £1.00 on a page that isn't on the shelves yet. */}
                <Price product={hasConfirmedPrice(product) ? product : { ...product, pricePence: null }} size="lg" />
                <div className="flex flex-wrap items-center gap-3">
                  {canBuy && <AddToBasket slug={product.slug} name={product.name} size="md" />}
                  <FavouriteButton slug={product.slug} name={product.name} size="md" />
                </div>
              </div>
              {canBuy ? null : isNotStocked(product) ? (
                <p className="mt-3 text-sm text-ink-muted">
                  We no longer stock this product. Have a look at the rest of the shelf, or ask us in store.
                </p>
              ) : (
                <p className="mt-3 text-sm text-ink-muted">
                  Online ordering for this product opens once its price and allergen details are confirmed. You can
                  buy it in store now.
                </p>
              )}
            </div>

            <ul className="mt-6 space-y-3 text-[0.9375rem]">
              {storage && (
                <li className="flex items-center gap-3">
                  <storage.icon aria-hidden="true" className="size-5 text-brand" />
                  {storage.label}
                </li>
              )}
              <li className="flex items-start gap-3">
                <Truck aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-brand" />
                <span>
                  Delivered in our refrigerated van on our rounds around Omagh, or click &amp; collect.{' '}
                  <Link href="/delivery" className="font-semibold text-accent underline underline-offset-4">
                    Check your postcode
                  </Link>
                </span>
              </li>
            </ul>

            <div className="mt-8">
              <AllergenLabel product={product} />
            </div>
          </div>
        </div>
      </Container>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="border-t border-line bg-ground-subtle py-section">
          <Container width="wide">
            <Heading level={2} size="md" id="related-heading">
              More from {home?.shelf?.name ?? home?.aisle.name ?? 'the shop'}
            </Heading>
            <div className="mt-6">
              <ProductGrid products={related} />
            </div>
          </Container>
        </section>
      )}
    </>
  );
}
