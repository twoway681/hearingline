import Link from 'next/link';
import type { Metadata } from 'next';
import { socialMetadata } from '@/lib/seo';
import { getDataset } from '@/lib/dataset';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  ...socialMetadata({
    title: 'For clinics',
    description: 'Claim your profile, correct your details, and see what hearingline shows patients.',
    path: '/for-clinics',
    card: { title: 'For clinics', sub: 'Claim or correct your profile', kind: 'page' },
  }),
  title: 'For clinics',
  description: 'Claim your profile, correct your details, and see what hearingline shows patients.',
};

export default function ForClinicsPage() {
  const { stats } = getDataset();
  return (
    <div className="wrap">
      <div className="prose">
        <h1>For clinics</h1>
        <p className="lede">
          {stats.total.toLocaleString('en-GB')} UK hearing clinic locations are listed. Claiming yours
          is free, and it is the only way to correct what we show.
        </p>

        <h2>What we show</h2>
        <p>
          Your name, address, phone, website, the prices you publish yourself, whether your site offers
          NHS hearing care, and the date each fact was checked. We do not publish star ratings, and we
          do not publish anything we have not read on your own site.
        </p>

        <h2>What claiming gets you</h2>
        <ul>
          <li>A verified badge on your profile once we have confirmed you work there.</li>
          <li>The ability to correct your address, phone, opening hours and prices without waiting for us to notice.</li>
          <li>Your checked date moves to the day you confirm the details, which is the strongest freshness signal on the page.</li>
          <li>Later, an enquiry inbox so patient messages arrive with the record they came from.</li>
        </ul>
        <p>
          Claiming is free and it does not change your position in results. Position is decided by how
          complete the record is, then distance, then how recently it was checked. Nobody can buy a
          higher place.
        </p>

        <h2>What we will not do</h2>
        <ul>
          <li>We will not hide a published price because it is unflattering. If it is on your site, it can be in the table.</li>
          <li>We will not publish reviews without a moderation process that meets the CMA&apos;s fake-reviews guidance.</li>
          <li>We will not sell a ranking position and disguise it as relevance.</li>
        </ul>

        <h2>Claim or correct a profile</h2>
        <p>
          <Link href="/claim">Start a claim</Link>, or if something is simply wrong,{' '}
          <Link href="/corrections">send a correction</Link>. Both reach the same queue.
        </p>
      </div>
    </div>
  );
}
