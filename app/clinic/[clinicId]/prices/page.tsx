import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { getClinicByUrlId, MIN_PRICE_ROWS_FOR_PRICE_PAGE } from '@/lib/dataset';
import { basisLabel, clinicHref, formatDate, money, priceRowLabel, shortDate } from '@/lib/format';
import type { ClinicRecord } from '@/lib/types';
import { clinicCardLines, clinicJsonLd, socialMetadata } from '@/lib/seo';
import { redirectForClinicId } from '@/lib/redirects';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ clinicId: string }> }): Promise<Metadata> {
  const { clinicId } = await params;
  const clinic = getClinicByUrlId(decodeURIComponent(clinicId));
  if (!clinic) return { title: 'Clinic not found' };
  const title = `${clinic.name}, ${clinic.town}: hearing aid prices`;
  const description = `Every price ${clinic.name} in ${clinic.town} publishes, with the source and the date it was checked.`;
  const { sub, meta } = clinicCardLines(clinic);
  return {
    title,
    description,
    ...socialMetadata({
      title,
      description,
      path: `${clinicHref(clinic)}/prices`,
      card: { title: clinic.name, sub: sub ?? 'Every published price', meta, kind: 'clinic' },
    }),
    robots: { index: true, follow: true },
  };
}

function pricePointCount(c: ClinicRecord): number {
  return (c.priceSummary.testAmount != null ? 1 : 0) + c.priceSummary.aidPricePoints;
}

export default async function PricesPage({ params }: { params: Promise<{ clinicId: string }> }) {
  const { clinicId } = await params;
  const clinic = getClinicByUrlId(decodeURIComponent(clinicId));
  if (!clinic) {
    const to = redirectForClinicId(decodeURIComponent(clinicId));
    if (to) permanentRedirect(to);
    notFound();
  }
  if (pricePointCount(clinic) < MIN_PRICE_ROWS_FOR_PRICE_PAGE) notFound();

  const stamp = clinic.checked.prices;

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href={clinicHref(clinic)}>{clinic.name}</Link>
        <span>/</span>
        <span>Prices</span>
      </nav>

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(clinicJsonLd(clinic, `${clinicHref(clinic)}/prices`)) }}
      />

      <div className="prose" style={{ maxWidth: '100%' }}>
        <h1>{clinic.name}: prices</h1>
        <p className="lede" style={{ marginBottom: 20 }}>
          Everything this clinic publishes, as it publishes it. We do not convert a pair price into a
          single-aid price, bundle aftercare in, or estimate what is missing.
        </p>

        <table className="prices">
          <thead>
            <tr>
              <th>What</th>
              <th>Price</th>
              <th>Basis</th>
              <th>As published</th>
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
                  {stamp ? (
                    <>
                      {shortDate(stamp.checkedAt)}
                      {stamp.sourceUrl && (
                        <>
                          {' · '}
                          <a href={stamp.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">source</a>
                        </>
                      )}
                    </>
                  ) : 'not recorded'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="note-box">
          <strong>What the checked date means.</strong> Someone opened the clinic&apos;s own page on
          that date and read the price from it. A price can change the next day, so confirm it with
          the clinic before you book. If it is wrong,{' '}
          <Link href={`/corrections?clinic=${clinic.locationId}`}>tell us</Link> and we will re-check.
        </div>

        <h2>What is not in this table</h2>
        <p>
          Model-by-model prices, aftercare terms, warranty length and battery inclusion are not
          recorded yet for this clinic. Where a clinic publishes only a package price, that is what
          appears above; where it does not state whether the price is for one aid or a pair, the basis
          says so.
        </p>

        <p style={{ marginTop: 24 }}>
          <Link href={clinicHref(clinic)}>Back to {clinic.name}</Link>
          {stamp && <> · Prices checked {formatDate(stamp.checkedAt)}</>}
        </p>
      </div>
    </div>
  );
}
