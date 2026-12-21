import map from '@/data/redirects.json';

/**
 * Rows that were merged away keep their old URLs working. A clinic page whose
 * record no longer exists sends the reader to the page that now holds the
 * clinic, never to a 404: a dead link costs more than a redirect.
 */
const REDIRECTS = map as Record<string, string>;

/** Destination for a clinic URL whose row was removed, or null if it was never ours. */
export function redirectForClinicId(urlId: string): string | null {
  const idx = urlId.lastIndexOf('-lgc-');
  const id = idx >= 0 ? urlId.slice(idx + 1) : urlId;
  return REDIRECTS[id] ?? null;
}
