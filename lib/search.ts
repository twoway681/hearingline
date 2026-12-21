import { getDataset } from './dataset';
import { distanceMiles, resolvePostcode, type Place } from './geo';
import type { ClinicRecord } from './types';
import { isVerifiedRegistration } from './types';

export const PAGE_SIZE = 20;

export type RawParams = Record<string, string | string[] | undefined>;

export interface SearchState {
  postcode: string;
  radius: number;
  service: string;
  test: string;
  band: string;
  brand: string;
  nhs: boolean;
  prices: boolean;
  q: string;
  sort: 'relevance' | 'distance' | 'price';
  page: number;
  available: boolean;
  stepFree: boolean;
  cqc: boolean;
}

export interface SearchHit {
  clinic: ClinicRecord;
  miles: number | null;
}

export interface SearchResult {
  hits: SearchHit[];
  total: number;
  page: number;
  pages: number;
  origin: Place | null;
  state: SearchState;
  notes: string[];
  fallback: SearchHit[];
  activeFilters: number;
}

function one(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? '' : v ?? '';
}

export function parseSearch(raw: RawParams): SearchState {
  const radiusRaw = Number(one(raw.radius));
  const radius = [1, 3, 5, 10, 25, 50].includes(radiusRaw) ? radiusRaw : 5;
  const sortRaw = one(raw.sort);
  return {
    postcode: one(raw.postcode).trim(),
    radius,
    service: one(raw.service),
    test: one(raw.test),
    band: one(raw.band),
    brand: one(raw.brand),
    nhs: one(raw.nhs) === '1',
    prices: one(raw.prices) === '1',
    q: one(raw.q).trim(),
    sort: sortRaw === 'distance' || sortRaw === 'price' ? sortRaw : 'relevance',
    page: Math.max(1, Math.min(500, Number(one(raw.page)) || 1)),
    available: one(raw.available) === '1',
    stepFree: one(raw.stepfree) === '1',
    cqc: one(raw.cqc) === '1',
  };
}

export function activeFilterCount(s: SearchState): number {
  let n = 0;
  if (s.service) n += 1;
  if (s.test) n += 1;
  if (s.band) n += 1;
  if (s.brand) n += 1;
  if (s.nhs) n += 1;
  if (s.prices) n += 1;
  if (s.q) n += 1;
  if (s.available) n += 1;
  if (s.stepFree) n += 1;
  if (s.cqc) n += 1;
  return n;
}

const BANDS: Record<string, [number, number | null]> = {
  'under-1000': [0, 1000],
  '1000-2000': [1000, 2000],
  '2000-3000': [2000, 3000],
  'over-3000': [3000, null],
};

export const BAND_LABELS: Record<string, string> = {
  'under-1000': 'Under £1,000 a pair',
  '1000-2000': '£1,000 to £2,000 a pair',
  '2000-3000': '£2,000 to £3,000 a pair',
  'over-3000': 'Over £3,000 a pair',
};

export const SERVICE_LABELS: Record<string, string> = {
  'hearing-test': 'Hearing test',
  'hearing-aids': 'Hearing aids',
  'free-test': 'Free hearing test',
  nhs: 'NHS hearing aids',
};

