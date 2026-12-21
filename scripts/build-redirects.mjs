// Rebuilds data/redirects.json from data/merge-log.json and the current master.
// A removed row keeps working: its old URL sends the reader to the clinic that
// now holds it. Run after any merge: node scripts/build-redirects.mjs
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const normPc = (p) => (p || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const slugify = (s) =>
  (s || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/['\u2019]/g, '')
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-');
const idOf = (name, postcode, town) =>
  'lgc-' + createHash('sha1').update(`${name}|${normPc(postcode)}|${town}`).digest('hex').slice(0, 8);

const rows = JSON.parse(readFileSync('data/records.legacy.json', 'utf8'));
const log = JSON.parse(readFileSync('data/merge-log.json', 'utf8'));

// Reproduce the URL id of each surviving row, including the duplicate-slug suffix.
const seen = new Map();
const urlById = new Map();
for (const r of rows) {
  const id = idOf(r.name, r.postcode, r.town);
  const base = slugify(r.name).slice(0, 64).replace(/-+$/, '');
  const n = (seen.get(base) ?? 0) + 1;
  seen.set(base, n);
  const slug = n > 1 ? `${base}-${id.slice(-4)}` : base;
  urlById.set(id, `/clinic/${slug}-${id}`);
}

const map = {};
for (const merge of log.merges) {
  const keptId = idOf(merge.kept.name, merge.kept.postcode, merge.kept.town);
  const target = urlById.get(keptId);
  if (!target) throw new Error(`surviving row not found in dataset: ${merge.kept.name} ${merge.kept.postcode}`);
  for (const gone of merge.absorbed) {
    const goneId = idOf(gone.name, gone.postcode, gone.town);
    if (goneId === keptId) continue;
    if (urlById.has(goneId)) throw new Error(`absorbed row still in dataset: ${gone.name} ${gone.postcode}`);
    map[goneId] = target;
  }
}

const sorted = Object.fromEntries(Object.entries(map).sort(([a], [b]) => a.localeCompare(b)));
writeFileSync('data/redirects.json', JSON.stringify(sorted, null, 1) + '\n');
console.log(`redirects: ${Object.keys(sorted).length}`);
