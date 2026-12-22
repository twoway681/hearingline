/**
 * Adapter: interim collected dataset -> ClinicRecord.
 * ---------------------------------------------------------------------------
 * Source file: data/records.legacy.json. Two kinds of row live in it:
 *  - collected rows, read from a clinic's own site on 20-21 Dec 2026;
 *  - open-data rows (2,476 of them), imported from Foursquare OS Places,
 *    Overture, Microsoft, BrightQuery, Uberall and Meta under their licences.
 *    Nobody has looked at their prices, so their price status is 'unknown'.
 * This adapter is the only place that knows that shape. Replace it with
 * `adaptSpine` when the CQC/NHS data spine lands; nothing else changes.
 *
 * Documented assumptions about this source:
 *  - `src` names the collection run; those become the per-field checked dates.
 *  - 'unknown' and 'needs_browser*' mean nobody has looked, which is different
 *    from 'checked and the clinic publishes nothing'. The record keeps that
 *    distinction in `priceCheck` and the UI words it differently.
 *  - No CQC ids, ratings, opening hours, step-free flags or HCPC counts exist
 *    here. Those stay null and the UI says nothing about them.
 *  - NHS availability is only asserted where the clinic's own site publishes an
 *    NHS hearing-care page, never inferred from absence.
 *  - Coordinates come from the row when the open-data source supplied them,
 *    otherwise from postcodes.io (OGL) via data/geo.json. Never from Google.
 */
import crypto from 'node:crypto';
import type {
  ClinicRecord,
  PriceCheck,
  PricePoint,
  ServiceType,
} from '../types';
import { slugify } from '../format';

interface LegacyRow {
  src: string;
  name: string;
  town: string;
  postcode: string;
  address: string;
  region: string;
  phone: string;
  website: string;
  maps_url: string;
  closed: boolean;
  has_contact: boolean;
  has_price: boolean;
  price_status: string;
  test_price: string | null;
  entry_price: string | null;
  premium_price: string | null;
  source_urls: string[];
  lat?: number | null;
  lon?: number | null;
  category?: string | null;
  source_release?: string | null;
  source_licence?: string | null;
  source_datasets?: string[] | null;
  confidence?: number | null;
  price_note?: string | null;
  /** ISO date a later pass read this row's prices, overriding the collection-run date. */
  price_checked?: string | null;
  /** The page that pass read, when it is not the row's first source. */
  price_source?: string | null;
  batch?: number;
  fix_batch?: number;
  merged_from?: string[];
  address_note?: string;
}

interface GeoEntry {
  lat: number;
  lng: number;
  country: string;
  region: string | null;
  adminCounty: string | null;
  adminDistrict: string | null;
  outcode: string;
}

export interface GeoFile {
  postcodes: Record<string, GeoEntry | null>;
  outcodes: Record<string, { lat: number; lng: number; n: number }>;
}

const CHECKED_BY_SRC: Record<string, string> = {
  'day1-verified': '2026-12-20',
  'growth-20261221': '2026-12-21',
  'sw-dec21-growth': '2026-12-21',
  'wm-growth-2026-12-21': '2026-12-21',
  'london-growth-20261221': '2026-12-21',
  'growth-20261221-se': '2026-12-21',
};

const GROUPS: [RegExp, string][] = [
  [/specsavers/i, 'Specsavers'],
  [/boots/i, 'Boots Hearingcare'],
  [/hearing care partnership|\bthcp\b/i, 'The Hearing Care Partnership'],
  [/scrivens/i, 'Scrivens'],
  [/leightons/i, 'Leightons'],
  [/amplifon/i, 'Amplifon'],
  [/audika/i, 'Audika'],
  [/hidden hearing/i, 'Hidden Hearing'],
  [/house of hearing/i, 'House of Hearing'],
];

const BRANDS = [
  'Phonak', 'ReSound', 'Oticon', 'Widex', 'Unitron', 'Signia',
  'Starkey', 'Bernafon', 'Rexton', 'Beltone', 'Jabra',
];

