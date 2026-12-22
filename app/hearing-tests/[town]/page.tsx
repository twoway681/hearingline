import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound, permanentRedirect } from 'next/navigation';
import { getDataset, getTown } from '@/lib/dataset';
import { ResultCard } from '@/components/ResultCard';
import { money } from '@/lib/format';
import { faqJsonLd, socialMetadata, townCardLines, townJsonLd } from '@/lib/seo';
import { townFaq, townHasFaq } from '@/lib/faq';
import { chainsInTown } from '@/lib/chains';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ town: string }> }): Promise<Metadata> {
  const { town } = await params;
  const t = getTown(town);
  if (!t || !t.hasHub) return { title: 'Town not found' };
  const title = `Hearing aid and hearing test prices in ${t.town}`;
  const description = `Hearing clinics in ${t.town}: the prices each one publishes, which offer free hearing tests, which offer NHS hearing aids, and the date every price was checked.`;
  const { sub, meta } = townCardLines(t);
  return {
    title,
    description,
    ...socialMetadata({
      title,
      description,
      path: `/hearing-tests/${t.slug}`,
      card: { title: `Hearing tests in ${t.town}`, sub, meta, kind: 'town' },
    }),
    robots: { index: true, follow: true },
  };
}

export default async function TownPage({ params }: { params: Promise<{ town: string }> }) {
  const { town } = await params;
  const t = getTown(town);
  if (!t) {
    // A town whose slug used to carry a "-uk" suffix (a spelling variant of the
    // same town was held as a second town) keeps working: send it to the one page.
    const merged = getTown(town.replace(/-uk$/, ''));
    if (merged) permanentRedirect(`/hearing-tests/${merged.slug}`);
    notFound();
  }

  const ds = getDataset();

  // A town that drops below the three-clinic threshold keeps its URL working:
  // send the reader to its county page rather than a 404. A town with no county
  // in the record falls back to a search for its name.
  if (!t.hasHub) {
    const county = t.county ? ds.counties.find((c) => c.county === t.county) : undefined;
    permanentRedirect(county ? `/${county.slug}` : `/search?q=${encodeURIComponent(t.town)}`);
  }
  const withPrices = t.clinics.filter((c) => c.priceSummary.fromPair != null);
  const cheapest = withPrices.length
    ? Math.min(...withPrices.map((c) => c.priceSummary.fromPair!))
    : null;
  const freeTests = t.clinics.filter((c) => c.priceSummary.testIsFree).length;
  const nhs = t.clinics.filter((c) => c.nhs.available === true).length;
  // The FAQ block is built from this town's own records, and only where there is
  // enough priced data to answer without guessing. Every answer carries the date.
  const hasFaq = townHasFaq(t);
  const faq = hasFaq ? townFaq(t) : [];
  const chainsHere = chainsInTown(t.clinics);

  const nearbyTowns = t.county
    ? ds.towns
        .filter((x) => x.hasHub && x.county === t.county && x.slug !== t.slug)
        .sort((a, b) => b.clinics.length - a.clinics.length)
        .slice(0, 6)
    : [];

  return (
    <div className="wrap">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(townJsonLd(t, `/hearing-tests/${t.slug}`)) }}
      />
      {hasFaq && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(faqJsonLd(faq, `/hearing-tests/${t.slug}`)),
          }}
        />
      )}
      <nav className="crumbs" aria-label="Breadcrumb">
        {t.county && t.county !== t.town && (
          <>
            <Link href={`/${ds.counties.find((c) => c.county === t.county)?.slug ?? 'search'}`}>{t.county}</Link>
            <span>/</span>
          </>
        )}
        <span>{t.town}</span>
      </nav>

      <div className="profile">
        <div style={{ paddingBottom: 22, borderBottom: '1px solid var(--line)' }}>
          <h1>{`Hearing tests in ${t.town}`}</h1>
          <p className="lede" style={{ marginTop: 10, fontSize: 16 }}>
            {t.clinics.length} clinics listed
            {withPrices.length > 0 && <> · {withPrices.length} publish a pair price{cheapest != null && <>, from {money(cheapest)}</>}</>}
            {freeTests > 0 && <> · {freeTests} advertise a free test</>}
            {nhs > 0 && <> · {nhs} offer NHS hearing aids</>}.
          </p>
          <p className="small muted" style={{ marginTop: 8 }}>
            Ordered by how complete the record is, then how recently the prices were checked. Clinics
            cannot pay for a position.{' '}
            <Link href={`/search?postcode=${encodeURIComponent(t.clinics[0]?.postcode ?? '')}&radius=5`} style={{ color: 'var(--accent)' }}>
              Search this area with a radius
            </Link>
          </p>
        </div>

        <ul className="results" style={{ marginTop: 22 }}>
          {t.clinics.map((c) => (
            <li key={c.locationId}>
              <ResultCard clinic={c} miles={null} />
            </li>
          ))}
        </ul>

        {hasFaq && faq.length > 0 && (
          <section className="panel" style={{ marginTop: 28 }}>
            <h2>Hearing test and hearing aid prices in {t.town}</h2>
            <dl className="faq">
              {faq.map((item) => (
                <div key={item.q}>
                  <dt>{item.q}</dt>
                  <dd>
                    {item.a}
                    {item.q.startsWith('Which hearing aid chains') && chainsHere.length > 0 && (
                      <div className="chips" style={{ marginTop: 8 }}>
                        {chainsHere.map((c) => (
                          <Link key={c.def.slug} className="chip" href={`/hearing-aid-prices/${c.def.slug}`}>
                            What {c.def.short} charges
                          </Link>
                        ))}
                      </div>
                    )}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        )}

        {nearbyTowns.length > 0 && (
          <section className="panel" style={{ marginTop: 28 }}>
            <h2>Other towns in {t.county}</h2>
            <div className="town-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              {nearbyTowns.map((x) => (
                <Link key={x.slug} href={`/hearing-tests/${x.slug}`}>
                  <span>{x.town}</span>
                  <span>{x.clinics.length}</span>
                </Link>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
