import Link from 'next/link';
import type { ClinicRecord } from '@/lib/types';
import { isVerifiedRegistration } from '@/lib/types';
import {
  clinicHref,
  distanceLabel,
  formatPostcode,
  pricePageHref,
  priceLine,
  shortDate,
} from '@/lib/format';
import { MIN_PRICE_ROWS_FOR_PRICE_PAGE } from '@/lib/dataset';

function pricePointCount(c: ClinicRecord): number {
  const p = c.priceSummary;
  return (p.testAmount != null ? 1 : 0) + p.aidPricePoints;
}

export function ResultCard({ clinic, miles }: { clinic: ClinicRecord; miles: number | null }) {
  const href = clinicHref(clinic);
  const hasPricePage = pricePointCount(clinic) >= MIN_PRICE_ROWS_FOR_PRICE_PAGE;
  const checked = clinic.checked.prices ?? clinic.checked.contact;
  const unchecked = clinic.priceCheck === 'unchecked';
  const where = [distanceLabel(miles), clinic.town, formatPostcode(clinic.postcode)]
    .filter(Boolean)
    .join(' · ');

  const verified = isVerifiedRegistration(clinic.regulator);
  const missing: string[] = [];
  if (!clinic.nextAppointment) missing.push('hours');
  if (clinic.nhs.available !== true) missing.push('NHS');

  return (
    <article className="card">
      <div className="card-main">
        <div className="card-title">
          <h3><Link href={href}>{clinic.name}</Link></h3>
          {clinic.organisation.group !== 'Independent' && (
            <span className="group-tag">{clinic.organisation.group}</span>
          )}
        </div>
        <p className="card-where">{where}</p>

        <p className="card-price">{priceLine(clinic)}</p>

        {clinic.nextAppointment && (
          <p className="card-line">
            <span className="label">Next appointment:</span> {shortDate(clinic.nextAppointment)}
          </p>
        )}
        {clinic.nhs.available === true && (
          <p className="card-line">
            <span className="label">NHS:</span> NHS hearing aids available
          </p>
        )}
        {verified && (
          <p className="card-line">
            <span className="label">Regulator:</span> CQC registered
            {clinic.regulator.rating ? `, rated ${clinic.regulator.rating}` : ''}
            {clinic.regulator.ratingDate ? ` (${shortDate(clinic.regulator.ratingDate)})` : ''}
            {clinic.regulator.hcpcDispensers != null ? ` · HCPC dispensers: ${clinic.regulator.hcpcDispensers}` : ''}
          </p>
        )}
        {missing.length > 0 && (
          <p className="card-reg">
            Not recorded yet: {missing.join(' · ')}. <Link href="/our-data">Why</Link>
          </p>
        )}

        <ul className="pills">
          {clinic.services.includes('hearing-test') && <li className="pill">Hearing test</li>}
          {clinic.priceSummary.testIsFree && <li className="pill">Free test</li>}
          {clinic.services.includes('hearing-aids') && <li className="pill">Hearing aids</li>}
          {clinic.nhs.available === true && <li className="pill pill-nhs">NHS</li>}
          {clinic.priceSummary.completeSet && <li className="pill">Full price list</li>}
        </ul>

        {unchecked ? (
          <p className="provenance">
            <span>Added from {clinic.provenance.dataset ?? 'open data'}</span>
            <span className="sep">·</span>
            <Link href="/our-data">What this means</Link>
          </p>
        ) : checked ? (
          <p className="provenance">
            <span>
              {checked.publisher.startsWith('open data')
                ? `Prices from open data, imported ${shortDate(checked.checkedAt)}`
                : `${clinic.checked.prices || clinic.priceCheck === 'none' ? 'Prices' : 'Details'} checked ${shortDate(checked.checkedAt)}`}
            </span>
            <span className="sep">·</span>
            {checked.sourceUrl ? (
              <a href={checked.sourceUrl} target="_blank" rel="noopener noreferrer nofollow">
                Source: {checked.publisher}
              </a>
            ) : (
              <span>Source: {checked.publisher}</span>
            )}
          </p>
        ) : null}
      </div>

      <div className="card-actions">
        <Link className="btn" href={hasPricePage ? pricePageHref(clinic) : href}>
          See prices
        </Link>
        {clinic.phone ? (
          <a className="btn-ghost" href={`tel:${clinic.phone.replace(/[^+\d]/g, '')}`}>Call {clinic.phone}</a>
        ) : (
          <Link className="btn-ghost" href={href}>View clinic</Link>
        )}
      </div>
    </article>
  );
}
