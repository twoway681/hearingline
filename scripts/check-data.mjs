// Validates the interim dataset and prints the counts the UI derives from it.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const rows = JSON.parse(fs.readFileSync(path.join(root, 'data/records.legacy.json'), 'utf8'));
const geo = JSON.parse(fs.readFileSync(path.join(root, 'data/geo.json'), 'utf8'));

const key = (p) => (p || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const money = (s) => {
  if (!s) return null;
  const m = [...String(s).matchAll(/£\s?([\d,]+)/g)];
  return m.length ? Number(m[m.length - 1][1].replace(/,/g, '')) : null;
};

let coords = 0, anyPrice = 0, complete = 0, nhs = 0, noPostcode = 0;
const towns = new Map();
const counties = new Map();
for (const r of rows) {
  const pc = key(r.postcode);
  const g = pc ? geo.postcodes[pc] : null;
  if (g) {
    coords += 1;
    const county = g.adminCounty || (g.region === 'London' ? 'London' : g.adminDistrict || g.region || g.country);
    counties.set(county, (counties.get(county) ?? 0) + 1);
  }
  if (!pc) noPostcode += 1;
  const t = money(r.test_price);
  const e = money(r.entry_price);
  const p = money(r.premium_price);
  const free = /free/i.test(r.test_price || '');
  if (t != null || free || e != null || p != null) anyPrice += 1;
  if (r.price_status === 'complete' && (t != null || free) && e != null && p != null) complete += 1;
  if ((r.source_urls || []).some((u) => /nhs/i.test(u))) nhs += 1;
  const town = (r.town || '').trim();
  if (town) towns.set(town, (towns.get(town) ?? 0) + 1);
}

const hubs = [...towns.values()].filter((n) => n >= 3).length;
const dupes = rows.length - new Set(rows.map((r) => `${r.name}|${r.postcode}`)).size;

console.log(`records                ${rows.length}`);
console.log(`with coordinates       ${coords}`);
console.log(`without postcode       ${noPostcode}`);
console.log(`with any price         ${anyPrice}`);
console.log(`complete price set     ${complete}`);
console.log(`NHS page on own site   ${nhs}`);
console.log(`towns                  ${towns.size}`);
console.log(`towns with 3+          ${hubs}`);
console.log(`counties/districts     ${counties.size}`);
console.log(`duplicate name+postcode ${dupes}`);
if (rows.length !== 1266) console.log('NOTE: row count differs from the expected 1,266');
