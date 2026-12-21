import Link from 'next/link';
import type { Metadata } from 'next';
import { getDataset } from '@/lib/dataset';
import { SITE, clinicHref, formatDate } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Corrections',
  description: 'How to report a wrong price, address or phone number, and what we do about it.',
};

export default async function CorrectionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const id = typeof sp.clinic === 'string' ? sp.clinic : '';
  const clinic = id ? getDataset().byId.get(id) : undefined;
  const subject = clinic ? `Correction: ${clinic.name} (${clinic.locationId})` : 'Correction';
  const body = clinic
    ? `Clinic: ${clinic.name}, ${clinic.town}\nPage: https://hearingline.uk${clinicHref(clinic)}\n\nWhat is wrong:\n\nWhat it should say:\n\nA page that shows the correct information:\n`
    : `Clinic name and town:\nPage (if you have it):\n\nWhat is wrong:\n\nWhat it should say:\n\nA page that shows the correct information:\n`;
  const mailto = `mailto:${SITE.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return (
    <div className="wrap">
      <div className="prose">
        <h1>Corrections</h1>
        <p className="lede">
          Every fact here was read from a clinic&apos;s own page on a date we record. If we read it
          wrong, or it has changed since, tell us and we will re-check it.
        </p>

        {clinic && (
          <div className="note-box">
            <strong>Reporting on:</strong> {clinic.name}, {clinic.town}
            {clinic.postcode ? `, ${clinic.postcode}` : ''} ·{' '}
            <Link href={clinicHref(clinic)}>view the record</Link>
          </div>
        )}

        <h2>What to send</h2>
        <p>
          The clinic name and town, what is wrong, and what it should say. A link to the page that
          shows the correct information saves a round trip. If you work at the clinic, say so and use
          your work email address.
        </p>

        <p>
          <a className="btn" href={mailto}>Email a correction</a>
        </p>
        <p className="small muted">
          Or write to <a href={`mailto:${SITE.contactEmail}`}>{SITE.contactEmail}</a>. Include the
          clinic page URL if you have it.
        </p>

        <h2>What happens next</h2>
        <ul>
          <li>We check the claim against the clinic&apos;s own page, not against a directory or an aggregator.</li>
          <li>If it is right, the record changes and the checked date moves to the day we confirmed it. We do not edit silently: the new date is the visible record of the change.</li>
          <li>We aim to resolve corrections within two working days. Where a fact cannot be verified, the record keeps what it had and says it is unverified.</li>
          <li>If a clinic has closed, we take the CQC registration end date as the trigger and the page becomes a closed-clinic page pointing at the nearest open clinics, rather than staying live as if nothing changed.</li>
        </ul>

        <h2>Removals</h2>
        <p>
          We list businesses that are open to the public and registered or trading at an address. We do
          not remove a clinic because it dislikes its price being public. We will correct facts, and we
          will remove a record that is not a real clinic location or that we cannot verify at all.
        </p>
        <p className="small muted">Data snapshot {formatDate(getDataset().stats.snapshot)}.</p>
      </div>
    </div>
  );
}
