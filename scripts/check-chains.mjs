/**
 * Fails if a rung on a chain page is not in the master dataset.
 * Reads the rung table out of lib/chain-defs.ts and looks for the tier and its
 * figure in the price notes of data/records.legacy.json, so a page can never
 * show a price that nobody collected.
 */
import { readFileSync } from 'node:fs';

const master = JSON.parse(readFileSync(new URL('../data/records.legacy.json', import.meta.url), 'utf8'));
const defs = readFileSync(new URL('../lib/chain-defs.ts', import.meta.url), 'utf8');

const rungs = [...defs.matchAll(/\{\s*tier:\s*'([^']+)',\s*amount:\s*(\d+),\s*kind:\s*'(own|branded)'\s*\}/g)].map(
  (m) => ({ tier: m[1], amount: Number(m[2]), kind: m[3] }),
);

const notes = master.map((r) => String(r.price_note || '')).filter(Boolean);
const money = (n) => '£' + n.toLocaleString('en-GB');

let bad = 0;
for (const r of rungs) {
  const tierRe = r.tier.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\\\+/g, '(?:\\+| Plus)');
  const re = new RegExp(tierRe + '[^.;]{0,40}?' + money(r.amount).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const hit = notes.find((n) => re.test(n));
  if (!hit) {
    bad += 1;
    console.error(`MISSING  ${r.tier} ${money(r.amount)}`);
  }
}

console.log(`${rungs.length} rungs checked against ${master.length} master rows; ${bad} missing.`);
if (bad) process.exit(1);
