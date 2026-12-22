import { siteUrl } from '@/lib/format';

export const dynamic = 'force-dynamic';

/**
 * A sitemap index, not an inventory.
 * ---------------------------------------------------------------------------
 * A nine-day-old site has almost no crawl demand, so the sitemap is read as a
 * priority list: the primary file holds only the pages we would defend (the
 * core pages, the chain pages, and the town pages with three or more fully
 * priced clinics behind them). Everything else - the remaining towns, the
 * county indexes, the clinic pages and their price tables - sits in the long
 * tail, which is reachable and correct but not competing for the same budget.
 */
const PRIMARY_PATH = '/sitemaps/primary.xml';
const TAIL_PATH = '/sitemaps/long-tail.xml';

export async function GET() {
  const base = siteUrl();
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<sitemap><loc>${base}${PRIMARY_PATH}</loc></sitemap>
<sitemap><loc>${base}${TAIL_PATH}</loc></sitemap>
</sitemapindex>
`;
  return new Response(body, { headers: { 'content-type': 'application/xml; charset=utf-8' } });
}
