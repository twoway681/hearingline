import type { MetadataRoute } from 'next';
import { getDataset } from '@/lib/dataset';
import { clinicHref, siteUrl } from '@/lib/format';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const BASE = siteUrl();
  const ds = getDataset();
  const staticPages = ['/', '/search', '/how-we-check', '/corrections', '/our-data', '/for-clinics', '/claim'];
  return [
    ...staticPages.map((p) => ({ url: `${BASE}${p}`, priority: p === '/' ? 1 : 0.6 })),
    ...ds.counties.map((c) => ({ url: `${BASE}/${c.slug}`, priority: 0.6 })),
    ...ds.towns.filter((t) => t.hasHub).map((t) => ({ url: `${BASE}/hearing-tests/${t.slug}`, priority: 0.8 })),
    ...ds.clinics.map((c) => ({ url: `${BASE}${clinicHref(c)}`, priority: 0.7 })),
  ];
}
