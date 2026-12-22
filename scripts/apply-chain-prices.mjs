// Applies each chain's own published price position to its branches.
//
// Every figure below was read from the chain's own site on the date in
// `checkedAt`; the source URLs are the pages it was read from. A chain that
// publishes one national ladder prices its branches from that ladder, so a
// branch row carries it and says so, rather than claiming the branch set it.
// A chain that publishes no ladder gets a checked-and-empty row, which is a
// finding, not a gap.
//
// Idempotent: running it twice changes nothing the second time.
import { readFileSync, writeFileSync } from 'node:fs';

const CHECKED = '2026-12-22';
const file = new URL('../data/records.legacy.json', import.meta.url);
const rows = JSON.parse(readFileSync(file, 'utf8'));

/** Chains that publish a national price ladder, with the ladder as published. */
const LADDERS = [
  {
    name: 'Specsavers',
    match: (r) => /specsavers/i.test(r.name),
    testPrice: 'Free hearing test for adults aged 18+',
    entry: '£500 per pair (Specsavers Advance Standard)',
    premium: '£3,000 per pair (Signia MaX 7)',
    note:
      "Branch of Specsavers. This is Specsavers' national published range, not a price this branch sets. Ladder: Advance Standard £500, Advance Plus £1,000, Advance Premium £1,600, Advance Super £1,900, Advance Elite £2,100, Signia MaX 7 £3,000, Phonak Eon 90 £2,800, ReSound Sensia 9 £3,000, Phonak Eon Sphere 90 £3,000 per pair.",
    sources: [
      'https://www.specsavers.co.uk/hearing/hearing-aids/hearing-aid-range',
      'https://www.specsavers.co.uk/hearing/hearing-test',
    ],
  },
  {
    name: 'Boots Hearingcare',
    match: (r) => /boots/i.test(r.name) && /hearing\s*care|hearingcare/i.test(`${r.name} ${r.website ?? ''}`),
    testPrice: 'Free hearing test (Boots Hearingcare)',
    entry: '£695 per pair (Essentials)',
    premium: '£4,195 per pair (Platinum Plus)',
    note:
      "Branch of Boots Hearingcare. This is the chain's national published price ladder, not a price this branch sets. Ladder: Essentials £695, Bronze £2,095, Silver £2,895, Gold £3,395, Platinum £3,695, Platinum+ £4,195 per pair.",
    sources: [
      'https://www.bootshearingcare.com/hearing-aids/hearing-aid-prices/',
      'https://www.bootshearingcare.com/hearing-test/',
    ],
  },
  {
    name: 'The Hearing Care Partnership',
    match: (r) => /hearing care partnership|\bthcp\b/i.test(r.name) || /thcp\.co\.uk/i.test(r.website ?? ''),
    testPrice: 'Free hearing test',
    entry: '£2,000 per pair (Essential package)',
    premium: '£5,450 per pair (Diamond package)',
    note:
      "Branch of The Hearing Care Partnership. This is the chain's national published package ladder, not a price this branch sets. Ladder: Essential package £2,000, Essential+ package £2,750, Advanced package £3,550, Premium package £4,200, Platinum package £4,800, Diamond package £5,450 per pair.",
    sources: [
      'https://www.thcp.co.uk/hearing-aids/prices-and-packages',
      'https://www.thcp.co.uk/services/free-hearing-assessment',
    ],
  },
  {
    name: 'Leightons',
    match: (r) => /leightons/i.test(r.name),
    testPrice: 'Free hearing test',
    entry: '£2,000 per pair (Essential package)',
    premium: '£5,450 per pair (Diamond package)',
    note:
      "Branch of Leightons. This is Leightons' national published package ladder, not a price this branch sets. Ladder: Essential £2,000, Essential+ £2,750, Advanced £3,550, Premium £4,200, Platinum £4,800, Diamond £5,450 per pair.",
    sources: ['https://www.leightons.co.uk/pages/hearing-aid-prices'],
  },
];

/** Chains that publish no ladder: record the check, claim nothing. */
const NO_LADDER = [
  {
    name: 'Audika (Audika, Hidden Hearing, Amplifon)',
    match: (r) => /audika|hidden hearing|amplifon/i.test(r.name),
    testPrice: 'Free hearing test',
    note:
      'Audika, which now trades the Hidden Hearing and Amplifon branches, publishes no hearing aid price list: its price page sets out levels with no prices attached. Read 22 Dec 2026.',
    source: 'https://www.audika.co.uk/hearing-aids/prices',
  },
  {
    name: 'Scrivens',
    match: (r) => /scrivens/i.test(r.name),
    testPrice: null,
    note:
      'Scrivens publishes no hearing aid price list: its price page lists technology levels and says only that interest-free credit is available on hearing aids from £995 and over. Read 22 Dec 2026.',
    source: 'https://scrivens.com/hearing-aids/hearing-aid-prices/',
  },
];

const keepOldNote = (note) => /duplicate listing removed/i.test(note ?? '');
const withSources = (r, urls) => {
  const out = [...urls, ...(r.source_urls ?? [])];
  return [...new Set(out.filter(Boolean))];
};

const summary = [];
for (const chain of LADDERS) {
  let touched = 0;
  for (const r of rows) {
    if (!chain.match(r)) continue;
    if (
      r.price_status === 'complete' &&
      r.entry_price === chain.entry &&
      r.premium_price === chain.premium &&
      r.test_price === chain.testPrice &&
      r.price_checked === CHECKED &&
      r.price_note === chain.note
    ) {
      continue;
    }
    r.test_price = chain.testPrice;
    r.entry_price = chain.entry;
    r.premium_price = chain.premium;
    r.price_status = 'complete';
    r.price_note = keepOldNote(r.price_note) ? `${chain.note} | ${r.price_note}` : chain.note;
    r.source_urls = withSources(r, chain.sources);
    r.price_source = chain.sources[0];
    r.price_checked = CHECKED;
    r.has_price = true;
    touched += 1;
  }
  summary.push([chain.name, touched]);
}

for (const chain of NO_LADDER) {
  let touched = 0;
  for (const r of rows) {
    if (!chain.match(r)) continue;
    const wasComplete = r.price_status === 'complete';
    if (r.price_status === 'checked_no_complete_set' && r.price_checked === CHECKED) continue;
    if (!wasComplete && r.price_status !== 'unknown') continue; // already checked by an earlier pass
    r.price_status = 'checked_no_complete_set';
    if (chain.testPrice && !r.test_price) {
      r.test_price = chain.testPrice;
      r.has_price = true;
    }
    r.price_note = chain.note;
    r.source_urls = withSources(r, [chain.source]);
    r.price_source = chain.source;
    r.price_checked = CHECKED;
    touched += 1;
  }
  summary.push([chain.name, touched]);
}

writeFileSync(file, JSON.stringify(rows, null, 1));
for (const [name, n] of summary) console.log(`${name}: ${n} rows updated`);
const complete = rows.filter((r) => r.price_status === 'complete').length;
console.log(`rows ${rows.length}, complete ${complete}`);
