import Link from 'next/link';
import type { Metadata } from 'next';
import { socialMetadata } from '@/lib/seo';
import { getDataset } from '@/lib/dataset';
import { formatDate } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  ...socialMetadata({
    title: 'How we check',
    description: 'What hearingline records, where each fact comes from, how often it is checked, and what we will not show.',
    path: '/how-we-check',
    card: { title: 'How we check', sub: 'Where every fact comes from', kind: 'page' },
  }),
  title: 'How we check',
  description: 'What hearingline records, where each fact comes from, how often it is checked, and what we will not show.',
};

export default function HowWeCheckPage() {
  const { stats, capabilities } = getDataset();
  return (
    <div className="wrap">
      <div className="prose">
        <h1>How we check</h1>
        <p className="lede">
          A directory is only worth reading if you can see where each fact came from. Every record
          here carries a source and a checked date, and where we have nothing, the record says so.
        </p>

        <h2>What we record, and from where</h2>
        <table>
          <thead>
            <tr><th>Fact</th><th>Source</th><th>How often</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>Name, address, phone, website</td>
              <td>The clinic&apos;s own website</td>
              <td>On collection, then on correction</td>
            </tr>
            <tr>
              <td>Hearing test and hearing aid prices</td>
              <td>The clinic&apos;s own price page</td>
              <td>Re-checked on a schedule; each price carries its own checked date</td>
            </tr>
            <tr>
              <td>NHS hearing care</td>
              <td>Where the clinic publishes an NHS page on its own site</td>
              <td>On collection; absence is recorded as &quot;not recorded&quot;, never as &quot;private only&quot;</td>
            </tr>
            <tr>
              <td>Postcode coordinates</td>
              <td>postcodes.io, built from Ordnance Survey and Royal Mail data (OGL)</td>
              <td>Snapshot at build</td>
            </tr>
            <tr>
              <td>CQC registration and rating</td>
              <td>CQC register (daily API)</td>
              <td>Not connected yet</td>
            </tr>
            <tr>
              <td>HCPC-registered dispensers</td>
              <td>HCPC register</td>
              <td>Not connected yet</td>
            </tr>
          </tbody>
        </table>

        <div className="note-box">
          <strong>Current state, in plain terms.</strong> This build runs on{' '}
          {stats.total.toLocaleString('en-GB')} records collected from clinic websites on 20 and 21
          December 2026, last checked {formatDate(stats.lastChecked)}. CQC and HCPC status, opening
          hours, step-free access and next-available appointments are not in the data yet, so those
          lines read &quot;not recorded&quot; rather than guessing. The CQC daily API and the NHS
          Directory of Healthcare Services API are the next data source, and the record interface is
          already built for them.
        </div>

        <h2>CQC registration</h2>
        <p>
          Most hearing clinics are not CQC registered, and that is the law rather than a gap in our
          data. Hearing needs assessments, and the supply and fitting of hearing aids, are exempt from
          CQC registration for adults when they are carried out by, or under the supervision of, a
          registered hearing aid dispenser.
        </p>
        <p>
          So we do not use CQC registration as a badge. We show it where a clinic has it - for
          microsuction, for diagnostics, for hospital care - and we do not treat its absence as a
          warning sign, because for most hearing clinics its absence is normal and lawful.
        </p>
        <p>
          The register that does bind an individual dispenser is the Health and Care Professions
          Council register, and where a clinic names its dispensers we check them there.
        </p>

        <h2>What a checked date means</h2>
        <p>
          It is the day someone opened the source and read the fact. It is not a promise that the
          clinic has not changed its price since. That is why every price links to its source: you can
          see the page we read.
        </p>
        <p>
          Checked dates are kept per field group, not per record, because prices, hours and regulator
          status go stale at different rates. A clinic&apos;s price checked in December and its CQC
          rating from March are two different facts with two different dates.
        </p>

        <h2>What we will not do</h2>
        <ul>
          <li><strong>No star ratings.</strong> Reviews in UK hearing care are thin, and since April 2025 publishing consumer reviews carries a legal duty under the Digital Markets, Competition and Consumers Act to take reasonable steps against fake reviews. We show none until there is a moderation process that meets that duty.</li>
          <li><strong>No paid positions.</strong> A clinic cannot buy a higher place. If we ever sell a clearly labelled sponsored slot, it will be marked as one on the card, on mobile too.</li>
          <li><strong>No invented facts.</strong> No estimated prices, no inferred opening hours, no &quot;likely NHS&quot;. Missing stays missing.</li>
          <li><strong>No stock photography and no decoration.</strong> The design is meant to carry trust through restraint, not badges.</li>
        </ul>

        <h2>How results are ordered</h2>
        <p>
          By how complete the record is, then by distance from your postcode, then by how recently the
          prices were checked. The rule is printed on the results page, not hidden. Where we hold no
          ranking data we would rather say so than invent a relevance score.
        </p>

        <h2>Gaps in this build</h2>
        <ul>
          {!capabilities.cqc && <li>No CQC registration or ratings yet.</li>}
          {!capabilities.availability && <li>No appointment availability, so &quot;available this week&quot; cannot be filtered.</li>}
          {!capabilities.stepFree && <li>No step-free access data.</li>}
          <li>No model-level prices for most clinics, so the brand and model comparison is thin.</li>
          <li>No opening hours, so a card cannot yet say &quot;open until 17:30&quot;.</li>
        </ul>
        <p>
          <Link href="/our-data">See exactly what the data holds and what it does not</Link>, or{' '}
          <Link href="/corrections">tell us about a mistake</Link>.
        </p>
      </div>
    </div>
  );
}
