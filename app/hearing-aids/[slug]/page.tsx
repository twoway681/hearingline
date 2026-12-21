import Link from 'next/link';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getDataset } from '@/lib/dataset';
import { ResultCard } from '@/components/ResultCard';
import { money } from '@/lib/format';
import { socialMetadata } from '@/lib/seo';

export const dynamic = 'force-dynamic';

/**
 * Aid price guide: /hearing-aids/<brand>-<model>.
 * Only generated where 10 or more clinics price that model. With the interim
 * dataset no model reaches the threshold, so no page exists yet.
 */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const m = getDataset().aidModels.find((x) => x.slug === slug);
  if (!m) return { title: 'Not found' };
  const title = `${m.brand} ${m.model} prices`;
  return {
    title,
    ...socialMetadata({
      title,
      description: `What UK hearing clinics publish for the ${m.brand} ${m.model}, with the source and the date each price was checked.`,
      path: `/hearing-aids/${m.slug}`,
      card: { title: `${m.brand} ${m.model}`, sub: 'Prices published by UK clinics', kind: 'page' },
    }),
  };
}

export default async function AidModelPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const ds = getDataset();
  const model = ds.aidModels.find((m) => m.slug === slug);
  if (!model) notFound();

  const clinics = ds.clinics.filter((c) =>
    c.prices.some((p) => p.brand === model.brand && p.model === model.model),
  );
  const prices = clinics
    .flatMap((c) => c.prices.filter((p) => p.brand === model.brand && p.model === model.model).map((p) => p.amount))
    .sort((a, b) => a - b);

  return (
    <div className="wrap">
      <nav className="crumbs" aria-label="Breadcrumb">
        <Link href="/search">UK</Link>
        <span>/</span>
        <span>{model.brand} {model.model}</span>
      </nav>

      <div className="profile">
        <h1>{model.brand} {model.model} prices</h1>
        <p className="lede" style={{ marginTop: 10 }}>
          {clinics.length} clinics publish a price for this model
          {prices.length > 0 && (
            <>
              {prices[0] === prices[prices.length - 1]
                ? `, all at ${money(prices[0])}`
                : `, from ${money(prices[0])} to ${money(prices[prices.length - 1])}`}
            </>
          )}
          .
        </p>
        <p className="small muted" style={{ marginTop: 8, maxWidth: '62ch' }}>
          Each price is exactly what the clinic publishes. Where a clinic does not say whether the
          price is for one aid or a pair, we show the number and say the basis is not stated; we never
          convert it.
        </p>

        <ul className="results" style={{ marginTop: 22 }}>
          {clinics.map((c) => (
            <li key={c.locationId}>
              <ResultCard clinic={c} miles={null} />
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
