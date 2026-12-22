/**
 * Dataset loader and indexes. Server-only.
 * Builds once per process, then every page reads from the in-memory index.
 */
import raw from '@/data/records.legacy.json';
import geoFile from '@/data/geo.json';
import { adaptLegacy } from './adapters/legacy';
import { slugify } from './format';
import type {
  ClinicRecord,
  CountyIndex,
  Dataset,
  TownIndex,
  Capabilities,
} from './types';
import { isVerifiedRegistration } from './types';

const SNAPSHOT = '2026-12-22';
export const MIN_TOWN_CLINICS = 3;
export const MIN_PRICE_ROWS_FOR_PRICE_PAGE = 3;
export const MIN_CLINICS_PER_MODEL = 10;

function build(): Dataset {
  const clinics = adaptLegacy(raw as never, geoFile as never);

  const byId = new Map<string, ClinicRecord>();
  const bySlug = new Map<string, ClinicRecord>();
  for (const c of clinics) {
    byId.set(c.locationId, c);
    bySlug.set(c.slug, c);
  }

  // towns
  const townMap = new Map<string, TownIndex>();
  for (const c of clinics) {
    const display = c.town.trim().replace(/\s+/g, ' ');
    if (!display) continue;
    // Case, spacing and punctuation are noise in the sources: "LONDON",
    // "London", "Burnham on Sea" and "Burnham-On-Sea" are one town each, and one
    // town must be one page. Key on the URL slug so a spelling variant cannot
    // become a second town with a suffixed slug that no page serves.
    const key = slugify(display);
    if (!key) continue;
    let t = townMap.get(key);
    if (!t) {
      t = { slug: key, town: display, county: c.county, clinics: [], hasHub: false };
      townMap.set(key, t);
    } else if (t.town === t.town.toUpperCase() && display !== display.toUpperCase()) {
      t.town = display;
    }
    if (!t.county && c.county) t.county = c.county;
    t.clinics.push(c);
  }
  // unique town slugs
  const townSlugCount = new Map<string, number>();
  for (const t of townMap.values()) {
    townSlugCount.set(t.slug, (townSlugCount.get(t.slug) ?? 0) + 1);
  }
  for (const t of townMap.values()) {
    if ((townSlugCount.get(t.slug) ?? 0) > 1) {
      t.slug = `${t.slug}-${slugify(t.county ?? 'uk')}`;
    }
    t.clinics.sort((a, b) => b.dataQuality.completeness - a.dataQuality.completeness);
    t.hasHub = t.clinics.length >= MIN_TOWN_CLINICS;
  }
  const towns = [...townMap.values()].sort((a, b) => a.town.localeCompare(b.town));

  // counties
  const countyMap = new Map<string, CountyIndex>();
  for (const t of towns) {
    if (!t.county) continue;
    let c = countyMap.get(t.county);
    if (!c) {
      c = { slug: slugify(t.county), county: t.county, towns: [], clinicCount: 0 };
      countyMap.set(t.county, c);
    }
    c.towns.push(t);
    c.clinicCount += t.clinics.length;
  }
  const countySlugCount = new Map<string, number>();
  for (const c of countyMap.values()) countySlugCount.set(c.slug, (countySlugCount.get(c.slug) ?? 0) + 1);
  for (const c of countyMap.values()) {
    if ((countySlugCount.get(c.slug) ?? 0) > 1) c.slug = `${c.slug}-uk`;
    c.towns.sort((a, b) => b.clinics.length - a.clinics.length);
  }
  const counties = [...countyMap.values()].sort((a, b) => a.county.localeCompare(b.county));

  // brands and models named in published prices
  const brandMap = new Map<string, { label: string; clinics: number }>();
  const modelMap = new Map<string, { brand: string; model: string; pricePoints: number }>();
  for (const c of clinics) {
    const seen = new Set<string>();
    for (const p of c.prices) {
      if (p.brand && !seen.has(p.brand)) {
        seen.add(p.brand);
        const b = brandMap.get(p.brand) ?? { label: p.brand, clinics: 0 };
        b.clinics += 1;
        brandMap.set(p.brand, b);
      }
      if (p.brand && p.model) {
        const key = `${p.brand}|${p.model}`;
        const m = modelMap.get(key) ?? { brand: p.brand, model: p.model, pricePoints: 0 };
        m.pricePoints += 1;
        modelMap.set(key, m);
      }
    }
  }
  const brands = [...brandMap.values()]
    .map((b) => ({ slug: slugify(b.label), label: b.label, clinics: b.clinics }))
    .sort((a, b) => b.clinics - a.clinics);
  const aidModels = [...modelMap.values()]
    .map((m) => ({ slug: `${slugify(m.brand)}-${slugify(m.model)}`, ...m }))
    .filter((m) => m.pricePoints >= MIN_CLINICS_PER_MODEL)
    .sort((a, b) => b.pricePoints - a.pricePoints);

  const withPrices = clinics.filter((c) => c.priceSummary.aidPricePoints > 0 || c.priceSummary.testAmount != null).length;
  const completeSets = clinics.filter((c) => c.priceCheck === 'complete').length;
  const partialPrices = clinics.filter((c) => c.priceCheck === 'partial').length;
  const checkedNoPrices = clinics.filter((c) => c.priceCheck === 'none').length;
  const unchecked = clinics.filter((c) => c.priceCheck === 'unchecked').length;
  const checkedRecords = clinics.length - unchecked;
  const withNhs = clinics.filter((c) => c.nhs.available === true).length;
  const withCoordinates = clinics.filter((c) => c.lat != null).length;
  const townHubs = towns.filter((t) => t.hasHub).length;
  const lastChecked =
    clinics
      .map((c) => c.checked.prices?.checkedAt ?? c.checked.contact?.checkedAt ?? '')
      .filter(Boolean)
      .sort()
      .pop() ?? null;

  const capabilities: Capabilities = {
    availability: clinics.some((c) => c.nextAppointment != null),
    stepFree: clinics.some((c) => c.stepFree != null),
    cqc: clinics.some((c) => isVerifiedRegistration(c.regulator)),
    brand: brands.length > 0,
    nhs: withNhs > 0,
    pricesPublished: withPrices > 0,
  };

  return {
    clinics,
    byId,
    bySlug,
    towns,
    counties,
    brands,
    aidModels,
    stats: {
      total: clinics.length,
      withPrices,
      completeSets,
      partialPrices,
      checkedNoPrices,
      unchecked,
      checkedRecords,
      withNhs,
      withCoordinates,
      townHubs,
      counties: counties.length,
      lastChecked,
      snapshot: SNAPSHOT,
    },
    capabilities,
  };
}

let cached: Dataset | null = null;
export function getDataset(): Dataset {
  if (!cached) cached = build();
  return cached;
}

export function getTown(slug: string): TownIndex | undefined {
  return getDataset().towns.find((t) => t.slug === slug);
}

export function getCounty(slug: string): CountyIndex | undefined {
  return getDataset().counties.find((c) => c.slug === slug);
}

export function getClinicByUrlId(urlId: string): ClinicRecord | undefined {
  const ds = getDataset();
  const direct = ds.byId.get(urlId);
  if (direct) return direct;
  const idx = urlId.lastIndexOf('-lgc-');
  if (idx > 0) {
    const id = urlId.slice(idx + 1);
    return ds.byId.get(id);
  }
  return ds.bySlug.get(urlId);
}