function normalisePostcode(pc: string): string {
  return (pc || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function moneyIn(label: string): number | null {
  const matches = [...label.matchAll(/£\s?([\d,]+(?:\.\d{2})?)/g)];
  if (!matches.length) return null;
  const last = matches[matches.length - 1][1].replace(/,/g, '');
  const n = Number(last);
  return Number.isFinite(n) ? n : null;
}

function tierIn(label: string): string | null {
  const paren = label.match(/\(([^)]{2,40})\)/);
  if (paren) return paren[1].trim();
  const packageTier = label.match(/([A-Z][A-Za-z ]{2,30}?) (?:package|tier)\b/);
  if (packageTier) return packageTier[1].trim();
  return null;
}

function brandModelIn(label: string): { brand: string | null; model: string | null } {
  if (/examples? include|such as|\be\.g\.\b/i.test(label)) return { brand: null, model: null };
  for (const b of BRANDS) {
    const idx = label.toLowerCase().indexOf(b.toLowerCase());
    if (idx === -1) continue;
    const rest = label.slice(idx + b.length);
    const model = rest.split(/£|,|\.|\s{2,}/)[0].replace(/^[^A-Za-z0-9]+/, '').trim();
    return { brand: b, model: model || null };
  }
  return { brand: null, model: null };
}

function parsePrice(raw: string | null, kind: 'test' | 'aid'): PricePoint | null {
  if (!raw) return null;
  const label = String(raw).trim();
  if (!label) return null;
  const isFree = /\bfree\b/i.test(label);
  const amount = isFree ? 0 : moneyIn(label);
  if (amount == null) return null;
  const basis = /\bper pair\b|\ba pair\b|\bpair\b/i.test(label)
    ? 'pair'
    : /\bper aid\b|\beach aid\b|\bper hearing aid\b/i.test(label)
      ? 'aid'
      : 'unknown';
  const { brand, model } = kind === 'aid' ? brandModelIn(label) : { brand: null, model: null };
  return {
    kind,
    tier: kind === 'aid' ? tierIn(label) : null,
    brand,
    model,
    amount,
    basis: kind === 'test' ? 'unknown' : basis,
    label,
  };
}

function groupFor(name: string): string {
  for (const [re, group] of GROUPS) if (re.test(name)) return group;
  return 'Independent';
}

function countyFromGeo(geo: GeoEntry | null): string | null {
  if (!geo) return null;
  if (geo.adminCounty) return geo.adminCounty;
  if (geo.region === 'London') return 'London';
  return geo.adminDistrict || geo.region || geo.country || null;
}

function splitAddress(address: string, postcode: string): string[] {
  const parts = (address || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const pc = normalisePostcode(postcode);
  return parts.filter((p) => {
    const n = normalisePostcode(p);
    if (!n) return false;
    if (n === pc) return false;
    if (n.length <= 8 && /^[A-Z]{1,2}\d/.test(n) && n === pc.slice(0, n.length)) return false;
    return true;
  });
}

function priceCheckFor(status: string, prices: PricePoint[], fromOpenData: boolean): PriceCheck {
  if (status === 'unknown' || status.startsWith('needs_browser')) return 'unchecked';
  // The status field carries the checked/not-checked distinction, including for
  // open-data rows: the pipeline marks the ones a pass has read. Do not second-guess it.
  // The pipeline's 'complete' means the clinic published an entry and a premium
  // aid price. A free or missing test price does not make the set incomplete.
  if (status === 'complete') return 'complete';
  return prices.length > 0 ? 'partial' : 'none';
}

function completenessOf(c: {
  priceCheck: PriceCheck;
  phone: string | null;
  website: string | null;
  addressLines: string[];
  lat: number | null;
}): { score: number; missing: string[] } {
  const missing: string[] = [];
  let score = 0;
  if (c.priceCheck === 'complete') score += 34;
  else if (c.priceCheck === 'partial') score += 22;
  else if (c.priceCheck === 'none') score += 12;
  else {
    score += 4;
    missing.push('prices not checked');
  }
  if (c.phone) score += 16;
  else missing.push('phone');
  if (c.website) score += 10;
  else missing.push('website');
  if (c.addressLines.length) score += 15;
  else missing.push('street address');
  if (c.lat != null) score += 10;
  else missing.push('coordinates');
  score += 15;
  return { score: Math.min(100, score), missing };
}

export function adaptLegacy(rows: LegacyRow[], geoFile: GeoFile): ClinicRecord[] {
  const seenSlugs = new Map<string, number>();
  const records: ClinicRecord[] = [];

  for (const row of rows) {
    const postcode = normalisePostcode(row.postcode) || null;
    const geo = postcode ? geoFile.postcodes[postcode] ?? null : null;
    const checkedAt = row.price_checked ?? CHECKED_BY_SRC[row.src] ?? null;
    const sources = (row.source_urls || []).filter(Boolean);
    const nhsSource = sources.find((u) => /nhs/i.test(u)) ?? null;
    const fromOpenData = row.src === 'open-data';
    const dataset = (row.source_datasets || []).filter(Boolean).join(', ') || null;

    const test = parsePrice(row.test_price, 'test');
    const entry = parsePrice(row.entry_price, 'aid');
    const premium = parsePrice(row.premium_price, 'aid');
    const prices = [test, entry, premium].filter(Boolean) as PricePoint[];

    const aidPrices = prices.filter((p) => p.kind === 'aid');
    const pairAmounts = aidPrices.filter((p) => p.basis === 'pair').map((p) => p.amount);
    const aidAmounts = aidPrices.filter((p) => p.basis === 'aid').map((p) => p.amount);
    const unstated = aidPrices.filter((p) => p.basis === 'unknown').map((p) => p.amount);
    const modelPricePoints = aidPrices.filter((p) => p.model).length;

    const priceCheck = priceCheckFor(row.price_status, prices, fromOpenData);
    const priceCheckNote =
      row.price_status === 'needs_browser' || row.price_status === 'needs_browser_render'
        ? 'This chain publishes its prices through a script the collector could not read. Nobody has read them yet.'
        : row.price_status === 'unknown'
          ? 'Imported from open data. Nobody has read this clinic\u2019s prices yet.'
          : row.price_note || null;

    const services: ServiceType[] = ['hearing-aids'];
    if (row.category === 'Hearing clinic (audiology)' || row.category == null || test) {
      services.unshift('hearing-test');
    }

    const group = groupFor(row.name);
    const idSeed = `${row.name}|${postcode ?? ''}|${row.town}`;
    const locationId = 'lgc-' + crypto.createHash('sha1').update(idSeed).digest('hex').slice(0, 8);
    const baseSlug = slugify(row.name).slice(0, 64).replace(/-+$/, '');

    const addressLines = splitAddress(row.address, row.postcode || '');
    const lat = typeof row.lat === 'number' ? row.lat : geo?.lat ?? null;
    const lng = typeof row.lon === 'number' ? row.lon : geo?.lng ?? null;
    const completeSet = priceCheck === 'complete';

    const record: ClinicRecord = {
      locationId,
      slug: baseSlug,
      name: row.name,
      organisation: { id: slugify(group), tradingName: row.name, group },
      addressLines,
      town: row.town,
      county: countyFromGeo(geo),
      postcode,
      lat,
      lng,
      phone: row.phone || null,
      website: row.website || null,
      openingHours: null,
      stepFree: null,
      parking: null,
      // No register has been read for this source, so nothing is claimed here.
      regulator: {
        regulator: null,
        registrationStatus: null,
        cqcLocationId: null,
        rating: null,
        ratingDate: null,
        hcpcDispensers: null,
        hcpcCheckedAt: null,
        verifiedAt: null,
      },
      services,
      prices,
      priceCheck,
      priceCheckNote,
      priceSummary: {
        testAmount: test ? test.amount : null,
        testIsFree: Boolean(test && test.amount === 0),
        testLabel: test?.label ?? null,
        fromPair: pairAmounts.length ? Math.min(...pairAmounts) : null,
        toPair: pairAmounts.length ? Math.max(...pairAmounts) : null,
        fromAid: aidAmounts.length ? Math.min(...aidAmounts) : null,
        toAid: aidAmounts.length ? Math.max(...aidAmounts) : null,
        unstatedBasis: unstated,
        aidPricePoints: aidPrices.length,
        modelPricePoints,
        completeSet,
      },
      nhs: {
        available: nhsSource ? true : null,
        rightToChoose: null,
        sourceUrl: nhsSource,
      },
      nextAppointment: null,
      checked: {
        prices:
          prices.length > 0
            ? fromOpenData && !row.price_checked
              ? { checkedAt: '2026-12-21', sourceUrl: null, publisher: 'open data' }
              : checkedAt
                ? { checkedAt, sourceUrl: row.price_source ?? sources[0] ?? row.website ?? null, publisher: 'clinic website' }
                : null
            : null,
        contact: checkedAt
          ? { checkedAt, sourceUrl: row.website || sources[0] || null, publisher: 'clinic website' }
          : fromOpenData
            ? {
                checkedAt: '2026-12-21',
                sourceUrl: null,
                publisher: dataset ? `open data (${dataset})` : 'open data',
              }
            : null,
        hours: null,
        regulator: null,
      },
      sources,
      provenance: {
        dataset,
        release: row.source_release || null,
        licence: row.source_licence || null,
      },
      claimed: { claimed: false, verifiedAt: null },
      status: row.closed ? 'closed' : 'open',
      dataQuality: { completeness: 0, missing: [] },
    };

    const dq = completenessOf({
      priceCheck,
      phone: record.phone,
      website: record.website,
      addressLines,
      lat: record.lat,
    });
    record.dataQuality = { completeness: dq.score, missing: dq.missing };

    const n = (seenSlugs.get(baseSlug) ?? 0) + 1;
    seenSlugs.set(baseSlug, n);
    if (n > 1) record.slug = `${baseSlug}-${record.locationId.slice(-4)}`;

    records.push(record);
  }

  return records;
}
