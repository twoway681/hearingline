import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getCounty } from '@/lib/dataset';
import { socialMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: Promise<{ county: string }> }): Promise<Metadata> {
  const { county } = await params;
  const c = getCounty(county);
  if (!c) return { title: 'Not found' };
  const title = `Hearing aid prices and hearing clinics in ${c.county}`;
  const description = `Every town in ${c.county} with hearing clinics to compare, the prices they publish, and the date each price was checked.`;
  const priced = c.towns.flatMap((t) => t.clinics).filter((x) => x.priceSummary.fromPair != null);
  const sub = priced.length
    ? `${priced.length} clinics publish a pair price`
    : `${c.clinicCount} clinics across ${c.towns.length} towns`;
  return {
    title,
    description,
    ...socialMetadata({
      title,
      description,
      path: `/${c.slug}`,
      card: { title: `Hearing clinics in ${c.county}`, sub, kind: 'page' },
    }),
    robots: { index: true, follow: true },
  };
}

export default async function CountyPage({ params }: { params: Promise<{ county: string }> }) {
  const { county } = await params;
  const c = getCounty(county);
  if (!c) notFound();

  const hubs = c.towns.filter((t) => t.hasHub).sort((a, b) => b.clinics.length - a.clinics.length);
  const otherTowns = c.towns.filter((t) => !t.hasHub).sort((a, b) => b.clinics.length - a.clinics.length);
  const withPrices = c.towns.reduce(
    (n, t) => n + t.clinics.filter((x) => x.priceSummary.aidPricePoints > 0).length,
    0,
  );

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/search">UK</Link>
        <span>/</span>
        <span>{c.county}</span>
      </nav>

      <div className="profile">
        <div style={{ paddingBottom: 22, borderBottom: '1px solid var(--line)' }}>
          <h1>Hearing clinics in {c.county}</h1>
          <p className="lede" style={{ marginTop: 10, fontSize: 16 }}>
            {c.clinicCount} clinic locations across {c.towns.length} towns. {withPrices} publish hearing
            aid prices.
          </p>
        </div>

        <section className="panel">
          <h2>Towns with three or more clinics</h2>
          {hubs.length === 0 ? (
            <p className="small muted">No town here has three clinics yet, so there is no town page to compare.</p>
          ) : (
            <div className="town-grid">
              {hubs.map((t) => (
                <Link key={t.slug} href={`/hearing-tests/${t.slug}`}>
                  <span>{t.town}</span>
                  <span>{t.clinics.length}</span>
                </Link>
              ))}
            </div>
          )}
        </section>

        {otherTowns.length > 0 && (
          <section className="panel">
            <h2>Other towns</h2>
            <p className="small muted" style={{ marginBottom: 12 }}>
              Fewer than three clinics, so no town page. The clinics are still in search.
            </p>
            <div className="town-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
              {otherTowns.map((t) => (
                <Link key={t.slug} href={`/search?q=${encodeURIComponent(t.town)}`}>
                  <span>{t.town}</span>
                  <span>{t.clinics.length}</span>
                </Link>
              ))}
            </div>
          </section>
        )}

        <p className="small" style={{ marginTop: 24 }}>
          <Link href="/search" style={{ color: 'var(--accent)' }}>Search every clinic in the UK</Link>
          {' · '}
          <Link href="/our-data" style={{ color: 'var(--accent)' }}>Where this data comes from</Link>
        </p>
      </div>
    </div>
  );
}
