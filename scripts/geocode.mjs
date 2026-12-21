// Geocodes every clinic postcode once, via postcodes.io (OGL), and stores a
// local cache: data/geo.json. Also derives outcode centroids and county/district.
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const records = JSON.parse(fs.readFileSync(path.join(root, 'data/records.legacy.json'), 'utf8'));
const postcodes = [...new Set(records.map(r => (r.postcode || '').toUpperCase().replace(/\s+/g, '')).filter(Boolean))];
console.log('postcodes:', postcodes.length);

const out = {};
const chunk = (a, n) => Array.from({ length: Math.ceil(a.length / n) }, (_, i) => a.slice(i * n, i * n + n));

for (const group of chunk(postcodes, 100)) {
  const res = await fetch('https://api.postcodes.io/postcodes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ postcodes: group }),
  });
  if (!res.ok) { console.error('HTTP', res.status); continue; }
  const body = await res.json();
  for (const item of body.result || []) {
    if (!item.result) { out[item.query] = null; continue; }
    const r = item.result;
    out[item.query] = {
      lat: r.latitude,
      lng: r.longitude,
      country: r.country,
      region: r.region,
      adminCounty: r.admin_county,
      adminDistrict: r.admin_district,
      outcode: r.outcode,
    };
  }
  console.log('done', group.length, 'remaining', postcodes.length - Object.keys(out).length);
}

// outcode centroids from the resolved points
const acc = {};
for (const [pc, v] of Object.entries(out)) {
  if (!v) continue;
  const o = v.outcode;
  acc[o] ||= { lat: 0, lng: 0, n: 0 };
  acc[o].lat += v.lat; acc[o].lng += v.lng; acc[o].n += 1;
}
const outcodes = {};
for (const [o, v] of Object.entries(acc)) outcodes[o] = { lat: v.lat / v.n, lng: v.lng / v.n, n: v.n };

fs.writeFileSync(path.join(root, 'data/geo.json'), JSON.stringify({ generatedAt: new Date().toISOString(), source: 'postcodes.io', postcodes: out, outcodes }, null, 0));
const ok = Object.values(out).filter(Boolean).length;
console.log('resolved', ok, 'of', postcodes.length, 'outcodes', Object.keys(outcodes).length);
