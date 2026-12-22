import { getDataset, MIN_PRICE_ROWS_FOR_PRICE_PAGE } from '@/lib/dataset';
import { clinicHref, siteUrl } from '@/lib/format';
import { isIndexableClinic } from '@/lib/seo';
import { CHAINS } from '@/lib/chain-defs';

export const dynamic = 'force-dynamic';

/**
 * Two sitemap files, both served from the same rule the old single sitemap used:
 *
 *  - primary.xml  the pages we would defend: the core pages, the chain pages,
 *                 and every town page with three or more fully priced clinics
 *                 behind it. Small on purpose; a new site has little crawl
 *                 demand and this file should not spend it on our gaps.
 *  - long-tail.xml  the other town pages, the county indexes, and the clinic and
 *                 price pages. Correct and reachable, but not the argument.
 *
 * Everything here is still indexable-only: clinic pages without a real price
 * are noindex and appear in neither file.
 */
const STATIC_PAGES = [
  '/',
  '/all-pages',
  '/hearing-aid-prices',
  '/how-we-check',
  '/corrections',
  '/our-data',
  '/for-clinics',
];

/** A town page is worth a crawler's attention when it can compare three prices. */
const MIN_COMPLETE_SETS_FOR_PRIMARY_TOWN = 3;

function urls(base: string) {
  const ds = getDataset();
  const primaryTowns = ds.towns.filter(
    (t) => t.hasHub && t.clinics.filter((c) => c.priceCheck === 'complete').length >= MIN_COMPLETE_SETS_FOR_PRIMARY_TOWN,
  );
  const primaryTownSlugs = new Set(primaryTowns.map((t) => t.slug));
  const priced = ds.clinics.filter(isIndexableClinic);

  const primary = [
    ...STATIC_PAGES.map((p) => `${base}${p}`),
    ...CHAINS.map((c) => `${base}/hearing-aid-prices/${c.slug}`),
    ...primaryTowns.map((t) => `${base}/hearing-tests/${t.slug}`),
  ];

  const tail = [
    ...ds.towns.filter((t) => t.hasHub && !primaryTownSlugs.has(t.slug)).map((t) => `${base}/hearing-tests/${t.slug}`),
    ...ds.counties.map((c) => `${base}/${c.slug}`),
    ...priced.map((c) => `${base}${clinicHref(c)}`),
    ...priced
      .filter(
        (c) =>
          (c.priceSummary.testAmount != null ? 1 : 0) + c.priceSummary.aidPricePoints >=
          MIN_PRICE_ROWS_FOR_PRICE_PAGE,
      )
      .map((c) => `${base}${clinicHref(c)}/prices`),
  ];

  return { primary, tail };
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  if (file !== 'primary.xml' && file !== 'long-tail.xml') {
    return new Response('Not found', { status: 404 });
  }
  const base = siteUrl();
  const { primary, tail } = urls(base);
  const list = file === 'primary.xml' ? primary : tail;
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${list.map((u) => `<url>\n<loc>${u}</loc>\n</url>`).join('\n')}
</urlset>
`;
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}
