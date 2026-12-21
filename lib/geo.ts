/**
 * Postcode placement. Our own coordinates, never Google's.
 * Order: local cache (postcodes.io snapshot) -> live postcodes.io lookup
 * (server-side, cached, 2.5s timeout) -> outcode centroid from the snapshot.
 */
import geoFile from '@/data/geo.json';

export interface Place {
  lat: number;
  lng: number;
  label: string;
  precision: 'postcode' | 'outcode';
}

const cache = new Map<string, Place | null>();
const file = geoFile as unknown as {
  postcodes: Record<string, { lat: number; lng: number; outcode: string } | null>;
  outcodes: Record<string, { lat: number; lng: number; n: number }>;
};

export function normalisePostcode(input: string): string {
  return (input || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
}

function outcodeOf(pc: string): string {
  return pc.length > 3 ? pc.slice(0, -3) : pc;
}

function fromOutcode(pc: string): Place | null {
  const o = file.outcodes[outcodeOf(pc)];
  if (!o) return null;
  return { lat: o.lat, lng: o.lng, label: outcodeOf(pc), precision: 'outcode' };
}

export async function resolvePostcode(input: string): Promise<Place | null> {
  const pc = normalisePostcode(input);
  if (pc.length < 2) return null;
  if (cache.has(pc)) return cache.get(pc)!;

  const local = file.postcodes[pc];
  if (local) {
    const place: Place = { lat: local.lat, lng: local.lng, label: pc, precision: 'postcode' };
    cache.set(pc, place);
    return place;
  }

  // Live lookup: full postcodes first, then the postcode district.
  if (pc.length >= 5) {
    const full = await lookup(`https://api.postcodes.io/postcodes/${encodeURIComponent(pc)}`, pc, 'postcode');
    if (full) {
      cache.set(pc, full);
      return full;
    }
  }
  const oc = outcodeOf(pc);
  const district = await lookup(`https://api.postcodes.io/outcodes/${encodeURIComponent(oc)}`, oc, 'outcode');
  if (district) {
    cache.set(pc, district);
    return district;
  }

  const place = fromOutcode(pc);
  cache.set(pc, place);
  return place;
}

async function lookup(url: string, label: string, precision: 'postcode' | 'outcode'): Promise<Place | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(2500),
      headers: { accept: 'application/json' },
      cache: 'no-store',
    });
    if (!res.ok) return null;
    const body = (await res.json()) as { result?: { latitude: number; longitude: number } };
    if (!body.result) return null;
    return { lat: body.result.latitude, lng: body.result.longitude, label, precision };
  } catch {
    return null;
  }
}

const EARTH_MILES = 3958.7613;
export function distanceMiles(
  a: { lat: number; lng: number },
  b: { lat: number; lng: number },
): number {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_MILES * Math.asin(Math.min(1, Math.sqrt(s)));
}
