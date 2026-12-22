import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { getClinicByUrlId, getDataset, MIN_PRICE_ROWS_FOR_PRICE_PAGE } from '@/lib/dataset';
import { distanceMiles } from '@/lib/geo';
import {
  basisLabel,
  clinicHref,
  formatDate,
  formatPostcode,
  money,
  pricePageHref,
  priceRowLabel,
  shortDate,
} from '@/lib/format';
import type { ClinicRecord } from '@/lib/types';
import { isVerifiedRegistration } from '@/lib/types';
import { practitionersForPostcode } from '@/lib/practitioners';
import { clinicCardLines, clinicJsonLd, isIndexableClinic, socialMetadata } from '@/lib/seo';
import { redirectForClinicId } from '@/lib/redirects';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ clinicId: string }> }): Promise<Metadata> {
  const { clinicId } = await params;
  const clinic = getClinicByUrlId(decodeURIComponent(clinicId));
  if (!clinic) return { title: 'Clinic not found' };
  const indexable = isIndexableClinic(clinic);
  const title = `${clinic.name}, ${clinic.town}: hearing test and hearing aid prices`;
  const description = indexable
    ? `Hearing test and hearing aid prices published by ${clinic.name} in ${clinic.town}, with the source and the date each price was checked.`
    : `${clinic.name} in ${clinic.town}: address, phone and what we have checked. No published prices recorded.`;
  const { sub, meta } = clinicCardLines(clinic);
  return {
    title,
    description,
    ...socialMetadata({
      title,
      description,
      path: clinicHref(clinic),
      card: { title: clinic.name, sub, meta, kind: 'clinic' },
    }),
    robots: indexable ? { index: true, follow: true } : { index: false, follow: true },
  };
}

function pricePointCount(c: ClinicRecord): number {
  return (c.priceSummary.testAmount != null ? 1 : 0) + c.priceSummary.aidPricePoints;
}

