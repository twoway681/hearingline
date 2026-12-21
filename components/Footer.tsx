import Link from 'next/link';
import { SITE, formatDate } from '@/lib/format';
import { getDataset } from '@/lib/dataset';

export function Footer() {
  const { stats } = getDataset();
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div>
          <p style={{ fontWeight: 650, letterSpacing: '-0.02em', fontSize: 16, marginBottom: 8 }}>
            hearing<span style={{ color: 'var(--accent)' }}>line</span>
          </p>
          <p style={{ color: 'var(--ink-soft)', maxWidth: '34ch' }}>
            A directory of UK hearing clinics that shows what each one publishes: prices, what was
            checked, and when.
          </p>
        </div>
        <div>
          <h3>Directory</h3>
          <ul>
            <li><Link href="/search">Find a clinic</Link></li>
            <li><Link href="/search?service=hearing-test">Hearing tests</Link></li>
            <li><Link href="/search?prices=1">Clinics with published prices</Link></li>
            <li><Link href="/hearing-aid-prices">What the chains charge</Link></li>
            <li><Link href="/for-clinics">For clinics</Link></li>
            <li><Link href="/claim">Claim your profile</Link></li>
          </ul>
        </div>
        <div>
          <h3>How this works</h3>
          <ul>
            <li><Link href="/how-we-check">How we check</Link></li>
            <li><Link href="/our-data">Our data and its gaps</Link></li>
            <li><Link href="/corrections">Corrections</Link></li>
            <li><Link href="/all-pages">All town and county pages</Link></li>
          </ul>
        </div>
        <p className="legal">
          {stats.total.toLocaleString('en-GB')} clinic locations. Prices have been checked at{' '}
          {stats.checkedRecords.toLocaleString('en-GB')} of them, most recently{' '}
          {formatDate(stats.lastChecked)}; at the other {stats.unchecked.toLocaleString('en-GB')} nobody
          has read the prices yet, and those cards say so. Clinic details and prices are as published by
          the clinic; confirm the price before you book. Corrections:{' '}
          <span className="footer-address">{SITE.contactEmail}</span> (
          <Link href="/corrections">send one here</Link>). Contains public sector
          information licensed under the Open Government Licence v3.0, and open-data records from
          Foursquare OS Places, Overture and their upstream providers under their own licences.
        </p>
      </div>
    </footer>
  );
}
