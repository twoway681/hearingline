import Link from 'next/link';
import type { Metadata } from 'next';
import { getDataset } from '@/lib/dataset';
import { parseSearch, runSearch, searchHref, BAND_LABELS, SERVICE_LABELS, type RawParams } from '@/lib/search';
import { Filters } from '@/components/Filters';
import { FiltersPanel } from '@/components/FiltersPanel';
import { ResultCard } from '@/components/ResultCard';
import { Pagination } from '@/components/Pagination';
import { SearchForm } from '@/components/SearchForm';
import { plural } from '@/lib/format';
import { socialMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Find a hearing clinic',
  description: 'Search UK hearing clinics by postcode, service, price band and NHS availability.',
  ...socialMetadata({
    title: 'Find a hearing clinic',
    description: 'Search UK hearing clinics by postcode, service, price band and NHS availability.',
    path: '/search',
    card: { title: 'Find a hearing clinic', sub: 'Search by postcode, price and NHS', kind: 'page' },
  }),
  robots: { index: false, follow: true },
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<RawParams> }) {
  const state = parseSearch(await searchParams);
  const result = await runSearch(state);
  const ds = getDataset();

  const counts = {
    tests: ds.clinics.filter((c) => c.services.includes('hearing-test')).length,
    freeTests: ds.clinics.filter((c) => c.priceSummary.testIsFree).length,
    aids: ds.clinics.filter((c) => c.services.includes('hearing-aids')).length,
    nhs: ds.clinics.filter((c) => c.nhs.available === true).length,
    prices: ds.clinics.filter((c) => c.priceSummary.aidPricePoints > 0 || c.priceSummary.testAmount != null).length,
  };

  const place = state.postcode ? state.postcode.toUpperCase() : '';
  const heading = result.origin
    ? `${result.total.toLocaleString('en-GB')} hearing ${plural(result.total, 'clinic', 'clinics')} within ${state.radius} ${plural(state.radius, 'mile', 'miles')} of ${place}`
    : state.postcode
      ? `${result.total.toLocaleString('en-GB')} hearing ${plural(result.total, 'clinic', 'clinics')}`
      : `${result.total.toLocaleString('en-GB')} hearing ${plural(result.total, 'clinic', 'clinics')} across the UK`;

  const activeLabels = [
    state.service ? SERVICE_LABELS[state.service] : null,
    state.test === 'free' ? 'Free test' : state.test === 'paid' ? 'Paid test' : null,
    state.band ? BAND_LABELS[state.band] : null,
    state.nhs ? 'NHS hearing aids' : null,
    state.prices ? 'Prices published' : null,
    state.q ? `“${state.q}”` : null,
  ].filter(Boolean) as string[];

  return (
    <div className="wrap">
      <div className="search-layout">
        <FiltersPanel>
          <Filters state={state} capabilities={ds.capabilities} brands={ds.brands} counts={counts} />
        </FiltersPanel>

        <div>
          <div className="results-head">
            <h1>{heading}</h1>
          </div>
          <p className="rule">
            Ordered by <strong>how complete the record is</strong>, then <strong>distance</strong>, then{' '}
            <strong>how recently the prices were checked</strong>. Clinics cannot pay for a position.
          </p>

          <div className="sort-row" style={{ marginBottom: 16 }}>
            <span>Sort:</span>
            <Link href={searchHref({ ...state, sort: 'relevance', page: 1 })} aria-current={state.sort === 'relevance'}>Relevance</Link>
            {result.origin && (
              <Link href={searchHref({ ...state, sort: 'distance', page: 1 })} aria-current={state.sort === 'distance'}>Distance</Link>
            )}
            <Link href={searchHref({ ...state, sort: 'price', page: 1 })} aria-current={state.sort === 'price'}>Lowest pair price</Link>
          </div>

          {result.notes.map((n) => (
            <p className="small muted" key={n} style={{ marginBottom: 12 }}>{n}</p>
          ))}

          {activeLabels.length > 0 && (
            <p className="small muted" style={{ marginBottom: 12 }}>
              Filters: {activeLabels.join(' · ')} ·{' '}
              <Link href={state.postcode ? `/search?postcode=${encodeURIComponent(state.postcode)}&radius=${state.radius}` : '/search'}>
                clear
              </Link>
            </p>
          )}

          {result.total === 0 ? (
            <div className="empty">
              <h2>No clinics match {place ? `within ${state.radius} ${plural(state.radius, 'mile', 'miles')} of ${place}` : 'those filters'}.</h2>
              <p>
                That is usually the radius or one filter doing the work, not an absence of clinics.
                Try one of these:
              </p>
              <div className="chips">
                {[10, 25, 50].filter((r) => r > state.radius).map((r) => (
                  <Link className="chip" key={r} href={searchHref({ ...state, radius: r, page: 1 })}>
                    Widen to {r} miles
                  </Link>
                ))}
                <Link className="chip" href={state.postcode ? `/search?postcode=${encodeURIComponent(state.postcode)}&radius=${state.radius}` : '/search'}>
                  Remove filters
                </Link>
              </div>

              {result.fallback.length > 0 && (
                <>
                  <p style={{ marginTop: 22, marginBottom: 0 }}>
                    <strong style={{ color: 'var(--ink)' }}>Nearest clinics, whatever the filters:</strong>
                  </p>
                  <ul>
                    {result.fallback.map((h) => (
                      <li key={h.clinic.locationId}>
                        <Link href={`/clinic/${h.clinic.slug}-${h.clinic.locationId}`}>{h.clinic.name}</Link>
                        <span className="muted">{h.miles?.toFixed(1)} miles</span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          ) : (
            <>
              <ul className="results">
                {result.hits.map((h) => (
                  <li key={h.clinic.locationId}>
                    <ResultCard clinic={h.clinic} miles={h.miles} />
                  </li>
                ))}
              </ul>
              <Pagination state={state} page={result.page} pages={result.pages} />
            </>
          )}

          <div style={{ marginTop: 40, borderTop: '1px solid var(--line)', paddingTop: 22 }}>
            <p className="small muted" style={{ marginBottom: 10 }}>Search a different area</p>
            <SearchForm postcode={state.postcode} radius={state.radius} service={state.service} compact />
          </div>
        </div>
      </div>
    </div>
  );
}
