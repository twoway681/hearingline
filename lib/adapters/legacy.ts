/**
 * Adapter: interim collected dataset -> ClinicRecord.
 * ---------------------------------------------------------------------------
 * Source file: data/records.legacy.json (1,266 rows collected 20-21 Dec 2026
 * from clinic websites, plus the growth pass). This adapter is the only place
 * that knows the legacy shape. Replace it with `adaptSpine` when the CQC/NHS
 * data spine lands; nothing else in the app changes.
 *
 * Documented assumptions about this source:
 *  - `src` names the collection run: 'day1-verified' ran on 20 Dec 2026,
 *    'growth-20261221' on 21 Dec 2026. Those become the per-field checked
 *    dates. No other checked dates exist in the source.
 *  - No CQC location ids, ratings, opening hours, step-free flags, HCPC counts
 *    or model-level prices exist in this source. Those fields stay null and
 *    the UI says "not recorded yet" rather than guessing.
 *  - NHS availability is only inferred where the clinic's own site publishes
 *    an NHS hearing-care page (a URL containing "nhs" among its sources). It
 *    is never inferred from the absence of one.
 *  - Coordinates come from postcodes.io (OGL) via data/geo.json, keyed on the
 *    clinic postcode. They are ours, not Google's.
 */
import crypto from 'node:crypto';
import type {
  ClinicRecord,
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
};

const GROUPS: [RegExp, string][] = [
  [/specsavers/i, 'Specsavers'],
  [/boots/i, 'Boots Hearingcare'],
  [/hearing care partnership|\bthcp\b/i, 'The Hearing Care Partnership'],
  [/scrivens/i, 'Scrivens'],
  [/leightons/i, 'Leightons'],
  [/amplifon/i, 'Amplifon'],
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

function outcodeOf(pc: string): string {
  const p = normalisePostcode(pc);
  return p.length > 3 ? p.slice(0, -3) : p;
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
  // A tier price that merely names example models is not a price for that model,
  // so it must not count towards a model page.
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
  const kept = parts.filter((p) => {
    const n = normalisePostcode(p);
    if (!n) return false;
    if (n === pc) return false;
    if (n.length <= 8 && /^[A-Z]{1,2}\d/.test(n) && n === pc.slice(0, n.length)) return false;
    return true;
  });
  // a "street address" is one that is not just the town name
  return kept;
}

function completenessOf(c: {
  prices: PricePoint[];
  completeSet: boolean;
  phone: string | null;
  website: string | null;
  addressLines: string[];
  lat: number | null;
}): { score: number; missing: string[] } {
  const missing: string[] = [];
  let score = 0;
  if (c.completeSet) score += 34;
  else if (c.prices.length) score += 20;
  else missing.push('prices');
  if (c.phone) score += 16;
  else missing.push('phone');
  if (c.website) score += 10;
  else missing.push('website');
  if (c.addressLines.length) score += 15;
  else missing.push('street address');
  if (c.lat != null) score += 10;
  else missing.push('coordinates');
  score += 15; // every record carries a name, town and source trail
  return { score: Math.min(100, score), missing };
}

export function adaptLegacy(rows: LegacyRow[], geoFile: GeoFile): ClinicRecord[] {
  const seenSlugs = new Map<string, number>();
  const records: ClinicRecord[] = [];

  for (const row of rows) {
    const postcode = normalisePostcode(row.postcode) || null;
    const geo = postcode ? geoFile.postcodes[postcode] ?? null : null;
    const checkedAt = CHECKED_BY_SRC[row.src] ?? '2026-12-20';
    const sources = (row.source_urls || []).filter(Boolean);
    const nhsSource = sources.find((u) => /nhs/i.test(u)) ?? null;

    const test = parsePrice(row.test_price, 'test');
    const entry = parsePrice(row.entry_price, 'aid');
    const premium = parsePrice(row.premium_price, 'aid');
    const prices = [test, entry, premium].filter(Boolean) as PricePoint[];

    const aidPrices = prices.filter((p) => p.kind === 'aid');
    const pairAmounts = aidPrices.filter((p) => p.basis === 'pair').map((p) => p.amount);
    const aidAmounts = aidPrices.filter((p) => p.basis === 'aid').map((p) => p.amount);
    const unstated = aidPrices.filter((p) => p.basis === 'unknown').map((p) => p.amount);
    const modelPricePoints = aidPrices.filter((p) => p.model).length;

    const services: ServiceType[] = ['hearing-test'];
    if (aidPrices.length) services.push('hearing-aids');

    const group = groupFor(row.name);
    const idSeed = `${row.name}|${postcode ?? ''}|${row.town}`;
    const locationId = 'lgc-' + crypto.createHash('sha1').update(idSeed).digest('hex').slice(0, 8);
    const baseSlug = slugify(row.name).slice(0, 64).replace(/-+$/, '');

    const addressLines = splitAddress(row.address, row.postcode || '');
    const completeSet = Boolean(test && entry && premium && row.price_status === 'complete');

    const record: ClinicRecord = {
      locationId,
      slug: baseSlug,
      name: row.name,
      organisation: { id: slugify(group), tradingName: row.name, group },
      addressLines,
      town: row.town,
      county: countyFromGeo(geo),
      postcode,
      lat: geo?.lat ?? null,
      lng: geo?.lng ?? null,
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
        prices: prices.length
          ? { checkedAt, sourceUrl: sources[0] ?? row.website ?? null, publisher: 'clinic website' }
          : null,
        contact: {
          checkedAt,
          sourceUrl: row.website || sources[0] || null,
          publisher: 'clinic website',
        },
        hours: null,
        regulator: null,
      },
      sources,
      claimed: { claimed: false, verifiedAt: null },
      status: row.closed ? 'closed' : 'open',
      dataQuality: { completeness: 0, missing: [] },
    };

    const dq = completenessOf({
      prices,
      completeSet,
      phone: record.phone,
      website: record.website,
      addressLines,
      lat: record.lat,
    });
    record.dataQuality = { completeness: dq.score, missing: dq.missing };

    // unique slugs: same clinic name can appear in different towns
    const n = (seenSlugs.get(baseSlug) ?? 0) + 1;
    seenSlugs.set(baseSlug, n);
    if (n > 1) record.slug = `${baseSlug}-${record.locationId.slice(-4)}`;

    records.push(record);
  }

  return records;
}
