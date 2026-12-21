import type { MetadataRoute } from 'next';
import { getDataset } from '@/lib/dataset';
import { clinicHref } from '@/lib/format';

const BASE = 'https://hearingline.uk';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const ds = getDataset();
  const staticPages = ['/', '/search', '/how-we-check', '/corrections', '/our-data', '/for-clinics', '/claim'];
  return [
    ...staticPages.map((p) => ({ url: `${BASE}${p}`, priority: p === '/' ? 1 : 0.6 })),
    ...ds.counties.map((c) => ({ url: `${BASE}/${c.slug}`, priority: 0.6 })),
    ...ds.towns.filter((t) => t.hasHub).map((t) => ({ url: `${BASE}/hearing-tests/${t.slug}`, priority: 0.8 })),
    ...ds.clinics.map((c) => ({ url: `${BASE}${clinicHref(c)}`, priority: 0.7 })),
  ];
}
