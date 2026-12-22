// Records what a 22 December 2026 pass found on the websites of rows nobody had
// checked yet. Two kinds of change:
//   - a clinic whose own site publishes a price set gets it, with the page it
//     was read from and the date;
//   - a clinic whose site was read and publishes no price is marked checked and
//     empty, which is a finding, not a gap.
// A site that did not load is left unchecked: nobody has read it.
//
// Rules are matched on the row's website (or name) so every branch of the same
// practice picks up the same published list. Idempotent.
import { readFileSync, writeFileSync } from 'node:fs';

const CHECKED = '2026-12-22';
const file = new URL('../data/records.legacy.json', import.meta.url);
const rows = JSON.parse(readFileSync(file, 'utf8'));
const crawl = JSON.parse(readFileSync('/tmp/crawl/results.json', 'utf8'));

const RULES = [
  {
    label: 'The Hearing People',
    match: (r) => /thehearingpeople\.co\.uk/i.test(r.website ?? '') || /the hearing people/i.test(r.name),
    status: 'complete',
    test: 'Free hearing test',
    entry: '£1,705 per pair (Oticon Intent 4)',
    premium: '£3,250 per pair (Oticon Own SI 1)',
    note:
      'The Hearing People branch. Prices are The Hearing People\u2019s published list, which names the model and gives a single-aid and a pair price; the pair price is shown here.',
    source: 'https://thehearingpeople.co.uk/prices/',
  },
  {
    label: 'Check My Hearing',
    match: (r) => /checkmyhearing\.co\.uk/i.test(r.website ?? '') || /check my hearing/i.test(r.name),
    status: 'complete',
    test: '£49 hearing test',
    entry: '£2,750 per pair (Foundation package)',
    premium: '£4,250 per pair (Legacy package)',
    note:
      'Check My Hearing branch. Packages are published by name with a pair price; the manufacturer is chosen at the appointment, so no model is named against a package.',
    source: 'https://checkmyhearing.co.uk/hearing-packages',
  },
  {
    label: 'Hearing Healthcare Centre',
    match: (r) => /hearinghealthcarecentre\.co\.uk/i.test(r.website ?? ''),
    status: 'complete',
    test: null,
    entry: '£1,450 per pair (Rexton Reach R Li 40, binaural fitting)',
    premium: '£4,450 per pair (Starkey Edge AI 24, binaural fitting)',
    note:
      'Hearing Healthcare Centre branch. Prices are the practice\u2019s published binaural fitting prices, which name the model. The practice publishes a separate \u00a3120 Hear-IQ diagnostic assessment and no standard test fee.',
    source: 'https://www.hearinghealthcarecentre.co.uk/hearing-aids/',
  },
  {
    label: 'The Hearing Centre (Lymington, Birstall)',
    match: (r) => /^the hearing centre$/i.test(r.name.trim()) && /hearingcentre\.(co\.uk|com)/i.test(r.website ?? ''),
    status: 'complete',
    test: 'Free hearing test for over-60s',
    entry: '£1,995 per pair (Essential package)',
    premium: '£4,295 per pair (Platinum package)',
    note:
      'The Hearing Centre branch. Package prices are published by tier with a pair price and no model named; the full assessment is free for the over-60s and no under-60 fee is published.',
    source: 'http://www.hearingcentre.co.uk/hearing-aids/',
  },
  {
    label: 'Arnold Hearing Specialists',
    match: (r) => /arnoldhearingspecialists\.com/i.test(r.website ?? ''),
    status: 'checked_no_complete_set',
    test: '£35 full hearing test, deducted from the price of hearing aids',
    entry: '£1,400 per aid (hearing aids start from)',
    premium: null,
    note:
      'Arnold Hearing Specialists branch. The practice publishes its appointment fees and a starting price of £1,400 per hearing aid, but no upper price, so the set is not complete.',
    source: 'https://arnoldhearingspecialists.com/',
  },
  {
    label: 'Private Hearing Aid Co',
    match: (r) => /privatehearingaids?\.co\.uk/i.test(r.website ?? ''),
    status: 'checked_no_complete_set',
    test: null,
    entry: '£345 (from, mild to moderate hearing loss)',
    premium: '£1,545 (from, profound hearing loss)',
    note:
      'Private Hearing Aid Co branch. The published price guide is by degree of hearing loss and does not say whether a figure is for one aid or a pair, so no basis is claimed.',
    source: 'https://privatehearingaids.co.uk/hearing-aids-accessories/hearing-aid-information-and-hearing-aid-prices/',
  },
  {
    label: 'Pindrop Hearing',
    match: (r) => /pindrophearing\.co\.uk/i.test(r.website ?? ''),
    status: 'checked_no_complete_set',
    test: '£100 pure tone audiogram (air and bone conduction)',
    entry: null,
    premium: null,
    note:
      'Pindrop Hearing branch. The practice publishes a diagnostic fee list, including \u00a3100 for a pure tone audiogram, and prices Lyric as an annual subscription (\u00a31,500 monaural, \u00a33,000 binaural). No hearing aid purchase price is published.',
    source: 'https://www.pindrophearing.co.uk/pricing/',
  },
  {
    label: 'Owen Hearing',
    match: (r) => /owenhearing\.com/i.test(r.website ?? ''),
    status: 'checked_no_complete_set',
    test: 'Free hearing test',
    entry: null,
    premium: null,
    note:
      'Owen Hearing branch. The site publishes a free hearing test and its microsuction fees, but no hearing aid price.',
    source: 'https://owenhearing.com/',
  },
];

