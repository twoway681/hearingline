import type { MetadataRoute } from 'next';
import { getDataset, MIN_PRICE_ROWS_FOR_PRICE_PAGE } from '@/lib/dataset';
import { clinicHref, siteUrl } from '@/lib/format';
import { isIndexableClinic } from '@/lib/seo';
import { CHAINS } from '@/lib/chain-defs';

export const dynamic = 'force-dynamic';

/**
 * Only indexable pages: the home page, town pages, county pages, the trust pages,
 * clinic pages that carry at least one real price, and their price tables.
 * Everything else is deliberately absent and carries a noindex tag.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const BASE = siteUrl();
  const ds = getDataset();
  // /all-pages is the HTML index: every town and county page in one list, so a
  // crawler that lands on it can reach the whole directory.
  const staticPages = [
    '/',
    '/all-pages',
    '/hearing-aid-prices',
    '/how-we-check',
    '/corrections',
    '/our-data',
    '/for-clinics',
  ];
  const priced = ds.clinics.filter(isIndexableClinic);

  return [
    ...staticPages.map((p) => ({ url: `${BASE}${p}`, priority: p === '/' ? 1 : 0.6 })),
    ...ds.towns.filter((t) => t.hasHub).map((t) => ({ url: `${BASE}/hearing-tests/${t.slug}`, priority: 0.9 })),
    ...CHAINS.map((c) => ({ url: `${BASE}/hearing-aid-prices/${c.slug}`, priority: 0.8 })),
    ...ds.counties.map((c) => ({ url: `${BASE}/${c.slug}`, priority: 0.6 })),
    ...priced.map((c) => ({ url: `${BASE}${clinicHref(c)}`, priority: 0.7 })),
    ...priced
      .filter(
        (c) =>
          (c.priceSummary.testAmount != null ? 1 : 0) + c.priceSummary.aidPricePoints >=
          MIN_PRICE_ROWS_FOR_PRICE_PAGE,
      )
      .map((c) => ({ url: `${BASE}${clinicHref(c)}/prices`, priority: 0.7 })),
  ];
}
