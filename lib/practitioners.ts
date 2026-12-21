/**
 * HCPC register lookups, keyed on clinic postcode.
 * ---------------------------------------------------------------------------
 * A lookup, not a claim: a row here means the HCPC register showed this person
 * holding this registration number on `validOn`. It says nothing about the
 * clinic, and nothing about whether the person still works there. Pages with no
 * entry render nothing at all, by design.
 *
 * Send a national list in the same shape and it flows through without touching
 * the template.
 */
import rows from '@/data/practitioners.json';

export interface Practitioner {
  name: string;
  registrationNumber: string;
  register: string;
  validOn: string;
}

type Row = Practitioner & { postcode: string };

const byPostcode = new Map<string, Practitioner[]>();
for (const row of rows as Row[]) {
  const key = row.postcode.toUpperCase().replace(/[^A-Z0-9]/g, '');
  const list = byPostcode.get(key) ?? [];
  list.push({
    name: row.name,
    registrationNumber: row.registrationNumber,
    register: row.register,
    validOn: row.validOn,
  });
  byPostcode.set(key, list);
}

export function practitionersForPostcode(postcode: string | null): Practitioner[] {
  if (!postcode) return [];
  const key = postcode.toUpperCase().replace(/[^A-Z0-9]/g, '');
  return byPostcode.get(key) ?? [];
}

export function practitionerCount(): number {
  return [...byPostcode.values()].reduce((n, list) => n + list.length, 0);
}