function matches(c: ClinicRecord, s: SearchState): boolean {
  if (s.q) {
    const hay = `${c.name} ${c.town} ${c.postcode ?? ''} ${c.organisation.group}`.toLowerCase();
    if (!s.q.toLowerCase().split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  if (s.service === 'hearing-test' && !c.services.includes('hearing-test')) return false;
  if (s.service === 'hearing-aids' && !c.services.includes('hearing-aids')) return false;
  if (s.service === 'free-test' && !c.priceSummary.testIsFree) return false;
  if (s.service === 'nhs' && c.nhs.available !== true) return false;
  if (s.test === 'free' && !c.priceSummary.testIsFree) return false;
  if (s.test === 'paid' && (c.priceSummary.testAmount == null || c.priceSummary.testAmount === 0)) return false;
  if (s.band) {
    const band = BANDS[s.band];
    const from = c.priceSummary.fromPair;
    if (!band || from == null) return false;
    if (from < band[0]) return false;
    if (band[1] != null && from > band[1]) return false;
  }
  if (s.brand && !c.prices.some((p) => p.brand && p.brand.toLowerCase() === s.brand.toLowerCase())) return false;
  if (s.nhs && c.nhs.available !== true) return false;
  if (s.prices && c.priceSummary.aidPricePoints === 0 && c.priceSummary.testAmount == null) return false;
  // CQC filter returns only locations the register itself confirms.
  if (s.cqc && !isVerifiedRegistration(c.regulator)) return false;
  return true;
}

export async function runSearch(s: SearchState): Promise<SearchResult> {
  const ds = getDataset();
  const notes: string[] = [];
  let origin: Place | null = null;

  if (s.postcode) {
    origin = await resolvePostcode(s.postcode);
    if (!origin) {
      notes.push(`We could not place the postcode "${s.postcode}". Showing every clinic, ordered by how complete the record is.`);
    } else if (origin.precision === 'outcode') {
      notes.push(`Distances are measured from the centre of the ${origin.label} postcode district, not your exact address.`);
    }
  }

  const withDistance = (c: ClinicRecord): SearchHit => ({
    clinic: c,
    miles: origin && c.lat != null && c.lng != null ? distanceMiles(origin, { lat: c.lat, lng: c.lng }) : null,
  });

  const pool = ds.clinics.filter((c) => matches(c, s));
  let hits = pool.map(withDistance);

  if (origin) {
    hits = hits.filter((h) => h.miles != null && h.miles <= s.radius);
  }

  hits.sort((a, b) => {
    if (s.sort === 'distance') {
      if (a.miles == null && b.miles == null) return 0;
      if (a.miles == null) return 1;
      if (b.miles == null) return -1;
      return a.miles - b.miles;
    }
    if (s.sort === 'price') {
      const pa = a.clinic.priceSummary.fromPair ?? Number.POSITIVE_INFINITY;
      const pb = b.clinic.priceSummary.fromPair ?? Number.POSITIVE_INFINITY;
      if (pa !== pb) return pa - pb;
    }
    const ca = a.clinic.dataQuality.completeness;
    const cb = b.clinic.dataQuality.completeness;
    if (ca !== cb) return cb - ca;
    if (a.miles != null && b.miles != null && a.miles !== b.miles) return a.miles - b.miles;
    if (a.miles == null && b.miles != null) return 1;
    if (b.miles == null && a.miles != null) return -1;
    const da = a.clinic.checked.prices?.checkedAt ?? '';
    const db = b.clinic.checked.prices?.checkedAt ?? '';
    if (da !== db) return db.localeCompare(da);
    return a.clinic.name.localeCompare(b.clinic.name);
  });

  const total = hits.length;
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(s.page, pages);
  const pageHits = hits.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  let fallback: SearchHit[] = [];
  if (total === 0 && origin) {
    fallback = ds.clinics
      .map(withDistance)
      .filter((h) => h.miles != null)
      .sort((a, b) => (a.miles ?? 0) - (b.miles ?? 0))
      .slice(0, 4);
  }

  return {
    hits: pageHits,
    total,
    page,
    pages,
    origin,
    state: s,
    notes,
    fallback,
    activeFilters: activeFilterCount(s),
  };
}

export function searchHref(state: Partial<SearchState>): string {
  const q = new URLSearchParams();
  const put = (k: string, v: string | number | boolean | undefined) => {
    if (v === undefined || v === '' || v === false) return;
    q.set(k, String(v));
  };
  put('postcode', state.postcode);
  if (state.radius && state.radius !== 5) put('radius', state.radius);
  put('service', state.service);
  put('test', state.test);
  put('band', state.band);
  put('brand', state.brand);
  if (state.nhs) put('nhs', 1);
  if (state.prices) put('prices', 1);
  put('q', state.q);
  if (state.sort && state.sort !== 'relevance') put('sort', state.sort);
  if (state.page && state.page > 1) put('page', state.page);
  const s = q.toString();
  return s ? `/search?${s}` : '/search';
}
