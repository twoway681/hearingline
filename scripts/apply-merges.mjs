// Applies the duplicate merges found on 22 December 2026: two rows for one
// physical location, where the clinic's own site (or the identical street
// address, postcode and phone number) shows one current address.
//
// The survivor keeps its name and URL; the absorbed row's missing facts are
// copied onto it, and the merge is appended to data/merge-log.json so
// scripts/build-redirects.mjs can keep the removed URL working.
import { readFileSync, writeFileSync } from 'node:fs';

const CHECKED = '2026-12-22';
const recordsFile = new URL('../data/records.legacy.json', import.meta.url);
const logFile = new URL('../data/merge-log.json', import.meta.url);
let rows = JSON.parse(readFileSync(recordsFile, 'utf8'));
const log = JSON.parse(readFileSync(logFile, 'utf8'));

const norm = (p) => (p || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const find = (name, postcode) =>
  rows.find((r) => r.name === name && norm(r.postcode) === norm(postcode));

const MERGES = [
  {
    kept: ['The Pudsey Hearing Practice', 'LS287LG'],
    absorbed: [['The Pudsey Hearing Practice – Hearing Services and Hearing Aids', 'LS287LG']],
    evidence: 'https://www.pudseyhearing.co.uk/',
    why: 'same practice, same postcode LS28 7LG and the same phone number; the long name is the site title, not a second clinic',
  },
  {
    kept: ['Easi-Ear Hearing Care Bristol', 'BS82HL'],
    absorbed: [['Easi Ear Hearing Care', 'BS82HL']],
    evidence: 'https://www.easi-ear.com/',
    why: 'one Bristol clinic at 39 Alma Road, Clifton, BS8 2HL on the practice site; the 11 Alma Vale Road listing is a stale address for it',
  },
  {
    kept: ['Hidden Hearing Chelmsford', 'CM26RF'],
    absorbed: [['Hidden Hearing', 'CM26RF']],
    evidence: 'https://www.hiddenhearing.co.uk/',
    why: 'two listings for 20 Village Square, Springfield, CM2 6RF',
  },
  {
    kept: ['The Hearing Clinic UK - Milngavie', 'G628PH'],
    absorbed: [
      ['The Hearing Clinic', 'G628PH'],
      ['The Hearing Clinic', 'G626PB'],
    ],
    evidence: 'https://www.thehearingclinicuk.co.uk/milngavie',
    why: 'one Milngavie clinic at the Milngavie Enterprise Centre, G62 8PH, on one phone number; the Main Street listing is its old address',
  },
  {
    kept: ['Boots Hearingcare Mere Green', 'B742UG'],
    absorbed: [['Boots Hearingcare', 'B742UG']],
    evidence: 'https://stores.bootshearingcare.com/mere-green/4-mulberry-walk.html',
    why: 'one Boots Hearingcare store at Unit 4, Mulberry Walk, B74 2UG',
  },
  {
    kept: ['Audify', 'EX28NL'],
    absorbed: [['Audify® | Exeter  Independent Hearing Care', 'EX28NL']],
    evidence: 'https://audify.uk/',
    why: 'one practice at Palatine House, Sigford Road, Exeter, EX2 8NL',
  },
  {
    kept: ['Boots Hearingcare', 'LS226LQ'],
    absorbed: [['Boots Uk Ltd.', 'LS226LQ']],
    evidence: 'https://www.bootshearingcare.com/',
    why: 'one store at 25B Market Place, Wetherby, LS22 6LQ; the Boots Uk Ltd listing carries an opticians site for the same address',
  },
  {
    kept: ['Click Hearing Chelmsford Springfield', 'CM17GU'],
    absorbed: [['Clickhearing', 'CM17GU']],
    evidence: 'http://www.clickhearing.com/',
    why: 'one clinic at the same postcode CM1 7GU; the absorbed listing points at a marketing agency site rather than the clinic',
  },
  {
    kept: ['Check My Hearing', 'IP331BJ'],
    absorbed: [['Check My Hearing (Croasdales Health Centre)', 'IP331BE']],
    evidence: 'https://checkmyhearing.co.uk/',
    why: 'one clinic at 1 The Traverse, Bury St Edmunds; the practice site gives IP33 1BJ',
  },
];

const COPY = ['phone', 'website', 'address', 'test_price', 'entry_price', 'premium_price', 'price_note', 'price_checked', 'price_source', 'lat', 'lon', 'region'];

const newLog = [];
let merged = 0;
for (const m of MERGES) {
  const kept = find(...m.kept);
  if (!kept) throw new Error(`survivor not found: ${m.kept.join(' ')}`);
  const absorbedRows = [];
  for (const [name, postcode] of m.absorbed) {
    const gone = find(name, postcode);
    if (!gone) continue; // already merged on an earlier run
    for (const f of COPY) {
      const cur = kept[f];
      const empty = cur === undefined || cur === null || cur === '' || (Array.isArray(cur) && !cur.length);
      if (empty && gone[f] !== undefined && gone[f] !== null && gone[f] !== '') kept[f] = gone[f];
    }
    kept.source_urls = [...new Set([...(kept.source_urls ?? []), ...(gone.source_urls ?? [])])];
    kept.merged_from = [...new Set([...(kept.merged_from ?? []), gone.name])];
    if (kept.price_status === 'unknown' && gone.price_status !== 'unknown') {
      kept.price_status = gone.price_status;
      kept.price_note = gone.price_note ?? kept.price_note;
      kept.price_checked = gone.price_checked ?? kept.price_checked;
    }
    if (gone.price_status === 'complete' && kept.price_status !== 'complete') {
      kept.price_status = 'complete';
      kept.price_note = gone.price_note ?? kept.price_note;
      kept.price_checked = gone.price_checked ?? CHECKED;
    }
    kept.has_price = Boolean(kept.test_price || kept.entry_price || kept.premium_price);
    absorbedRows.push({ name: gone.name, postcode: gone.postcode, town: gone.town });
    rows = rows.filter((r) => r !== gone);
  }
  if (!absorbedRows.length) continue;
  newLog.push({
    date: CHECKED,
    kept: { name: kept.name, postcode: kept.postcode, town: kept.town },
    absorbed: absorbedRows,
    evidence: m.evidence,
    why: m.why,
  });
  merged += 1;
}

writeFileSync(recordsFile, JSON.stringify(rows, null, 1));

// Append to the log in the file's own hand-kept style, so the diff shows the
// new merges rather than a reformat of the whole file.
const raw = readFileSync(logFile, 'utf8');
const added = newLog
  .map((m) => {
    const kept = `{ "name": ${JSON.stringify(m.kept.name)}, "postcode": ${JSON.stringify(m.kept.postcode)}, "town": ${JSON.stringify(m.kept.town)} }`;
    const absorbed = m.absorbed.map((a) => `{ "name": ${JSON.stringify(a.name)}, "postcode": ${JSON.stringify(a.postcode)}, "town": ${JSON.stringify(a.town)} }`).join(', ');
    return `    { "date": ${JSON.stringify(m.date)}, "kept": ${kept},\n      "absorbed": [${absorbed}],\n      "evidence": ${JSON.stringify(m.evidence)},\n      "why": ${JSON.stringify(m.why)} }`;
  })
  .join(',\n');
const at = raw.lastIndexOf('  ]');
const head = raw.slice(0, at).trimEnd().replace(/,$/, '');
const sep = head.endsWith('}') ? ',\n' : '\n';
writeFileSync(logFile, `${head}${newLog.length ? sep + added : ''}\n${raw.slice(at)}`);
console.log(`merges applied ${merged}, rows now ${rows.length}`);
