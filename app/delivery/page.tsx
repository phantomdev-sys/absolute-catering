import type { Metadata } from 'next';
import { CircleAlert, CircleCheck, Store } from 'lucide-react';
import { deliveryPage as copy } from '@/content/pages';
import { deliveryRounds, mapTowns, roundRadiusMiles } from '@/content/delivery';
import { site } from '@/content/site';
import { checkPostcode, dayList, deliveryDaysFor } from '@/lib/delivery';
import { Container } from '@/components/ui/container';
import { Heading } from '@/components/ui/heading';
import { Breadcrumbs } from '@/components/shop/breadcrumbs';
import { PostcodeForm } from '@/components/delivery/postcode-form';
import { RoundsPage } from '@/components/delivery/rounds-explorer';

export const metadata: Metadata = {
  title: copy.title,
  description: copy.intro,
};

type Props = { searchParams: Promise<{ postcode?: string | string[] }> };

/**
 * The postcode check lands here, from the header bar, the homepage or this
 * page's own form. It's a server-rendered GET, so it works without JavaScript
 * and the result is a link someone can send to a neighbour.
 */
export default async function DeliveryPage({ searchParams }: Props) {
  const raw = (await searchParams).postcode;
  const input = Array.isArray(raw) ? raw[0] : raw;
  const result = await checkPostcode(input);
  const tel = site.contact.phone.replace(/\s/g, '');

  return (
    <Container width="wide" className="py-8 md:py-10">
      <Breadcrumbs items={[{ href: '/', label: 'Home' }, { label: copy.title }]} />

      <RoundsPage
        pin={result.kind === 'ok' ? { lat: result.lat, lng: result.lng, label: result.postcode, days: result.days } : undefined}
      >
          <Heading level={1} size="lg">
            {copy.title}
          </Heading>
          <p className="mt-3 text-lg text-ink-muted">{copy.intro}</p>

          <div className="mt-8 rounded-md border border-line bg-ground-subtle p-5">
            <PostcodeForm
              id="page-postcode"
              size="lg"
              label="Check your postcode"
              defaultValue={result.kind === 'ok' || result.kind === 'not-found' ? result.postcode : undefined}
            />
          </div>

          <div aria-live="polite" className="mt-6">
            {result.kind === 'ok' && (
              <div
                className={
                  result.delivers
                    ? 'flex gap-3 rounded-md border-2 border-accent bg-teal-soft p-5'
                    : 'flex gap-3 rounded-md border-2 border-ink bg-ground p-5'
                }
              >
                {result.delivers ? (
                  <CircleCheck aria-hidden="true" className="size-6 shrink-0 text-accent" />
                ) : (
                  <Store aria-hidden="true" className="size-6 shrink-0 text-brand" />
                )}
                <div>
                  <h2 className="text-xl font-semibold">
                    {(result.delivers ? copy.results.delivers(result.postcode, dayList(result.days, true)) : copy.results.collect(result.postcode)).heading}
                  </h2>
                  <p className="mt-1">
                    {(result.delivers ? copy.results.delivers(result.postcode, dayList(result.days, true)) : copy.results.collect(result.postcode)).body}
                  </p>
                </div>
              </div>
            )}
            {(result.kind === 'invalid' || result.kind === 'not-found' || result.kind === 'unavailable') && (
              <div className="flex gap-3 rounded-md border-l-4 border-notice-line bg-notice p-5">
                <CircleAlert aria-hidden="true" className="size-6 shrink-0" />
                <p>
                  {result.kind === 'invalid'
                    ? copy.results.invalid
                    : result.kind === 'not-found'
                      ? copy.results.notFound(result.postcode)
                      : copy.results.unavailable}{' '}
                  <a href={`tel:${tel}`} className="font-semibold text-accent underline underline-offset-4">
                    {site.contact.phone}
                  </a>
                </p>
              </div>
            )}
          </div>

          <dl className="mt-10 divide-y divide-line border-y border-line">
            {copy.details.map((d) => (
              <div key={d.heading} className="py-5">
                <dt className="font-semibold">{d.heading}</dt>
                <dd className="mt-1 text-ink-muted">{d.body}</dd>
              </div>
            ))}
          </dl>
      </RoundsPage>
    </Container>
  );
}
