// Reads the websites of unchecked rows and reports what each one publishes
// about prices. Output is evidence for a human pass, not a dataset change:
// every line it prints was on the page it names.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const OUT = '/tmp/crawl';
mkdirSync(OUT, { recursive: true });
const rows = JSON.parse(readFileSync(new URL('../data/records.legacy.json', import.meta.url), 'utf8'));
const targets = rows.filter((r) => r.price_status === 'unknown' && r.website);
console.error(`targets ${targets.length}`);

const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122 Safari/537.36';

async function get(url, timeout = 15000) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const res = await fetch(url, { headers: { 'user-agent': UA, accept: 'text/html' }, signal: ctl.signal, redirect: 'follow' });
    const text = await res.text();
    return { ok: res.ok, status: res.status, url: res.url, html: text };
  } catch (e) {
    return { ok: false, status: 0, url, error: String(e.cause?.code ?? e.name ?? e) };
  } finally {
    clearTimeout(t);
  }
}

const strip = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&#163;|&pound;/g, '£')
    .replace(/\s+/g, ' ');

const moneyLines = (text) => {
  const out = [];
  const re = /£\s?[\d,]+(?:\.\d{2})?/g;
  let m;
  while ((m = re.exec(text))) {
    out.push(text.slice(Math.max(0, m.index - 160), m.index + 120).trim());
  }
  return out;
};

const priceLinks = (html, base) => {
  const links = [];
  const re = /<a[^>]+href="([^"#]+)"[^>]*>([\s\S]{0,120}?)<\/a>/gi;
  let m;
  while ((m = re.exec(html))) {
    const href = m[1];
    const label = strip(m[2]);
    const hay = `${href} ${label}`;
    if (!/price|cost|fee|package|charges|how-much/i.test(hay)) continue;
    try {
      const abs = new URL(href, base).toString();
      if (!/^https?:/.test(abs)) continue;
      if (links.includes(abs)) continue;
      links.push(abs);
    } catch {
      /* ignore */
    }
  }
  return links.slice(0, 3);
};

async function one(row) {
  let url = row.website;
  if (!/^https?:/i.test(url)) url = `https://${url}`;
  const home = await get(url);
  const rec = { name: row.name, town: row.town, postcode: row.postcode, website: row.website, status: home.status, error: home.error ?? null, pages: [], lines: [] };
  if (!home.ok || !home.html) return rec;
  const homeText = strip(home.html);
  rec.pages.push({ url: home.url, title: (home.html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '').trim().slice(0, 120) });
  rec.lines.push(...moneyLines(homeText).slice(0, 12));
  const subs = priceLinks(home.html, home.url);
  for (const sub of subs) {
    const p = await get(sub);
    if (!p.ok || !p.html) continue;
    rec.pages.push({ url: p.url });
    rec.lines.push(...moneyLines(strip(p.html)).slice(0, 12));
  }
  rec.lines = [...new Set(rec.lines)].slice(0, 30);
  return rec;
}

const results = [];
let i = 0;
async function worker() {
  while (i < targets.length) {
    const row = targets[i++];
    try {
      results.push(await one(row));
    } catch (e) {
      results.push({ name: row.name, town: row.town, postcode: row.postcode, website: row.website, status: 0, error: String(e) });
    }
  }
}
await Promise.all(Array.from({ length: 12 }, worker));
writeFileSync(`${OUT}/results.json`, JSON.stringify(results, null, 1));
const withMoney = results.filter((r) => r.lines?.length);
console.error(`done: ${results.length} rows, ${withMoney.length} pages with £ lines, ${results.filter((r) => !r.status).length} unreachable`);
