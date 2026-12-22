import Link from 'next/link';
import type { Metadata } from 'next';
import { socialMetadata } from '@/lib/seo';
import { getDataset } from '@/lib/dataset';
import { formatDate } from '@/lib/format';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  ...socialMetadata({
    title: 'Our data',
    description: 'Where hearingline data comes from, what it covers, what it does not, and how it is licensed.',
    path: '/our-data',
    card: { title: 'Our data', sub: 'What we hold, and what we do not', kind: 'page' },
  }),
  title: 'Our data',
  description: 'Where hearingline data comes from, what it covers, what it does not, and how it is licensed.',
};

export default function OurDataPage() {
  const ds = getDataset();
  const { stats } = ds;
  const noCoords = stats.total - stats.withCoordinates;
  const noPostcode = ds.clinics.filter((c) => !c.postcode).length;
  const unstated = ds.clinics.filter((c) => c.priceSummary.unstatedBasis.length > 0).length;
  const noPrices = ds.clinics.filter((c) => c.priceSummary.aidPricePoints === 0 && c.priceSummary.testAmount == null).length;

  return (
    <div className="wrap">
      <div className="prose">
        <h1>Our data</h1>
        <p className="lede">
          What this directory holds today, where it came from, and where it stops. Written so you can
          decide how much to trust a number before you spend money on it.
        </p>

        <h2>Coverage</h2>
        <table>
          <tbody>
            <tr><th>Clinic locations</th><td className="num">{stats.total.toLocaleString('en-GB')}</td></tr>
            <tr><th>With coordinates</th><td className="num">{stats.withCoordinates.toLocaleString('en-GB')}</td></tr>
            <tr><th>With any published price</th><td className="num">{stats.withPrices.toLocaleString('en-GB')}</td></tr>
            <tr><th>With a complete price set (entry and premium aid prices)</th><td className="num">{stats.completeSets.toLocaleString('en-GB')}</td></tr>
            <tr><th>Checked, no complete set (some prices, or none)</th><td className="num">{(stats.partialPrices + stats.checkedNoPrices).toLocaleString('en-GB')}</td></tr>
            <tr><th>Checked, some prices but no complete set</th><td className="num">{stats.partialPrices.toLocaleString('en-GB')}</td></tr>
            <tr><th>Checked, and the clinic publishes no price</th><td className="num">{stats.checkedNoPrices.toLocaleString('en-GB')}</td></tr>
            <tr><th>Not checked yet</th><td className="num">{stats.unchecked.toLocaleString('en-GB')}</td></tr>
            <tr><th>Where the clinic publishes NHS hearing care</th><td className="num">{stats.withNhs.toLocaleString('en-GB')}</td></tr>
            <tr><th>Towns with three or more clinics</th><td className="num">{stats.townHubs.toLocaleString('en-GB')}</td></tr>
            <tr><th>Counties and districts</th><td className="num">{stats.counties.toLocaleString('en-GB')}</td></tr>
            <tr><th>Snapshot</th><td>{formatDate(stats.snapshot)}</td></tr>
            <tr><th>Oldest checked fact</th><td>20 December 2026</td></tr>
          </tbody>
        </table>

        <h2>Price status, in full</h2>
        <p>
          Four states, and the difference between the last two is the one that matters: a clinic whose
          prices we have read and found unpublished is not the same as a clinic nobody has looked at.
        </p>
        <table>
          <thead>
            <tr><th>State</th><th>Records</th><th>What the card says</th></tr>
          </thead>
          <tbody>
            <tr>
              <td>Complete price set: hearing test, entry aid and premium aid all published</td>
              <td className="num">{stats.completeSets.toLocaleString('en-GB')}</td>
              <td>The prices, with the date checked and a link to the source</td>
            </tr>
            <tr>
              <td>Some prices, not a complete set</td>
              <td className="num">{stats.partialPrices.toLocaleString('en-GB')}</td>
              <td>Whatever the clinic publishes, with the date checked</td>
            </tr>
            <tr>
              <td>Checked, and no price published</td>
              <td className="num">{stats.checkedNoPrices.toLocaleString('en-GB')}</td>
              <td>&quot;No prices published&quot;, with the date we looked</td>
            </tr>
            <tr>
              <td>Not checked yet (open-data imports, and sites that did not load when read)</td>
              <td className="num">{stats.unchecked.toLocaleString('en-GB')}</td>
              <td>&quot;Prices not checked yet&quot;, with where the record came from</td>
            </tr>
          </tbody>
        </table>

        <h2>Where it comes from</h2>
        <ul>
          <li><strong>Clinic websites</strong> (interim source, {stats.total.toLocaleString('en-GB')} records). Name, address, phone, hearing test price, entry and premium hearing aid prices. Each record keeps the URLs it was read from, and each price shows the date it was read.</li>
          <li><strong>Chain price lists</strong>. Where a clinic is a branch of a chain that publishes one national price list, the branch carries that list and says so on the page. The price is the chain&apos;s, not a figure the branch set, and the source link goes to the chain&apos;s price page.</li>
          <li><strong>Open data</strong> ({stats.unchecked.toLocaleString('en-GB')} records imported, mostly from Foursquare OS Places, Overture and its upstream providers Microsoft, BrightQuery, Uberall and Meta, under the CDLA-Permissive-2.0 and Apache-2.0 licences). These give the name, address, phone, website and coordinates. They carry no prices, because nobody has read the clinic&apos;s own page yet, and the card says so rather than calling the clinic price-less.</li>
          <li><strong>postcodes.io</strong> (Open Government Licence) for postcode coordinates where the open-data record has none, so distances are ours rather than Google&apos;s.</li>
          <li><strong>CQC</strong> (planned, daily API under OGL): every registered location, registration start and end dates, regulated activities, ratings. Not yet connected.</li>
          <li><strong>NHS England Directory of Healthcare Services API</strong> (planned): NHS organisations and service listings. Not yet connected.</li>
          <li><strong>HCPC register</strong> (read 21 December 2026): the registration numbers held by named dispensers at ten London postcodes. Shown only on those clinic pages, as a name, a registration number and the date the register data was valid. No page says a clinic is verified or unverified.</li>
        </ul>
        <p>
          We do not use Google Maps content. Place identifiers may be cached, but coordinates, names and
          addresses from Maps may not be stored and reused, so the 4,298 Maps rows collected during
          research stay out of this dataset.
        </p>

        <h2>What is missing</h2>
        <ul>
          <li>No CQC registration, rating or rating date on any record.</li>
          <li>No HCPC registration checks on any practitioner, and no practitioner records at all.</li>
          <li>No opening hours, so no &quot;open now&quot; and no evening or weekend filter.</li>
          <li>No step-free access, parking or other access facts.</li>
          <li>No appointment availability, so &quot;available this week&quot; cannot be offered.</li>
          <li>No model-level prices for the overwhelming majority of clinics, so brand and model pages cannot meet their ten-clinic threshold yet.</li>
          <li>{noPrices.toLocaleString('en-GB')} records publish no price we could find. They appear in results with &quot;No prices published&quot;.</li>
          <li>{noCoords.toLocaleString('en-GB')} records have no usable coordinates, so they cannot appear in a radius search.</li>
          <li>{noPostcode.toLocaleString('en-GB')} records have no postcode at all.</li>
          <li>{unstated.toLocaleString('en-GB')} records publish a price without saying whether it is for one aid or a pair. Those are shown as published and never converted.</li>
        </ul>

        <h2>Known defects in the interim data</h2>
        <ul>
          <li>Street addresses are missing for some records where the source page gave only a town and postcode; those records fall back to town plus postcode.</li>
          <li>Some long multi-site addresses could not be verified against the row&apos;s own postcode.</li>
          <li>Around 1,200 records read during the 20-21 December collection carry no separate date for their price check, so their price line shows no date. The date is recorded for every record read since.</li>
          <li>Duplicate businesses were merged where the same location appeared under two names; the merged names are kept in the record&apos;s source trail.</li>
          <li>Brand and model names are only present where a clinic printed them next to a price. Absence of a brand does not mean the clinic does not stock it.</li>
        </ul>

        <h2>Licensing and attribution</h2>
        <p>
          Contains public sector information licensed under the Open Government Licence v3.0. CQC data,
          when connected, is published under the OGL and will be acknowledged on every page that uses
          it. postcodes.io coordinates derive from Ordnance Survey and Royal Mail data under the OGL.
        </p>

        <h2>Corrections</h2>
        <p>
          If a price, address or phone number is wrong, <Link href="/corrections">tell us</Link>. We
          re-check against the clinic&apos;s own page and correct the record with a new checked date,
          rather than quietly editing it.
        </p>
      </div>
    </div>
  );
}
