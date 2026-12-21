import Link from 'next/link';
import { getDataset } from '@/lib/dataset';
import { SearchForm } from '@/components/SearchForm';
import { formatDate } from '@/lib/format';
import { socialMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata = {
  ...socialMetadata({
    title: 'hearingline: UK hearing clinics, with their prices in the open',
    description:
      'A UK directory of hearing clinics that shows what each clinic publishes: hearing test and hearing aid prices, what was checked, and when.',
    path: '',
    card: {
      title: 'Hearing tests and hearing aid prices, in the open',
      sub: 'Every price checked, dated and sourced',
      kind: 'page',
    },
  }),
};

export default function HomePage() {
  const ds = getDataset();
  const { stats } = ds;
  // Towns with the most complete price sets come first and are linked straight
  // from here, so the pages with the most to say are one click from the front
  // door. Everything else is two clicks away, through its county.
  const pricedTowns = ds.towns
    .filter((t) => t.hasHub)
    .map((t) => ({ t, complete: t.clinics.filter((c) => c.priceCheck === 'complete').length }))
    .filter((x) => x.complete > 0)
    .sort(
      (a, b) =>
        b.complete - a.complete || b.t.clinics.length - a.t.clinics.length || a.t.town.localeCompare(b.t.town),
    )
    .slice(0, 40);
  const counties = [...ds.counties].sort(
    (a, b) => b.clinicCount - a.clinicCount || a.county.localeCompare(b.county),
  );

  return (
    <>
      <section className="hero">
        <div className="wrap">
          <h1>Find a hearing clinic that publishes its prices.</h1>
          <p className="lede">
            Most UK clinics will not tell you what a hearing aid costs until you are sitting in the
            room. This directory records the prices clinics publish themselves, stamps each one with
            the date it was checked, and links to where it came from. Where nobody has read a clinic's
            prices yet, the card says that instead of pretending the clinic publishes nothing.
          </p>

          <SearchForm />

          <div className="chips">
            <Link className="chip" href="/search?service=free-test">Free hearing tests</Link>
            <Link className="chip" href="/search?service=nhs">NHS hearing aids</Link>
            <Link className="chip" href="/search?band=under-1000">Under £1,000 a pair</Link>
            <Link className="chip" href="/search?prices=1">Prices published</Link>
            <Link className="chip" href="/search?service=hearing-aids">Hearing aids</Link>
          </div>

          <div className="hero-stats">
            <div>
              <strong className="num">{stats.total.toLocaleString('en-GB')}</strong>
              <span>clinic locations</span>
            </div>
            <div>
              <strong className="num">{stats.completeSets.toLocaleString('en-GB')}</strong>
              <span>with a complete price set</span>
            </div>
            <div>
              <strong className="num">{stats.checkedRecords.toLocaleString('en-GB')}</strong>
              <span>with prices checked</span>
            </div>
            <div>
              <strong className="num">{stats.unchecked.toLocaleString('en-GB')}</strong>
              <span>not checked yet</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <h2>What this directory records, and what it refuses to invent</h2>
            <Link className="small" href="/how-we-check">How we check</Link>
          </div>
          <div className="grid-3">
            <div className="fact">
              <h3>Prices with a date and a source</h3>
              <p>
                Every price carries the clinic page it came from and the day it was checked. Where a
                clinic publishes no price, the record says so rather than showing an estimate.
              </p>
            </div>
            <div className="fact">
              <h3>Regulator status before reviews</h3>
              <p>
                In hearing care the question is whether the person testing you is allowed to. CQC and
                HCPC registration matter more than stars, so they come first here. No star ratings at
                launch.
              </p>
            </div>
            <div className="fact">
              <h3>No paid positions</h3>
              <p>
                Clinics cannot buy a higher place in results. Ordering is by how complete a record
                is, then distance, then how recently it was checked. The rule is on every results
                page.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <h2>Towns with the most complete price sets</h2>
            <Link className="small" href="/all-pages">Every page</Link>
          </div>
          <div className="town-grid">
            {pricedTowns.map(({ t, complete }) => (
              <Link key={t.slug} href={`/hearing-tests/${t.slug}`}>
                <span className="name">{t.town}</span>
                <span>
                  {complete} of {t.clinics.length} with a full set
                </span>
              </Link>
            ))}
          </div>
          <p className="small muted" style={{ marginTop: 16 }}>
            Town pages exist only where at least three clinics are listed. These are the towns where
            the most of those clinics publish a complete set of prices, entry aid through to premium.
            Every other town is one click further, through its county below or the full list of pages.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <h2>Every other town, by county</h2>
            <Link className="small" href="/all-pages">All towns and counties</Link>
          </div>
          <div className="town-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
            {counties.map((c) => (
              <Link key={c.slug} href={`/${c.slug}`}>
                <span className="name">{c.county}</span>
                <span>{c.clinicCount} clinics</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="wrap">
          <div className="section-head">
            <h2>For clinics</h2>
          </div>
          <p className="lede" style={{ fontSize: 15.5 }}>
            Claim your profile to correct your address, hours and prices. Claiming is free and does
            not change where you appear in results.{' '}
            <Link href="/for-clinics" style={{ color: 'var(--accent)' }}>What claiming gets you</Link>.
          </p>
        </div>
      </section>
    </>
  );
}
