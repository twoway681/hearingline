import Link from 'next/link';
import { BAND_LABELS, type SearchState } from '@/lib/search';
import type { Capabilities } from '@/lib/types';

export function Filters({
  state,
  capabilities,
  brands,
  counts,
}: {
  state: SearchState;
  capabilities: Capabilities;
  brands: { slug: string; label: string; clinics: number }[];
  counts: { tests: number; freeTests: number; aids: number; nhs: number; prices: number };
}) {
  const keep = (
    <>
      {state.postcode && <input type="hidden" name="postcode" value={state.postcode} />}
      {state.radius !== 5 && <input type="hidden" name="radius" value={state.radius} />}
      {state.q && <input type="hidden" name="q" value={state.q} />}
      {state.sort !== 'relevance' && <input type="hidden" name="sort" value={state.sort} />}
    </>
  );

  const clearHref = state.postcode
    ? `/search?postcode=${encodeURIComponent(state.postcode)}&radius=${state.radius}`
    : '/search';

  return (
    <aside className="filters" aria-label="Filters">
      <form action="/search" method="get">
        {keep}
        <h2>Filters</h2>

        <div className="filter-group">
          <h3>Service</h3>
          <label className="filter-option">
            <input type="radio" name="service" value="" defaultChecked={!state.service} />
            <span>Any</span>
          </label>
          <label className="filter-option">
            <input type="radio" name="service" value="hearing-test" defaultChecked={state.service === 'hearing-test'} />
            <span>Hearing test</span>
            <span className="count">{counts.tests.toLocaleString('en-GB')}</span>
          </label>
          <label className="filter-option">
            <input type="radio" name="service" value="free-test" defaultChecked={state.service === 'free-test'} />
            <span>Free hearing test</span>
            <span className="count">{counts.freeTests.toLocaleString('en-GB')}</span>
          </label>
          <label className="filter-option">
            <input type="radio" name="service" value="hearing-aids" defaultChecked={state.service === 'hearing-aids'} />
            <span>Hearing aids</span>
            <span className="count">{counts.aids.toLocaleString('en-GB')}</span>
          </label>
          {capabilities.nhs && (
            <label className="filter-option">
              <input type="radio" name="service" value="nhs" defaultChecked={state.service === 'nhs'} />
              <span>NHS hearing aids</span>
              <span className="count">{counts.nhs.toLocaleString('en-GB')}</span>
            </label>
          )}
        </div>

        <div className="filter-group">
          <h3>Price a pair</h3>
          <label className="filter-option">
            <input type="radio" name="band" value="" defaultChecked={!state.band} />
            <span>Any</span>
          </label>
          {Object.entries(BAND_LABELS).map(([value, label]) => (
            <label className="filter-option" key={value}>
              <input type="radio" name="band" value={value} defaultChecked={state.band === value} />
              <span>{label}</span>
            </label>
          ))}
        </div>

        <div className="filter-group">
          <h3>Clinic</h3>
          {capabilities.nhs && (
            <label className="filter-option">
              <input type="checkbox" name="nhs" value="1" defaultChecked={state.nhs} />
              <span>NHS hearing aids</span>
              <span className="count">{counts.nhs.toLocaleString('en-GB')}</span>
            </label>
          )}
          {capabilities.pricesPublished && (
            <label className="filter-option">
              <input type="checkbox" name="prices" value="1" defaultChecked={state.prices} />
              <span>Prices published</span>
              <span className="count">{counts.prices.toLocaleString('en-GB')}</span>
            </label>
          )}
        </div>

        {capabilities.brand && (
          <div className="filter-group">
            <h3>Brand named in prices</h3>
            <select name="brand" defaultValue={state.brand} style={{ width: '100%' }}>
              <option value="">Any brand</option>
              {brands.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.label} ({b.clinics})
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="filter-group">
          <h3>Not collected yet</h3>
          <p className="filter-note">
            {[
              !capabilities.availability && 'available this week',
              !capabilities.stepFree && 'step-free access',
              !capabilities.cqc && 'CQC registration',
            ]
              .filter(Boolean)
              .join(', ')}{' '}
            cannot be filtered on because we have not collected that data.{' '}
            <Link href="/our-data">Why</Link>
          </p>
        </div>

        <button className="btn" type="submit">Apply filters</button>
        <Link className="clear" href={clearHref}>Clear filters</Link>
      </form>
    </aside>
  );
}
