import type { ClinicRecord, PriceBasis, PricePoint } from './types';

export const SITE = {
  name: 'hearingline',
  tagline: 'UK hearing clinics, with their prices in the open',
  /** Monitored inbox for corrections, claims and enquiries. */
  contactEmail: 'u5xgy0@mail.instinct.com',
};

/**
 * Canonical origin for absolute URLs (metadata, sitemap, robots, correction
 * emails). Set SITE_URL in the environment; on Vercel the production URL is
 * used when SITE_URL is absent; local development falls back to localhost.
 */
export function siteUrl(): string {
  const explicit = process.env.SITE_URL?.trim();
  if (explicit) return explicit.replace(/\/+$/, '');
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercel) return `https://${vercel.replace(/^https?:\/\//, '').replace(/\/+$/, '')}`;
  return 'http://localhost:3200';
}

export const RADII = [1, 3, 5, 10, 25, 50] as const;
export const MILES_TO_KM = 1.609344;

export function money(n: number): string {
  return '£' + n.toLocaleString('en-GB', { maximumFractionDigits: 0 });
}

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso + (iso.length === 10 ? 'T12:00:00Z' : ''));
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
}

export function shortDate(iso: string | null | undefined): string {
  if (!iso) return '';
  const d = new Date(iso + (iso.length === 10 ? 'T12:00:00Z' : ''));
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
}

export function formatPostcode(pc: string | null): string {
  if (!pc) return '';
  const s = pc.toUpperCase().replace(/\s+/g, '');
  return s.length > 3 ? s.slice(0, -3) + ' ' + s.slice(-3) : s;
}

export function slugify(s: string): string {
  return s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/['’]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
}

export function clinicHref(c: ClinicRecord): string {
  return `/clinic/${c.slug}-${c.locationId}`;
}

export function pricePageHref(c: ClinicRecord): string {
  return `${clinicHref(c)}/prices`;
}

/** Human price line for a card: test first, then aids. */
export function priceLine(c: ClinicRecord): string {
  const p = c.priceSummary;
  // "Not checked yet" and "checked, nothing published" are different facts and
  // must never read the same.
  if (c.priceCheck === 'unchecked') return 'Prices not checked yet';
  const parts: string[] = [];
  if (p.testIsFree) parts.push('Hearing test free');
  else if (p.testAmount != null) parts.push(`Hearing test ${money(p.testAmount)}`);

  const range = (from: number | null, to: number | null, unit: string) => {
    if (from == null) return null;
    if (to != null && to !== from) return `Hearing aids ${money(from)}–${money(to)} ${unit}`;
    return `Hearing aids from ${money(from)} ${unit}`;
  };

  if (p.fromPair != null) parts.push(range(p.fromPair, p.toPair, 'a pair')!);
  else if (p.fromAid != null) parts.push(range(p.fromAid, p.toAid, 'per aid')!);
  else if (p.unstatedBasis.length) {
    const lo = Math.min(...p.unstatedBasis);
    parts.push(`Hearing aids from ${money(lo)} (basis not stated)`);
  }

  if (!parts.length) return c.priceCheck === 'none' ? 'No prices published' : 'Prices not checked yet';
  return parts.join(' · ');
}

export function basisLabel(b: PriceBasis): string {
  return b === 'pair' ? 'per pair' : b === 'aid' ? 'per aid' : 'basis not stated';
}

export function priceRowLabel(p: PricePoint): string {
  const bits: string[] = [];
  if (p.tier) bits.push(p.tier);
  if (p.brand || p.model) bits.push([p.brand, p.model].filter(Boolean).join(' '));
  return bits.join(' · ');
}

export function distanceLabel(miles: number | null): string {
  if (miles == null) return '';
  if (miles < 0.1) return 'under 0.1 mile';
  return `${miles.toFixed(1)} miles`;
}

export function plural(n: number, one: string, many: string): string {
  return n === 1 ? one : many;
}

export function titleCaseTown(t: string): string {
  return t;
}