export default async function ClinicPage({ params }: { params: Promise<{ clinicId: string }> }) {
  const { clinicId } = await params;
  const urlId = decodeURIComponent(clinicId);
  const clinic = getClinicByUrlId(urlId);
  if (!clinic) {
    const to = redirectForClinicId(urlId);
    if (to) permanentRedirect(to);
    notFound();
  }

  const ds = getDataset();
  const practitioners = practitionersForPostcode(clinic.postcode);
  const townEntry = ds.towns.find((t) => t.town === clinic.town);
  const county = clinic.county ? ds.counties.find((c) => c.county === clinic.county) : undefined;
  const hasPricePage = pricePointCount(clinic) >= MIN_PRICE_ROWS_FOR_PRICE_PAGE;

  const nearby = clinic.lat != null
    ? ds.clinics
        .filter((c) => c.locationId !== clinic.locationId && c.lat != null && c.lng != null)
        .map((c) => ({ c, miles: distanceMiles({ lat: clinic.lat!, lng: clinic.lng! }, { lat: c.lat!, lng: c.lng! }) }))
        .sort((a, b) => a.miles - b.miles)
        .slice(0, 4)
    : [];

  const branches = clinic.lat != null
    ? ds.clinics
        .filter(
          (c) =>
            c.locationId !== clinic.locationId &&
            c.organisation.group === clinic.organisation.group &&
            c.lat != null &&
            c.lng != null,
        )
        .map((c) => ({ c, miles: distanceMiles({ lat: clinic.lat!, lng: clinic.lng! }, { lat: c.lat!, lng: c.lng! }) }))
        .filter((x) => x.miles <= 30)
        .sort((a, b) => a.miles - b.miles)
        .slice(0, 6)
    : [];

  const checked = clinic.checked.prices ?? clinic.checked.contact;
  const facts: { label: string; value: React.ReactNode; when?: string | null }[] = [
    {
      label: 'Prices published',
      value:
        clinic.priceCheck === 'complete'
          ? 'Yes, complete set'
          : clinic.priceCheck === 'partial'
            ? 'Some prices'
            : clinic.priceCheck === 'none'
              ? 'None found'
              : 'Not checked yet',
      when: clinic.checked.prices?.checkedAt ?? null,
    },
    { label: 'Hearing test price', value: clinic.priceSummary.testLabel ? 'Yes' : 'Not published', when: clinic.checked.prices?.checkedAt },
    { label: 'Phone number', value: clinic.phone ? 'Yes' : 'Not published', when: clinic.checked.contact?.checkedAt },
    { label: 'Website', value: clinic.website ? 'Yes' : 'None found', when: clinic.checked.contact?.checkedAt },
    { label: 'Street address', value: clinic.addressLines.length ? 'Yes' : 'Not on source page', when: clinic.checked.contact?.checkedAt },
    { label: 'Coordinates', value: clinic.lat != null ? 'Yes' : 'No', when: null },
    { label: 'Opening hours', value: 'Not collected yet', when: null },
    { label: 'Step-free access', value: 'Not collected yet', when: null },
    ...(isVerifiedRegistration(clinic.regulator)
      ? [{ label: 'CQC registration', value: `Registered${clinic.regulator.rating ? `, rated ${clinic.regulator.rating}` : ''}`, when: clinic.regulator.verifiedAt }]
      : []),
    ...(clinic.regulator.hcpcDispensers != null
      ? [{ label: 'HCPC-registered dispensers', value: String(clinic.regulator.hcpcDispensers), when: clinic.regulator.hcpcCheckedAt }]
      : []),
    { label: 'NHS hearing aids', value: clinic.nhs.available ? 'Published by clinic' : 'Not recorded', when: clinic.nhs.available ? clinic.checked.contact?.checkedAt : null },
    { label: 'Claimed by the clinic', value: clinic.claimed.claimed ? 'Yes' : 'Not claimed', when: clinic.claimed.verifiedAt },
  ];

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Breadcrumb">
        {county && county.county !== clinic.town && (
          <><Link href={`/${county.slug}`}>{county.county}</Link><span>/</span></>
        )}
        {townEntry?.hasHub && <><Link href={`/hearing-tests/${townEntry.slug}`}>{clinic.town}</Link><span>/</span></>}
        <span>{clinic.name}</span>
      </nav>

      {isIndexableClinic(clinic) && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(clinicJsonLd(clinic, clinicHref(clinic))) }}
        />
      )}

      <div className="profile">
        <div className="profile-head">
          <div>
            <h1>{clinic.name}</h1>
            <p className="profile-sub">
              {clinic.organisation.group !== 'Independent' ? `${clinic.organisation.group} · ` : ''}
              {clinic.town}
              {clinic.postcode ? `, ${formatPostcode(clinic.postcode)}` : ''}
            </p>

            <dl className="profile-facts">
              <div>
                <dt>Address</dt>
                <dd>
                  {clinic.addressLines.length > 0 ? (
                    <>
                      {clinic.addressLines.join(', ')}
                      {clinic.postcode ? <>, {formatPostcode(clinic.postcode)}</> : null}
                    </>
                  ) : (
                    <span className="muted">
                      Street address not published on the clinic page. {formatPostcode(clinic.postcode) || clinic.town}
                    </span>
                  )}
                </dd>
              </div>
              <div>
                <dt>Phone</dt>
                <dd>
                  {clinic.phone ? (
                    <a href={`tel:${clinic.phone.replace(/[^+\d]/g, '')}`}>{clinic.phone}</a>
                  ) : (
                    <span className="muted">Not published</span>
                  )}
                </dd>
              </div>
              <div>
                <dt>Website</dt>
                <dd>
                  {clinic.website ? (
                    <a href={clinic.website} target="_blank" rel="noopener noreferrer nofollow">
                      {clinic.website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                    </a>
                  ) : (
                    <span className="muted">None recorded</span>
                  )}
                </dd>
              </div>
              <div>
                <dt>Last checked</dt>
                <dd>{checked ? formatDate(checked.checkedAt) : 'Not recorded'}</dd>
              </div>
            </dl>
          </div>

          {practitioners.length > 0 && (
            <div className="practitioner-lines">
              {practitioners.map((p) => (
                <p className="practitioner-line" key={`${p.name}-${p.registrationNumber}`}>
                  {p.name}, HCPC registration number {p.registrationNumber}. Register data valid{' '}
                  {formatDate(p.validOn)}.
                </p>
              ))}
            </div>
          )}

          <div className="profile-actions">
            {hasPricePage && <Link className="btn" href={pricePageHref(clinic)}>See the price list</Link>}
            {clinic.phone && (
              <a className="btn-ghost" href={`tel:${clinic.phone.replace(/[^+\d]/g, '')}`}>Call {clinic.phone}</a>
            )}
            {clinic.website && (
              <a className="btn-ghost" href={clinic.website} target="_blank" rel="noopener noreferrer nofollow">
                Clinic website
              </a>
            )}
            <Link className="btn-ghost" href={`/claim/${clinic.locationId}`}>Claim this profile</Link>
          </div>
        </div>

        <section className="panel">
          <h2>
            Prices
            {clinic.priceSummary.aidPricePoints > 0 && (
              <span className="count">{clinic.priceSummary.aidPricePoints} aid price {clinic.priceSummary.aidPricePoints === 1 ? 'point' : 'points'}</span>
            )}
          </h2>

          {clinic.priceCheck === 'unchecked' ? (
            <div className="note-box" style={{ maxWidth: '70ch' }}>
              <strong>Prices not checked yet.</strong>{' '}
              {clinic.priceCheckNote ?? 'Nobody has read this clinic\u2019s prices yet.'} We list the
              clinic because it exists; we do not say it publishes nothing, because nobody has looked.
              {clinic.provenance.dataset && (
                <>
                  {' '}Record source: {clinic.provenance.dataset}
                  {clinic.provenance.release ? `, ${clinic.provenance.release}` : ''}
                  {clinic.provenance.licence ? ` (${clinic.provenance.licence})` : ''}.
                </>
              )}
            </div>
          ) : clinic.prices.length === 0 ? (
            <p className="small muted" style={{ maxWidth: '62ch' }}>
              We looked at this clinic&apos;s own page{checked ? ` on ${formatDate(checked.checkedAt)}` : ''} and
              found no published price. We do not estimate. If the clinic publishes one,{' '}
              <Link href={`/corrections?clinic=${clinic.locationId}`} style={{ color: 'var(--accent)' }}>tell us</Link>.
            </p>
          ) : (
            <table className="prices">
              <thead>
                <tr>
                  <th>What</th>
                  <th>Price</th>
                  <th>Basis</th>
                  <th>As the clinic publishes it</th>
                  <th>Checked</th>
                </tr>
              </thead>
              <tbody>
                {clinic.prices.map((p, i) => (
                  <tr key={i}>
                    <td>{p.kind === 'test' ? 'Hearing test' : priceRowLabel(p) || 'Hearing aid'}<span className="price-raw">{p.label}</span></td>
                    <td className="amount">{p.amount === 0 ? 'Free' : money(p.amount)}</td>
                    <td className="note">{p.kind === 'test' ? 'per test' : basisLabel(p.basis)}</td>
                    <td className="note">{p.label}</td>
                    <td className="note">
                      {clinic.checked.prices ? (
                        <>
                          {shortDate(clinic.checked.prices.checkedAt)}
                          {clinic.checked.prices.sourceUrl && (
                            <>
                              {' · '}
                              <a href={clinic.checked.prices.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">
                                source
                              </a>
                            </>
                          )}
                        </>
                      ) : (
                        'not recorded'
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {clinic.organisation.group !== 'Independent' && clinic.priceSummary.aidPricePoints > 0 && (
            <p className="small muted" style={{ marginTop: 12, maxWidth: '70ch' }}>
              Branch of {clinic.organisation.group}: these are the chain&apos;s national published
              prices, not a price this branch sets.
            </p>
          )}

          {clinic.priceSummary.unstatedBasis.length > 0 && (
            <p className="small muted" style={{ marginTop: 12, maxWidth: '70ch' }}>
              Some prices do not state whether they are for one aid or a pair. Those are shown as
              published and are never converted.
            </p>
          )}

          {clinic.priceSummary.testIsFree && (
            <p className="small" style={{ marginTop: 12, color: 'var(--accent)' }}>
              Hearing test advertised as free.
            </p>
          )}
        </section>

        <section className="panel">
          <h2>What we hold, and what we do not</h2>
          <ul className="checklist">
            {facts.map((f) => (
              <li key={f.label}>
                <span className={String(f.value).startsWith('Not') || String(f.value) === 'None found' || String(f.value) === 'No' ? 'no' : 'yes'}>
                  {String(f.value).startsWith('Not') || String(f.value) === 'None found' || String(f.value) === 'No' ? '–' : '✓'}
                </span>
                <span>
                  {f.label}: <span className="muted">{f.value}</span>
                </span>
                {f.when && <span className="when">{shortDate(f.when)}</span>}
              </li>
            ))}
          </ul>
        </section>

        {isVerifiedRegistration(clinic.regulator) && (
          <section className="panel">
            <h2>Regulator status</h2>
            <p className="small" style={{ color: 'var(--ink-soft)', maxWidth: '70ch' }}>
              CQC location {clinic.regulator.cqcLocationId}, {clinic.regulator.registrationStatus}
              {clinic.regulator.rating ? `, rated ${clinic.regulator.rating}` : ''}
              {clinic.regulator.ratingDate ? ` (${formatDate(clinic.regulator.ratingDate)})` : ''}.
              {clinic.regulator.verifiedAt ? ` Register checked ${formatDate(clinic.regulator.verifiedAt)}.` : ''}
            </p>
          </section>
        )}

        <section className="panel">
          <h2>Sources</h2>
          <ul className="small" style={{ color: 'var(--ink-soft)', paddingLeft: 18 }}>
            {clinic.sources.length === 0 && <li>No source recorded.</li>}
            {clinic.sources.map((s) => (
              <li key={s}>
                <a href={s} target="_blank" rel="noopener noreferrer nofollow">{s}</a>
              </li>
            ))}
          </ul>
          {checked && (
            <p className="tiny muted" style={{ marginTop: 8 }}>
              Checked {formatDate(checked.checkedAt)} · {checked.publisher}
            </p>
          )}
        </section>

        {branches.length > 0 && (
          <section className="panel">
            <h2>Other {clinic.organisation.group} locations nearby</h2>
            <ul className="branch-list">
              {branches.map(({ c, miles }) => (
                <li key={c.locationId}>
                  <Link href={clinicHref(c)}>{c.name.replace(`${clinic.organisation.group} `, '')}</Link>
                  <span className="miles">{miles.toFixed(1)} mi</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {nearby.length > 0 && (
          <section className="panel">
            <h2>Other clinics nearby</h2>
            <ul className="branch-list">
              {nearby.map(({ c, miles }) => (
                <li key={c.locationId}>
                  <Link href={clinicHref(c)}>{c.name}</Link>
                  <span className="miles">{miles.toFixed(1)} mi</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="claim-strip" style={{ marginTop: 28 }}>
          <p>
            Work at {clinic.name}? Claim the profile to correct the address, hours and prices. Free,
            and it does not change your position in results.
          </p>
          <Link className="btn-ghost" href={`/claim/${clinic.locationId}`}>Claim this profile</Link>
        </div>
      </div>
    </div>
  );
}
