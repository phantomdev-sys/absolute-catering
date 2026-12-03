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
import { RoundsMap } from '@/components/delivery/rounds-map';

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

      <div className="mt-6 grid items-start gap-10 lg:grid-cols-2 [&>*]:min-w-0">
        <div>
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

          <section aria-labelledby="rounds-heading" className="mt-10">
            <h2 id="rounds-heading" className="text-xl font-semibold">{copy.roundsHeading}</h2>
            <p className="mt-1 text-ink-muted">{copy.roundsNote(roundRadiusMiles)}</p>
            <dl className="mt-4 divide-y divide-line rounded-md border border-line">
              {deliveryRounds.map((r) => (
                <div
                  key={r.weekday}
                  className={`grid gap-1 px-4 py-3 sm:grid-cols-[7.5rem_1fr] ${result.kind === 'ok' && result.days.includes(r.weekday) ? 'bg-teal-soft' : ''}`}
                >
                  <dt className="font-semibold">
                    {r.day}
                    {result.kind === 'ok' && result.days.includes(r.weekday) && <span className="sr-only"> (your delivery day)</span>}
                  </dt>
                  <dd>{r.towns.map((t) => t.name).join(', ')}</dd>
                </div>
              ))}
            </dl>
          </section>

          <dl className="mt-10 divide-y divide-line border-y border-line">
            {copy.details.map((d) => (
              <div key={d.heading} className="py-5">
                <dt className="font-semibold">{d.heading}</dt>
                <dd className="mt-1 text-ink-muted">{d.body}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="lg:sticky lg:top-6">
          <RoundsMap
            pin={result.kind === 'ok' ? { lat: result.lat, lng: result.lng, label: result.postcode, days: result.days } : undefined}
            mine={result.kind === 'ok' ? result.days : []}
          />
          <details className="mt-6 rounded-md border border-line">
            <summary className="flex min-h-11 cursor-pointer items-center px-4 font-semibold">{copy.townsHeading}</summary>
            <table className="w-full table-fixed text-sm">
              <caption className="sr-only">Delivery days for towns and villages around our rounds, measured to the centre of each</caption>
              <thead>
                <tr className="border-y border-line text-left text-ink-muted">
                  <th scope="col" className="px-3 py-2 font-medium sm:px-4">Town</th>
                  <th scope="col" className="px-3 py-2 font-medium sm:px-4">Delivery days</th>
                </tr>
              </thead>
              <tbody>
                {[...mapTowns]
                  .map((t) => ({ name: t.name, days: deliveryDaysFor(t) }))
                  .sort((a, b) => a.name.localeCompare(b.name))
                  .map((t) => (
                    <tr key={t.name} className="border-b border-line last:border-0">
                      <th scope="row" className="px-3 py-2 text-left font-medium break-words sm:px-4">{t.name.replace('~', '~\u200b')}</th>
                      <td className="px-3 py-2 sm:px-4">
                        {t.days.length ? t.days.map((d) => deliveryRounds.find((r) => r.weekday === d)!.day.slice(0, 3)).join(', ') : 'Collect only'}
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </details>
        </div>
      </div>
    </Container>
  );
}
