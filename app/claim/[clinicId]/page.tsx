import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getClinicByUrlId } from '@/lib/dataset';
import { SITE, clinicHref, formatPostcode } from '@/lib/format';
import { ContactActions } from '@/components/ContactActions';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ clinicId: string }> }): Promise<Metadata> {
  const { clinicId } = await params;
  const clinic = getClinicByUrlId(decodeURIComponent(clinicId));
  if (!clinic) return { title: 'Not found' };
  return { title: `Claim ${clinic.name}`, robots: { index: false, follow: true } };
}

export default async function ClaimClinicPage({ params }: { params: Promise<{ clinicId: string }> }) {
  const { clinicId } = await params;
  const clinic = getClinicByUrlId(decodeURIComponent(clinicId));
  if (!clinic) notFound();

  const subject = `Claim: ${clinic.name} (${clinic.locationId})`;
  const body = `Clinic: ${clinic.name}\nLocation id: ${clinic.locationId}\nTown: ${clinic.town}\nPage: {{ORIGIN}}${clinicHref(clinic)}\n\nYour name:\nYour role at the clinic:\nWork email:\n\nDetails that are wrong or missing (address, phone, hours, prices, NHS availability):\n`;

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href={clinicHref(clinic)}>{clinic.name}</Link>
        <span>/</span>
        <span>Claim</span>
      </nav>

      <div className="prose">
        <h1>Claim {clinic.name}</h1>
        <p className="lede">
          {clinic.addressLines.join(', ') || clinic.town}
          {clinic.postcode ? `, ${formatPostcode(clinic.postcode)}` : ''} · location id{' '}
          <code>{clinic.locationId}</code>
        </p>

        <div className="note-box">
          Claiming is free and does not change your position in results. It marks the profile as
          maintained by the clinic and lets you correct the record directly.
        </div>

        <h2>Send the claim</h2>
        <p>
          Use your work email address so we can confirm you work at this location. We check the clinic
          against the CQC register and its own website before marking it claimed.
        </p>
        <ContactActions address={SITE.contactEmail} subject={subject} body={body} />
        <p className="small muted">
          The message is pre-filled with the clinic name, location id and page URL, so you only need to
          add your name, role and email.
        </p>

        <h2>What we will change</h2>
        <p>
          Anything you can show on your own site: address, phone, opening hours, prices, NHS
          availability. Each change moves the checked date on that fact, which is visible to patients.
        </p>
        <p>
          <Link href={clinicHref(clinic)}>Back to the clinic page</Link>
        </p>
      </div>
    </div>
  );
}
