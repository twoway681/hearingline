import Link from 'next/link';
import type { Metadata } from 'next';
import { getDataset } from '@/lib/dataset';
import { socialMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Every town and county page',
  description:
    'The full list of hearingline town and county pages, so every clinic page and every published price is two clicks from the homepage.',
  ...socialMetadata({
    title: 'Every town and county page',
    description:
      'The full list of hearingline town and county pages, so every clinic page and every published price is two clicks from the homepage.',
    path: '/all-pages',
    card: { title: 'Every town and county page', sub: 'The whole directory in one list', kind: 'page' },
  }),
  robots: { index: true, follow: true },
};

export default function AllPagesPage() {
  const ds = getDataset();
  const counties = [...ds.counties].sort((a, b) => a.county.localeCompare(b.county));
  const groups = counties.map((c) => ({
    county: c,
    towns: c.towns.filter((t) => t.hasHub).sort((a, b) => a.town.localeCompare(b.town)),
  }));
  const grouped = new Set(groups.flatMap((g) => g.towns.map((t) => t.slug)));
  const loose = ds.towns
    .filter((t) => t.hasHub && !grouped.has(t.slug))
    .sort((a, b) => a.town.localeCompare(b.town));
  const townPages = ds.towns.filter((t) => t.hasHub).length;

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/">UK</Link>
        <span>/</span>
        <span>All pages</span>
      </nav>

      <div className="profile">
        <div style={{ paddingBottom: 22, borderBottom: '1px solid var(--line)' }}>
          <h1>Every town and county page</h1>
          <p className="lede" style={{ marginTop: 10, fontSize: 16 }}>
            {townPages} town pages and {counties.length} county pages. Each town page lists its
            clinics with the prices they publish, so any clinic price in the directory is three links
            from here and two from the homepage.
          </p>
        </div>

        <section style={{ marginTop: 26 }}>
          {groups.map(({ county, towns }) => (
            <div
              key={county.slug}
              style={{ paddingBottom: 14, marginBottom: 14, borderBottom: '1px solid var(--line)' }}
            >
              <h2 style={{ fontSize: 16, marginBottom: 6 }}>
                <Link href={`/${county.slug}`} style={{ color: 'var(--accent)' }}>
                  {county.county}
                </Link>{' '}
                <span className="small muted" style={{ fontWeight: 400 }}>
                  {county.clinicCount} clinics
                </span>
              </h2>
              <p className="small" style={{ color: 'var(--ink-soft)', lineHeight: 1.7 }}>
                {towns.length === 0 ? (
                  <span className="muted">No town page here yet.</span>
                ) : (
                  towns.map((t, i) => (
                    <span key={t.slug}>
                      <Link href={`/hearing-tests/${t.slug}`}>{t.town}</Link>
                      {i < towns.length - 1 ? ' · ' : ''}
                    </span>
                  ))
                )}
              </p>
            </div>
          ))}

          {loose.length > 0 && (
            <div style={{ paddingBottom: 14, marginBottom: 14 }}>
              <h2 style={{ fontSize: 16, marginBottom: 6 }}>Towns without a county</h2>
              <p className="small" style={{ color: 'var(--ink-soft)', lineHeight: 1.7 }}>
                {loose.map((t, i) => (
                  <span key={t.slug}>
                    <Link href={`/hearing-tests/${t.slug}`}>{t.town}</Link>
                    {i < loose.length - 1 ? ' · ' : ''}
                  </span>
                ))}
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