const emptyNote = (r) =>
  `Read ${r.pages?.[0]?.url ?? r.website} on 22 Dec 2026 and found no published hearing test or hearing aid price.`;

const crawlByKey = new Map();
for (const c of crawl) crawlByKey.set(`${c.name}|${c.postcode ?? ''}`, c);

let applied = 0;
const seen = new Set();
for (const r of rows) {
  // A published list applies to every branch of the practice, whatever an
  // earlier branch-page pass concluded; the narrower rules only fill gaps.
  if (r.price_status === 'complete') continue;
  if (r.price_status !== 'unknown' && !RULES.some((x) => x.status === 'complete' && x.match(r))) continue;
  for (const rule of RULES) {
    if (!rule.match(r)) continue;
    r.test_price = rule.test;
    r.entry_price = rule.entry;
    r.premium_price = rule.premium;
    r.price_status = rule.status;
    r.price_note = rule.note;
    r.source_urls = [...new Set([rule.source, ...(r.source_urls ?? [])].filter(Boolean))];
    r.price_source = rule.source;
    r.price_checked = CHECKED;
    r.has_price = Boolean(rule.test || rule.entry || rule.premium);
    applied += 1;
    seen.add(r);
    break;
  }
}

// Amplify Hearing publishes one national range on every branch page, and the
// dataset had it under two different statuses. One range, one status.
const AMPLIFY = {
  test: 'Free hearing test for ages 55+',
  entry: '£995 per pair (budget range)',
  premium: '£4,540 per pair (prestige Blue Diamond collection)',
  note:
    'Amplify Hearing branch. Prices are Amplify Hearing\u2019s national published range (\u00a3995 to \u00a34,540 a pair; the Beltone range runs to \u00a34,999 a pair), not prices this branch sets.',
  source: 'https://www.amplifyhearing.co.uk/',
};
let amplify = 0;
for (const r of rows) {
  if (!/amplify hearing/i.test(r.name) && !/amplifyhearing\.co\.uk/i.test(r.website ?? '')) continue;
  r.test_price = AMPLIFY.test;
  r.entry_price = AMPLIFY.entry;
  r.premium_price = AMPLIFY.premium;
  r.price_status = 'complete';
  r.price_note = AMPLIFY.note;
  r.source_urls = [...new Set([AMPLIFY.source, ...(r.source_urls ?? [])].filter(Boolean))];
  r.price_source = AMPLIFY.source;
  r.price_checked = CHECKED;
  r.has_price = true;
  amplify += 1;
}

let emptied = 0;
for (const r of rows) {
  if (r.price_status !== 'unknown' || seen.has(r)) continue;
  const c = crawlByKey.get(`${r.name}|${r.postcode ?? ''}`);
  if (!c || !c.status) continue; // no website, or it did not load: leave unchecked
  r.price_status = 'checked_no_complete_set';
  r.price_note = emptyNote(c);
  r.source_urls = [...new Set([...(r.source_urls ?? []), c.pages?.[0]?.url ?? r.website].filter(Boolean))];
  r.price_source = c.pages?.[0]?.url ?? r.website;
  r.price_checked = CHECKED;
  emptied += 1;
}

writeFileSync(file, JSON.stringify(rows, null, 1));
console.log(`rule rows ${applied}, amplify rows ${amplify}, checked-and-empty rows ${emptied}`);
const st = {};
for (const r of rows) st[r.price_status] = (st[r.price_status] || 0) + 1;
console.log(st);
