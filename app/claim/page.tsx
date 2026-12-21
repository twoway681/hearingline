import type { Metadata } from 'next';
import { getDataset } from '@/lib/dataset';
import { SITE } from '@/lib/format';
import { socialMetadata } from '@/lib/seo';
import { ContactActions } from '@/components/ContactActions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Claim your profile',
  robots: { index: false, follow: true },
  description: 'Claim a hearing clinic profile to correct its details. Free, and it does not change ranking.',
  ...socialMetadata({
    title: 'Claim your profile',
    description: 'Claim a hearing clinic profile to correct its details. Free, and it does not change ranking.',
    path: '/claim',
    card: { title: 'Claim your clinic profile', sub: 'Free, and it does not change ranking', kind: 'page' },
  }),
};

export default function ClaimPage() {
  const ds = getDataset();
  const subject = 'Claim a clinic profile';
  const body = `Clinic name:\nTown:\nYour name:\nYour role at the clinic:\nWork email:\n\nAnything that is wrong on the current record:\n`;

  return (
    <div className="wrap">
      <div className="prose">
        <h1>Claim your clinic profile</h1>
        <p className="lede">
          Claiming is free. It verifies that you work at the clinic, and it lets you keep the record
          correct yourself.
        </p>

        <h2>How it works</h2>
        <ol>
          <li>Find your clinic on the site and open its page.</li>
          <li>Send us the claim from your work email address, naming the clinic and your role.</li>
          <li>We confirm the clinic against the CQC register and the clinic&apos;s own site, then mark the profile claimed.</li>
          <li>From then on, corrections you send are applied with a new checked date, and the page shows that the clinic maintains its own record.</li>
        </ol>

        <ContactActions address={SITE.contactEmail} subject={subject} body={body} />
        <p className="small muted">
          {ds.stats.total.toLocaleString('en-GB')} clinics listed. The address is shown above so it
          works even if your phone has no mail app set up.
        </p>

        <h2>Before you claim</h2>
        <p>
          A profile can only be claimed by someone who works at that location. We do not accept claims
          from agencies on behalf of a clinic without confirmation from the clinic itself.
        </p>
      </div>
    </div>
  );
}
